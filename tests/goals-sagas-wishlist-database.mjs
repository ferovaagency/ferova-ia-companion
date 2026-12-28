import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { db, as, q, check } from './audit-database.mjs';

const sql = (file) => readFileSync(new URL('../drizzle/migrations/' + file, import.meta.url), 'utf8');
const ana = '00000000-0000-4000-8000-000000000030', leo = '00000000-0000-4000-8000-000000000031', wide = '00000000-0000-4000-8000-000000000032';
await db.exec('reset role');
await db.query(`insert into auth.users(id,email) values($1,'ana@example.test'),($2,'leo@example.test'),($3,'w@example.test')`, [ana, leo, wide]);
await db.query(`insert into profiles(id,display_name,reading_goal) values($1,'Ana',24),($2,'Leo',12),($3,'W',5000) on conflict (id) do update set reading_goal=excluded.reading_goal`, [ana, leo, wide]);
await db.exec(sql('0015_immutable_reward_evidence.sql'));
await db.exec(sql('0026_goals_oracle_history_sagas_wish_link.sql'));
await db.exec(sql('0026_goals_oracle_history_sagas_wish_link.sql')); // Idempotente.
const year = (await q(`select extract(year from now() at time zone 'America/Bogota')::int y`))[0].y;
const anon = () => db.exec(`reset role; set request.jwt.claim.sub=''; set role anon`);
const goals = async () => Object.fromEntries((await q(`select year,goal from reader_goals order by year`)).map((r) => [r.year, r.goal]));

await check('the goal readers already had becomes the 2026 goal, clamped', async () => {
  await as(ana); assert.equal((await goals())[2026], 24);
  await as(wide); assert.equal((await goals())[2026], 999);
});
await check('a new year gets its own goal and past goals do not change', async () => {
  await as(ana);
  await db.query(`select set_reading_goal($1,30)`, [year + 1]);
  const g = await goals();
  assert.equal(g[year + 1], 30); assert.equal(g[2026], 24);
  assert.equal((await q(`select reading_goal from profiles where id=$1`, [ana]))[0].reading_goal, 30);
});
await check('older apps that edit the profile goal change only the current year', async () => {
  await as(ana);
  await db.query(`update profiles set reading_goal=18 where id=$1`, [ana]);
  const g = await goals();
  assert.equal(g[year], 18); assert.equal(g[year + 1], 30);
});
await check('goals are private and cannot be written around the function', async () => {
  await as(leo);
  assert.equal((await goals())[2026], 12);
  await assert.rejects(db.query(`insert into reader_goals(user_id,year,goal) values($1,2030,1)`, [leo]), /permission/);
  await assert.rejects(db.query(`select set_reading_goal($1,0)`, [year]), /entre 1 y 999/);
  await assert.rejects(db.query(`select set_reading_goal(2150,3)`), /año/);
  await anon();
  await assert.rejects(db.query(`select set_reading_goal($1,3)`, [year]), /permission/);
});
await check('oracle suggestions and sagas belong only to their reader', async () => {
  await as(ana);
  await db.query(`insert into reader_oracle_suggestions(options) values('[{"title":"Dune","author":"Frank Herbert"}]')`);
  await db.query(`insert into reader_sagas(name,author,books) values('Mundodisco','Terry Pratchett','[{"n":1,"title":"El color de la magia"}]')`);
  await assert.rejects(db.query(`insert into reader_sagas(name,books) values(' mundodisco ','[{"title":"x"}]')`), /unique/);
  await assert.rejects(db.query(`insert into reader_oracle_suggestions(options) values('[]')`), /check/);
  await assert.rejects(db.query(`insert into reader_oracle_suggestions(user_id,options) values($1,'[{"title":"x"}]')`, [leo]), /row-level/);
  await as(leo);
  assert.equal((await q(`select * from reader_oracle_suggestions`)).length, 0);
  assert.equal((await q(`select * from reader_sagas`)).length, 0);
  await anon();
  await assert.rejects(db.query(`select * from reader_sagas`), /permission/);
});
let token;
await check('a wish list is not visible until its owner creates the link', async () => {
  await as(ana);
  await db.query(`insert into reader_wishes(title,author,description) values('Circe','Madeline Miller','nota privada')`);
  await db.query(`insert into books(user_id,title,author,pages,status,user_rating,user_review) values('${ana}','Libro secreto','Autora',100,'READING',5,'reseña privada')`);
  await anon();
  assert.equal((await q(`select reader_wish_link_public('x') p`))[0].p, null);
  await as(ana);
  token = (await q(`select reader_wish_link_save('Ana','Cumplo en marzo',false) t`))[0].t;
  assert.match(token, /^[0-9a-f]{32}$/);
});
await check('visitors get only what the owner chose to show', async () => {
  await anon();
  const p = (await q(`select reader_wish_link_public($1) p`, [token]))[0].p;
  assert.deepEqual(p, { name: 'Ana', message: 'Cumplo en marzo', reading: null, wishes: [{ title: 'Circe', author: 'Madeline Miller', cover_url: null }] });
  await assert.rejects(db.query(`select * from reader_wish_links`), /permission/);
  await assert.rejects(db.query(`select * from reader_wishes`), /permission/);
});
await check('reading activity needs its own opt-in and never carries reviews', async () => {
  await as(ana);
  assert.equal((await q(`select reader_wish_link_save('Ana','',true) t`))[0].t, token);
  await anon();
  const p = (await q(`select reader_wish_link_public($1) p`, [token]))[0].p;
  assert.deepEqual(p.reading.current, [{ title: 'Libro secreto', author: 'Autora' }]);
  assert.doesNotMatch(JSON.stringify(p), /reseña|nota privada|example\.test/);
});
await check('other readers cannot see or touch the link; changing or turning it off kills the old one', async () => {
  await as(leo);
  assert.equal((await q(`select * from reader_wish_links`)).length, 0);
  await db.query(`select reader_wish_link_off()`);
  await anon();
  assert.ok((await q(`select reader_wish_link_public($1) p`, [token]))[0].p);
  await as(ana);
  const next = (await q(`select reader_wish_link_save('Ana','',false,true) t`))[0].t;
  assert.notEqual(next, token);
  await anon();
  assert.equal((await q(`select reader_wish_link_public($1) p`, [token]))[0].p, null);
  await as(ana); await db.query(`select reader_wish_link_off()`);
  await anon();
  assert.equal((await q(`select reader_wish_link_public($1) p`, [next]))[0].p, null);
});
await check('book data lookups have their own hourly limit and never spend Oracle requests', async () => {
  await as(ana);
  for (let i = 0; i < 60; i++) assert.equal((await q(`select claim_koa_enrich() ok`))[0].ok, true);
  assert.equal((await q(`select claim_koa_enrich() ok`))[0].ok, false);
  await db.query(`select claim_koa_request()`);
});
