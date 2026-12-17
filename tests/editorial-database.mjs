import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { db, as, q, check, outsider, member } from './audit-database.mjs';

await db.exec('reset role');
for (const file of ['0015_immutable_reward_evidence.sql', '0016_reader_plans_whop.sql', '0021_editorial_profiles.sql']) {
  await db.exec(readFileSync(new URL('../drizzle/migrations/' + file, import.meta.url), 'utf8'));
}
const grant = (user, slug = 'editorial-uno') =>
  db.query(`select grant_editorial_profile($1,$2,'Editorial Uno','Libros','https://x.test/logo.png','https://tienda.test')`, [user, slug]);
const asService = () => db.exec(`reset role; set role service_role`);

await check('granting an editorial makes its admin Pro with source editorial', async () => {
  await db.exec('reset role');
  await grant(outsider);
  const m = (await q(`select is_paid, payment_source, access_expires_at from memberships where user_id=$1`, [outsider]))[0];
  assert.equal(m.is_paid, true); assert.equal(m.payment_source, 'editorial'); assert.equal(m.access_expires_at, null);
  assert.equal((await q(`select reader_is_pro($1) p`, [outsider]))[0].p, true);
});
await check('readers cannot call grant/revoke or write the table', async () => {
  await as(member);
  await assert.rejects(db.query(`select grant_editorial_profile($1,'otra','Otra','','','')`, [member]), /permission/);
  await assert.rejects(db.query(`select revoke_editorial_profile($1)`, [outsider]), /permission/);
  await assert.rejects(db.exec(`insert into editorial_profiles(owner_user_id,slug,name) values('${member}','hack','Hack')`), /permission/);
});
await check('anon reads verified profiles only through public columns', async () => {
  await db.exec(`reset role; set role anon`);
  const rows = await q(`select slug,name,logo_url,store_url from editorial_profiles`);
  assert.equal(rows.length, 1); assert.equal(rows[0].slug, 'editorial-uno');
  await assert.rejects(db.exec(`select owner_user_id from editorial_profiles`), /permission/);
  await db.exec('reset role'); await db.exec(`update editorial_profiles set verified=false`);
  await db.exec(`set role anon`);
  assert.equal((await q(`select 1 from editorial_profiles`)).length, 0);
  await db.exec('reset role'); await db.exec(`update editorial_profiles set verified=true`);
});
await check('invalid slug and non-https urls are rejected', async () => {
  await db.exec('reset role');
  await assert.rejects(grant(member, 'Mala Slug'), /check|violates/);
  await assert.rejects(db.query(`select grant_editorial_profile($1,'ok-slug','Ok','','http://x.test/a.png','')`, [member]), /check|violates/);
});
await check('revoke returns the account to free', async () => {
  await db.exec('reset role');
  await db.query(`select revoke_editorial_profile($1)`, [outsider]);
  assert.equal((await q(`select count(*) n from editorial_profiles`))[0].n, 0);
  assert.equal((await q(`select reader_is_pro($1) p`, [outsider]))[0].p, false);
});
await check('an active Whop membership is not overridden by editorial', async () => {
  await db.exec('reset role');
  await db.query(`insert into profiles(id,display_name) values($1,'x') on conflict (id) do nothing`, [member]);
  await db.query(`insert into memberships(user_id,email,is_paid,payment_source,plan,status) values($1,'w@example.test',true,'whop','monthly','active')
    on conflict (user_id) do update set is_paid=true,payment_source='whop',status='active'`, [member]);
  await grant(member, 'whop-editorial');
  assert.equal((await q(`select payment_source from memberships where user_id=$1`, [member]))[0].payment_source, 'whop');
});
console.log('editorial database assertions passed');
await db.close();
