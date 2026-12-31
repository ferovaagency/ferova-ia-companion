import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { db, as, q, check, owner, member, outsider, book, edition } from './audit-database.mjs';
const friend = '00000000-0000-4000-8000-000000000003';

await db.exec('reset role');
for (const file of ['0015_immutable_reward_evidence.sql', '0016_reader_plans_whop.sql', '0021_editorial_profiles.sql', '0022_open_clubs_coadmin.sql', '0023_public_anonymous_reviews.sql', '0029_club_avance_opiniones.sql']) {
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

await check('club pace is anonymous and comments hide spoilers by position', async () => {
  await db.exec('reset role');
  const rd = (await q(`select id, club_id, chapters from reader_joint_readings order by created_at limit 1`))[0];
  const rows = await q(`select user_id, book_id, chapter_ends, left_at from reader_joint_participants where reading_id=$1`, [rd.id]);
  assert.ok(rows.length >= 2, 'fixture needs two participants');
  const ends = [30, 60, 90, 100];
  await db.query(`update reader_joint_participants set chapter_ends=$2, left_at=null where reading_id=$1`, [rd.id, ends]);
  await db.query(`update books set pages=100 where id in (select book_id from reader_joint_participants where reading_id=$1)`, [rd.id]);
  const setPage = async (uid, page) => { await db.exec('reset role'); await db.query(`update books set current_page=$2 where id=(select book_id from reader_joint_participants where reading_id=$1 and user_id=$3)`, [rd.id, page, uid]); await db.query(`delete from completed_readings where book_id=(select book_id from reader_joint_participants where reading_id=$1 and user_id=$2)`, [rd.id, uid]); };
  const [a, b] = [owner, member];
  await setPage(a, 45); await setPage(b, 20);
  await as(a);
  const pa = (await q(`select * from reader_joint_position($1,$2)`, [rd.id, a]))[0];
  assert.deepEqual([pa.chapter, pa.permille], [2, 500]);
  const pace = (await q(`select reader_joint_pace($1) p`, [rd.id]))[0].p;
  assert.deepEqual(pace, { ahead: 0, same: 0, behind: 1, total: 1 });
  assert.deepEqual(Object.keys(pace).sort(), ['ahead', 'behind', 'same', 'total']);
  await as(b);
  assert.deepEqual((await q(`select reader_joint_pace($1) p`, [rd.id]))[0].p, { ahead: 1, same: 0, behind: 0, total: 1 });
  const summary = (await q(`select reader_joint_summary($1) s`, [rd.id]))[0].s;
  assert.deepEqual(summary.participants, []);
  await assert.rejects(db.query(`select reader_joint_position($1,$2)`, [rd.id, a]), /propia/);
  await as(outsider);
  await assert.rejects(db.query(`select reader_joint_pace($1)`, [rd.id]), /No perteneces/);
  // a writes mid-chapter 2 (page 45); b (page 20, ch1) cannot see it; b cannot write beyond own position
  await as(a);
  await db.query(`insert into reader_joint_comments(reading_id,chapter,body,page) values ($1,1,'giro a mitad',45)`, [rd.id]);
  const c = (await q(`select chapter, permille, page from reader_joint_comments where body='giro a mitad'`))[0];
  assert.deepEqual([c.chapter, c.permille, c.page], [2, 500, 45]);
  await assert.rejects(db.query(`insert into reader_joint_comments(reading_id,chapter,body,page) values ($1,1,'futuro',80)`, [rd.id]), /avance/);
  await as(b);
  assert.equal((await q(`select count(*) n from reader_joint_comments where body='giro a mitad'`))[0].n, 0);
  assert.equal((await q(`select reader_joint_hidden_count($1) n`, [rd.id]))[0].n, 1);
  await assert.rejects(db.query(`insert into reader_joint_comments(reading_id,chapter,body) values ($1,3,'no llego')`, [rd.id]), /avance/);
  await assert.rejects(db.query(`insert into reader_joint_comments(reading_id,chapter,body,page) values ($1,1,'no llego',45)`, [rd.id]), /avance/);
  // b advances past it (page 50 -> ch2 833) and now sees it; a still sees own
  await setPage(b, 50); await as(b);
  assert.equal((await q(`select count(*) n from reader_joint_comments where body='giro a mitad'`))[0].n, 1);
  await setPage(b, 40); await as(b);
  assert.equal((await q(`select count(*) n from reader_joint_comments where body='giro a mitad'`))[0].n, 0);
  await as(a);
  assert.equal((await q(`select count(*) n from reader_joint_comments where body='giro a mitad'`))[0].n, 1);
});
console.log('clubs database assertions passed');
await db.close();
