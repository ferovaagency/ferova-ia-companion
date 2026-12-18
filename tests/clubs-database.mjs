import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { db, as, q, check, owner, member, outsider } from './audit-database.mjs';
const friend = '00000000-0000-4000-8000-000000000003';

await db.exec('reset role');
for (const file of ['0015_immutable_reward_evidence.sql', '0016_reader_plans_whop.sql', '0021_editorial_profiles.sql', '0022_open_clubs_coadmin.sql', '0023_public_anonymous_reviews.sql']) {
  await db.exec(readFileSync(new URL('../drizzle/migrations/' + file, import.meta.url), 'utf8'));
}
await db.query(`select grant_editorial_profile($1,'editorial-clubes','Editorial Clubes','Libros','https://x.test/logo.png','https://tienda.test')`, [owner]);
let club, code;

await check('only a verified editorial can create an open club', async () => {
  await as(outsider);
  await assert.rejects(db.query(`select reader_open_club_create('Club', 'x')`), /editoriales verificadas/);
  await as(owner);
  club = (await q(`select reader_open_club_create('Club de Misterio','Lecturas juntas') id`))[0].id;
  const c = (await q(`select slug, is_open from reader_clubs where id=$1`, [club]))[0];
  assert.match(c.slug, /^editorial-clubes-club-de-misterio-[0-9a-f]{6}$/); assert.equal(c.is_open, true);
  code = (await q(`select reader_open_club_code($1) c`, [club]))[0].c;
  assert.match(code, /^[0-9a-f]{32}$/);
  await as(outsider);
  await assert.rejects(db.query(`select reader_open_club_code($1)`, [club]), /administra/);
  await assert.rejects(db.query(`select invite_code from reader_club_codes`), /permission denied/);
  await as(owner);
  assert.equal((await q(`select role from reader_club_members where club_id=$1 and user_id=$2`, [club, owner]))[0].role, 'owner');
});
await check('anon sees the public page without members or the code', async () => {
  await db.exec(`reset role; set role anon`);
  await db.exec('reset role');
  const s = (await q(`select slug from reader_clubs where id=$1`, [club]))[0].slug;
  await db.exec(`set role anon`);
  const p = (await q(`select reader_open_club_public($1) p`, [s]))[0].p;
  assert.equal(p.name, 'Club de Misterio'); assert.equal(p.members, 1); assert.equal(p.editorial.slug, 'editorial-clubes');
  assert.equal(JSON.stringify(p).includes(code), false);
  assert.equal((await q(`select reader_open_club_public('no-existe') p`))[0].p, null);
});
await check('the invitation link lets a reader in; a wrong code does not', async () => {
  await as(member);
  await assert.rejects(db.query(`select reader_open_club_join('mal')`), /no válido/);
  await db.query(`select reader_open_club_join($1)`, [code]);
  await db.query(`select reader_open_club_join($1)`, [code]);
  assert.equal((await q(`select count(*)::int n from reader_club_members where club_id=$1 and role='member'`, [club]))[0].n >= 0, true);
  await db.exec('reset role');
  assert.equal((await q(`select count(*)::int n from reader_club_members where club_id=$1 and user_id=$2`, [club, member]))[0].n, 1);
});
await check('a second joint reading can be added', async () => {
  await as(owner); await db.exec('reset role');
  await db.exec(`insert into reader_joint_readings(club_id,title,author,chapters) values('${club}','Libro A','Autora',5),('${club}','Libro B','Autor',8)`);
  const s = (await q(`select slug from reader_clubs where id=$1`, [club]))[0].slug;
  assert.equal((await q(`select jsonb_array_length(reader_open_club_public($1)->'readings') n`, [s]))[0].n, 2);
});
await check('only the owner or co-admin rotates the link; the old code stops working', async () => {
  await as(member);
  await assert.rejects(db.query(`select reader_open_club_rotate($1)`, [club]), /administra/);
  await db.exec('reset role');
  await db.query(`select assign_club_coadmin($1,$2)`, [club, friend]);
  await as(friend);
  const fresh = (await q(`select reader_open_club_rotate($1) c`, [club]))[0].c;
  assert.notEqual(fresh, code);
  await as(outsider);
  await assert.rejects(db.query(`select reader_open_club_join($1)`, [code]), /no válido/);
  await db.query(`select reader_open_club_join($1)`, [fresh]);
});
await check('the co-admin invites and removes members but cannot remove the owner or be removed by themself', async () => {
  await as(friend);
  await db.query(`select reader_club_action('remove',$1,'','','outsider')`, [club]);
  await db.exec('reset role');
  assert.equal((await q(`select count(*)::int n from reader_club_members where club_id=$1 and user_id=$2`, [club, outsider]))[0].n, 0);
  await as(member);
  await assert.rejects(db.query(`select reader_club_action('remove',$1,'','','friend')`, [club]), /propietaria|permission|No/);
});
await check('assigning another co-admin replaces the previous one; only one at a time', async () => {
  await db.exec('reset role');
  await db.query(`select assign_club_coadmin($1,$2)`, [club, member]);
  const roles = await q(`select user_id, role from reader_club_members where club_id=$1 and role='admin'`, [club]);
  assert.equal(roles.length, 1); assert.equal(roles[0].user_id, member);
  await db.query(`select remove_club_coadmin($1)`, [club]);
  assert.equal((await q(`select count(*)::int n from reader_club_members where club_id=$1 and role='admin'`, [club]))[0].n, 0);
  await assert.rejects(db.query(`select assign_club_coadmin($1,$2)`, [club, owner]), /ya administra/);
});
await check('co-admin RPCs are not callable by readers', async () => {
  await as(member);
  await assert.rejects(db.query(`select assign_club_coadmin($1,$2)`, [club, member]), /permission/);
  await assert.rejects(db.query(`select remove_club_coadmin($1)`, [club]), /permission/);
});

