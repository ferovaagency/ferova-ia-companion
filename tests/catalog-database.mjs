import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { db, as, q, check, outsider, member } from './audit-database.mjs';

await db.exec('reset role');
for (const file of ['0015_immutable_reward_evidence.sql', '0016_reader_plans_whop.sql', '0021_editorial_profiles.sql', '0023_public_anonymous_reviews.sql', '0024_catalog_connector.sql', '0025_public_book_pages.sql']) {
  await db.exec(readFileSync(new URL('../drizzle/migrations/' + file, import.meta.url), 'utf8'));
}
await db.query(`select grant_editorial_profile($1,'ed-uno','Ed Uno','','','')`, [outsider]);
await db.query(`select grant_editorial_profile($1,'ed-dos','Ed Dos','','','')`, [member]);
const ed = async (slug) => (await q(`select id from editorial_profiles where slug=$1`, [slug]))[0].id;
const up = async (e, isbns, title = 'Libro') =>
  (await q(`select upsert_catalog_book($1,$2::text[],$3,'{Ana}','Extracto',null,null) id`, [e, isbns, title]))[0].id;
const A = '9780306406157', B = '9789588307015';

await check('same ISBN twice is one book; a second ISBN of the edition joins it', async () => {
  const e = await ed('ed-uno');
  const one = await up(e, [A]);
  assert.equal(await up(e, [A], 'Otro título'), one);
  assert.equal(await up(e, [A, B]), one);
  assert.equal((await q(`select count(*)::int n from catalog_books`))[0].n, 1);
  assert.equal((await q(`select count(*)::int n from catalog_book_isbns where book_id=$1`, [one]))[0].n, 2);
});
await check('sync never changes the show flag set by the editorial', async () => {
  const e = await ed('ed-uno');
  await db.exec(`update catalog_books set show=true`);
  await up(e, [A], 'Título nuevo');
  const r = (await q(`select show,title from catalog_books`))[0];
  assert.equal(r.show, true); assert.equal(r.title, 'Título nuevo');
});
await check('an ISBN owned by another editorial is not taken over', async () => {
  assert.equal(await up(await ed('ed-dos'), [A]), null);
});
await check('anon sees only shown books of verified editorials, owner toggles only own', async () => {
  await db.exec(`reset role; set role anon`);
  assert.equal((await q(`select id from catalog_books`)).length, 1);
  await db.exec('reset role'); await db.exec(`update catalog_books set show=false`);
  await db.exec(`set role anon`);
  assert.equal((await q(`select id from catalog_books`)).length, 0);
  await db.exec('reset role');
  const id = (await q(`select id from catalog_books`))[0].id;
  await as(member);
  await assert.rejects(db.query(`select set_catalog_book_visibility($1,true)`, [id]), /no encontrado/i);
  await as(outsider);
  await db.query(`select set_catalog_book_visibility($1,true)`, [id]);
  await db.exec('reset role');
  assert.equal((await q(`select show from catalog_books`))[0].show, true);
});
await check('readers cannot write sources/books or call the upsert', async () => {
  await db.exec('reset role'); const edUno = await ed('ed-uno');
  await as(member);
  await assert.rejects(db.exec(`insert into catalog_sources(editorial_id,kind,url,permission_note,permission_confirmed_at) select id,'onix','https://x.test/o.xml','correo 1-dic',now() from editorial_profiles`), /permission/);
  await assert.rejects(db.query(`select upsert_catalog_book($1,'{9780306406157}','x','{}','','','')`, [edUno]), /permission/);
});
await check('a source needs written permission and https', async () => {
  await db.exec('reset role');
  const e = await ed('ed-uno');
  await assert.rejects(db.query(`insert into catalog_sources(editorial_id,kind,url,permission_note,permission_confirmed_at) values($1,'onix','http://x.test/o.xml','correo',now())`, [e]), /check|violates/);
  await assert.rejects(db.query(`insert into catalog_sources(editorial_id,kind,url,permission_note,permission_confirmed_at) values($1,'onix','https://x.test/o.xml','',now())`, [e]), /check|violates/);
  await db.query(`insert into catalog_sources(editorial_id,kind,url,permission_note,permission_confirmed_at) values($1,'onix','https://x.test/o.xml','correo 1-dic',now())`, [e]);
});
await check('slug is generated, stable and unique; public index returns only shown books', async () => {
  await db.exec('reset role');
  const e = await ed('ed-uno');
  const a = await up(e, ['9780306406158'], 'Cien Años de Soledad');
  const b = await up(e, ['9780306406159'], 'Cien Años de Soledad');
  const rows = await q(`select id,slug from catalog_books where id in ($1,$2)`, [a, b]);
  const sa = rows.find((r) => r.id === a).slug, sb = rows.find((r) => r.id === b).slug;
  assert.match(sa, /^[a-z0-9]+(-[a-z0-9]+)*$/); assert.notEqual(sa, sb);
  await up(e, ['9780306406158'], 'Título cambiado');
  assert.equal((await q(`select slug from catalog_books where id=$1`, [a]))[0].slug, sa);
  await db.exec(`update catalog_books set show=false where id='${b}'; update catalog_books set show=true where id='${a}'`);
  await db.exec('set role anon');
  const all = await q(`select public.catalog_public_index() j`);
  const ids = all[0].j.map((x) => x.id);
  assert.ok(ids.includes(a)); assert.ok(!ids.includes(b));
  const one = (await q(`select public.catalog_public_index(null,$1) j`, [sa]))[0].j;
  assert.equal(one.length, 1); assert.equal(one[0].id, a); assert.equal(one[0].review_count, 0);
  assert.equal((await q(`select public.catalog_public_index(null,'no-existe') j`))[0].j.length, 0);
  await db.exec('reset role');
});
console.log('catalog database assertions passed');
await db.close();
