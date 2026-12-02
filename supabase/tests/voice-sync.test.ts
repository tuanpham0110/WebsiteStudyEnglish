import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { asAnon, asUser, createTestDb, createUser, expectDbError, type Db } from './harness';

let db: Db;
const A = '70000000-0000-4000-8000-000000000001';
const B = '70000000-0000-4000-8000-000000000002';
const id = '70000000-0000-4000-8000-000000000003';
const path = `${A}/${id}.wav`;
beforeAll(async () => {
    db = await createTestDb();
    await createUser(db, A, 'sync-a@example.com');
    await createUser(db, B, 'sync-b@example.com');
});
beforeEach(async () => {
    await db.query(`delete from storage.objects`);
    await db.query(`delete from public.voice_clips`);
    await asUser(db, A, q => q.query(`insert into public.voice_clips(id,user_id,sentence,recorded_at,size_bytes,storage_path) values ($1,$2,'Hello',now(),3,$3)`, [id,A,path]));
});
afterAll(async () => { await db.close(); });
const list = (user: string) => asUser(db, user, q => q.query<{ clips: { id: string; sync_status: string }[] }>('select public.list_my_voice_clips() as clips')).then(r => r.rows[0].clips);

it('derives pending/ready from the object lifecycle without losing reservations', async () => {
    expect(await list(A)).toEqual([expect.objectContaining({ id, sync_status: 'pending' })]);
    await asUser(db,A,q => q.query(`insert into storage.objects(bucket_id,name,owner) values ('voice-journal',$1,$2)`,[path,A]));
    expect(await list(A)).toEqual([expect.objectContaining({ id, sync_status: 'ready' })]);
    await asUser(db,A,q => q.query(`delete from storage.objects where bucket_id = 'voice-journal' and name = $1`,[path]));
    expect(await list(A)).toEqual([expect.objectContaining({ id, sync_status: 'pending' })]);
});
it('isolates users, denies anonymous calls and does not grant metadata updates', async () => {
    expect(await list(B)).toEqual([]);
    await expectDbError(asAnon(db,q => q.query('select public.list_my_voice_clips()')), /permission denied/);
    await expectDbError(asUser(db,A,q => q.query(`update public.voice_clips set sentence = 'changed' where id = $1`,[id])), /permission denied/);
});

it('does not let another user upload, read or delete the owner’s object or reservation', async () => {
    await expectDbError(asUser(db,B,q => q.query(`insert into storage.objects(bucket_id,name,owner) values ('voice-journal',$1,$2)`,[path,B])), /row-level security/);
    await asUser(db,A,q => q.query(`insert into storage.objects(bucket_id,name,owner) values ('voice-journal',$1,$2)`,[path,A]));
    await asUser(db,B,async q => {
        expect((await q.query(`select * from storage.objects where name = $1`,[path])).rows).toEqual([]);
        expect((await q.query(`delete from storage.objects where name = $1 returning id`,[path])).rows).toEqual([]);
        expect((await q.query(`delete from public.voice_clips where id = $1 returning id`,[id])).rows).toEqual([]);
    });
    expect(await list(A)).toEqual([expect.objectContaining({ id, sync_status: 'ready' })]);
    expect(await list(B)).toEqual([]);
});

it('cannot create a reservation for another user or fake ownership in its path', async () => {
    const otherId = '70000000-0000-4000-8000-000000000004';
    const sql = `insert into public.voice_clips(id,user_id,sentence,recorded_at,size_bytes,storage_path) values ($1,$2,'Hello',now(),3,$3)`;
    await expectDbError(asUser(db,B,q => q.query(sql,[otherId,A,`${A}/${otherId}.wav`])), /row-level security/);
    await expectDbError(asUser(db,B,q => q.query(sql,[otherId,B,`${A}/${otherId}.wav`])), /check constraint/);
});

it('does not mark a reservation ready for a matching path in another bucket', async () => {
    await db.query(`insert into storage.buckets(id,name) values ('other','other') on conflict do nothing`);
    await db.query(`insert into storage.objects(bucket_id,name,owner) values ('other',$1,$2)`,[path,A]);
    expect(await list(A)).toEqual([expect.objectContaining({ sync_status: 'pending' })]);
});

it('rejects an authenticated role with no user identity', async () => {
    await expectDbError(db.transaction(async q => {
        await q.query(`select set_config('request.jwt.claims', '{"role":"authenticated"}', true)`);
        await q.exec('set local role authenticated');
        await q.query('select public.list_my_voice_clips()');
    }), /not authenticated/);
});
