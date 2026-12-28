import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { db, as, q, check } from './audit-database.mjs';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const ana = '00000000-0000-4000-8000-000000000040', leo = '00000000-0000-4000-8000-000000000041';
const one = '10000000-0000-4000-8000-000000000040', two = '10000000-0000-4000-8000-000000000041';
const s = (n) => `50000000-0000-4000-8000-00000000000${n}`;
await db.exec('reset role');
if (!(await q(`select to_regclass('public.reader_timer_receipts') t`))[0].t) await db.exec(read('../supabase/migrations/20261115002935_koa_reading_companion.sql'));
await db.query(`insert into auth.users(id,email) values($1,'ana40@example.test'),($2,'leo41@example.test')`, [ana, leo]);
await db.query(`insert into books(id,user_id,title,author,pages,current_page,status) values($1,$3,'Uno','A',300,10,'READING'),($2,$3,'Dos','B',200,0,'READING')`, [one, two, ana]);
const file = read('../drizzle/migrations/0027_active_reading_sessions.sql');
await db.exec(file);
await db.exec(file); // Idempotente.
const put = async (id, book, elapsed, running, from = 10) => (await db.query(`select reader_session_put($1,$2,1,$3,$4,$5) ok`, [id, book, from, elapsed, running])).rows[0].ok;
const list = () => q(`select * from reader_session_list()`);
const back = async (min) => { await db.exec(`reset role`); await db.exec(`update reader_active_sessions set running_since=running_since-interval '${min} minutes' where running_since is not null`); await as(ana); };

await check('a session started on one device keeps counting for the others', async () => {
  await as(ana);
  assert.equal(await put(s(1), one, 60000, true), true);
  await back(5);
  const [row] = await list();
  assert.equal(row.running, true);
  assert.ok(row.elapsed_ms >= 360000 && row.elapsed_ms < 365000);
});
await check('starting another book pauses the first one and keeps its time', async () => {
  await put(s(2), two, 0, true, 0);
  const rows = await list();
  assert.deepEqual(rows.map((r) => [r.book_id, r.running]), [[two, true], [one, false]]);
  assert.ok(rows[1].elapsed_ms >= 360000);
});
await check('closing records the reading once and removes the running session', async () => {
  const close = () => db.query(`select close_reader_session($1,$2,1,10,40,6,current_date,'UTC','',false)`, [s(1), one]);
  await close(); await close();
  assert.equal((await q(`select count(*)::int n from reading_sessions where book_id=$1`, [one]))[0].n, 1);
  assert.deepEqual((await list()).map((r) => r.book_id), [two]);
});
await check('a device that was offline cannot revive a closed session', async () => {
  assert.equal(await put(s(1), one, 900000, true), false);
  assert.equal((await list()).length, 1);
});
await check('starting and pausing never writes reading history', async () => {
  await put(s(3), one, 0, true, 40); await put(s(3), one, 5000, false, 40);
  assert.equal((await q(`select count(*)::int n from reading_sessions where book_id=$1`, [one]))[0].n, 1);
  assert.equal((await q(`select current_page from books where id=$1`, [one]))[0].current_page, 40);
});
await check('invalid times and books that are not being read are rejected', async () => {
  await assert.rejects(put(s(4), one, -1, true), /inválida/);
  await assert.rejects(put(s(4), one, 86400001, true), /inválida/);
  await assert.rejects(db.query(`select reader_session_put($1,$2,2,0,0,true)`, [s(4), one]), /lectura/);
});
await check('sessions belong only to their reader', async () => {
  await as(leo);
  assert.equal((await list()).length, 0);
  await assert.rejects(put(s(5), one, 0, true), /disponible/);
  await db.query(`select reader_session_discard($1)`, [s(3)]);
  await assert.rejects(db.query(`select * from reader_active_sessions`), /permission/);
  await as(ana);
  assert.equal((await list()).length, 2);
  await db.query(`select reader_session_discard($1)`, [s(3)]);
  assert.deepEqual((await list()).map((r) => r.book_id), [two]);
  await db.exec(`reset role; set request.jwt.claim.sub=''; set role anon`);
  await assert.rejects(db.query(`select * from reader_session_list()`), /permission/);
});
await check('a finished book or a deleted one leaves no running session', async () => {
  await as(ana);
  await db.query(`select finish_active_book($1,1,'UTC')`, [two]);
  assert.equal((await list()).length, 0);
  await db.query(`delete from books where id=$1`, [two]);
  await db.exec('reset role');
  assert.equal((await q(`select count(*)::int n from reader_active_sessions`))[0].n, 0);
});