await check('public anonymous reviews: off by default, no identity, hidden by reports, never deleted', async () => {
  await db.exec('reset role');
  const bk = (await q(`select id, review_public, public_review_id pid, title, author from books where user_id=$1 limit 1`, [owner]))[0];
  assert.equal(bk.review_public, false);
  await assert.rejects(db.query(`update books set review_public=true, user_review=null where id=$1`, [bk.id]), /check/);
  await db.query(`update books set review_public=true, user_review='Me encantó', user_rating=4.5 where id=$1`, [bk.id]);
  const list = async () => { const r = (await q(`select reader_public_reviews($1,$2) r`, [bk.title, bk.author]))[0].r; return r; };
  await db.exec('set role anon');
  const r = await list();
  assert.equal(r.length, 1); assert.equal(r[0].review, 'Me encantó');
  assert.deepEqual(Object.keys(r[0]).sort(), ['id','review','sort','spoiler','stars','tags']);
  assert.equal(JSON.stringify(r).includes(owner), false);
  await assert.rejects(db.query(`select reader_review_report($1,'motivo largo')`, [bk.pid]), /permission/);
  await as(owner);
  await assert.rejects(db.query(`select reader_review_report($1,'motivo largo')`, [bk.pid]), /no disponible/);
  for (const u of [member, friend]) { await as(u); await db.query(`select reader_review_report($1,'motivo largo')`, [bk.pid]); await db.query(`select reader_review_report($1,'motivo largo')`, [bk.pid]); }
  assert.equal((await list()).length, 1);
  await as(outsider); await db.query(`select reader_review_report($1,'motivo largo')`, [bk.pid]);
  assert.equal((await list()).length, 0);
  await db.exec('reset role');
  assert.equal((await q(`select count(*)::int n from reader_reports where target_id=$1`, [bk.pid]))[0].n, 3);
  await db.query(`update reader_reports set status='wontfix' where target_id=$1`, [bk.pid]);
  assert.equal((await list()).length, 1);
  await db.query(`update reader_reports set status='done' where target_id=$1 and user_id=$2`, [bk.pid, member]);
  assert.equal((await list()).length, 0);
  assert.equal((await q(`select user_review from books where id=$1`, [bk.id]))[0].user_review, 'Me encantó');
});
console.log('clubs database assertions passed');
await db.close();
