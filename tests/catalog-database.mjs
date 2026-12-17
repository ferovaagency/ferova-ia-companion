import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { db, as, q, check, outsider, member } from './audit-database.mjs';

await db.exec('reset role');
for (const file of ['0015_immutable_reward_evidence.sql', '0016_reader_plans_whop.sql', '0021_editorial_profiles.sql', '0024_catalog_connector.sql']) {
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
console.log('catalog database assertions passed');
await db.close();
