import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { startDb, newUser, signIn, fakeChain, config } from './helpers.js';
import { createApp } from '../../src/app.js';
import { REFILLS } from '../../src/db/refills.js';

let env;
const scout = newUser().address;
let app;
let chain;
beforeAll(async () => {
  env = await startDb();
  chain = fakeChain();
  app = createApp({ db: env.db, config: { ...config, scoutAddress: scout }, chain });
});
afterAll(() => env?.stop());

describe('GET /v1/proof (public)', () => {
  it('works without login and shows only real stored data', async () => {
    const res = await request(app).get('/v1/proof');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ scout: { address: scout, usdcBalance: '0' }, payments: [], refills: [], totals: { payments: 0, refills: 0 } });
    expect(typeof res.body.market.open).toBe('boolean');
    expect(res.body.market).toHaveProperty('nextOpenAt');
  });

  it("shows Scout's payments and the refills of Scout's agent only, without user ids", async () => {
    const owner = newUser();
    const a = await signIn(app, owner);
    const sa = (await a.post('/v1/agents').send({ name: 'Scout', walletAddress: scout.toLowerCase() })).body.agent;
    const other = (await a.post('/v1/agents').send({ name: 'Other', walletAddress: newUser().address })).body.agent;
    const TX = `0x${'c'.repeat(64)}`;
    await env.db.collection(REFILLS).insertMany([
      { refillId: 'p1', agentId: sa.id, state: 'confirmed', usdcOut: '988785', txHash: TX, createdAt: new Date(), history: [] },
      { refillId: 'p2', agentId: other.id, state: 'confirmed', usdcOut: '5', createdAt: new Date(), history: [] },
    ]);
    await env.db.collection('scoutRuns').insertMany([
      { runId: 'r1', status: 'paid', costUsdc: '30000', x402TxHash: `0x${'d'.repeat(64)}`, summary: 'US market open', url: 'https://x402stock.xyz/api/v1/market-pulse', payTo: '0x3070Fbb3803819fB5BdfE9286fdc6325A877fA85', createdAt: new Date() },
      { runId: 'r2', status: 'pending', costUsdc: '30000', createdAt: new Date() },
    ]);
    chain.state.balances.set(scout, 1_500_000n);
    const res = await request(app).get('/v1/proof');
    expect(res.body.refills).toHaveLength(1);
    expect(res.body.refills[0]).toMatchObject({ state: 'confirmed', usdcOut: '988785', txHash: TX });
    expect(res.body.refills[0].agentId).toBeUndefined();
    expect(res.body.payments).toEqual([expect.objectContaining({ status: 'paid', costUsdc: '30000', summary: 'US market open', seller: 'x402stock.xyz', item: 'market-pulse' })]);
    expect(res.body.totals).toMatchObject({ payments: 1, paidUsdc: '30000', refills: 1, refilledUsdc: '988785' });
    expect(res.body.scout.usdcBalance).toBe('1500000');
    expect(res.body.earned).toEqual([]); // owner has no permission in this test
    expect(JSON.stringify(res.body)).not.toContain(owner.address.toLowerCase());
  });

  it("lists the owner's demo agents with their refills, first-registered wallet only", async () => {
    const owner = await signIn(app, newUser());
    const demoWallet = newUser().address;
    const demoApp = createApp({ db: env.db, config: { ...config, scoutAddress: scout, demoAgentAddresses: [demoWallet, 'not-an-address', scout] }, chain });
    const mine = (await owner.post('/v1/agents').send({ name: 'Demo agent', walletAddress: demoWallet })).body.agent;
    const TX = `0x${'e'.repeat(64)}`;
    await env.db.collection(REFILLS).insertOne({ refillId: 'd1', agentId: mine.id, state: 'confirmed', usdcOut: '478788', txHash: TX, createdAt: new Date(), history: [] });
    const intruder = await signIn(demoApp, newUser());
    const fake = (await intruder.post('/v1/agents').send({ name: 'Fake demo', walletAddress: demoWallet })).body.agent;
    await env.db.collection(REFILLS).insertOne({ refillId: 'd2', agentId: fake.id, state: 'confirmed', usdcOut: '999', createdAt: new Date(), history: [] });
    chain.state.balances.set(demoWallet, 2_700_000n);
    const res = await request(demoApp).get('/v1/proof');
    expect(res.body.demoAgents).toHaveLength(1);
    expect(res.body.demoAgents[0]).toMatchObject({ name: 'Demo agent', address: demoWallet, usdcBalance: '2700000' });
    expect(res.body.demoAgents[0].refills).toEqual([expect.objectContaining({ usdcOut: '478788', txHash: TX })]);
    expect(res.body.demoAgents[0].refills[0].agentId).toBeUndefined();
  });

  it('Checkpoint C #7: someone else adding Scout\'s address as their agent adds nothing to /proof', async () => {
    const before = (await request(app).get('/v1/proof')).body.refills.length;
    const intruder = await signIn(app, newUser());
    const fake = (await intruder.post('/v1/agents').send({ name: 'Fake scout', walletAddress: scout })).body.agent;
    await env.db.collection(REFILLS).insertOne({ refillId: 'x1', agentId: fake.id, state: 'confirmed', usdcOut: '999', createdAt: new Date(), history: [] });
    expect((await request(app).get('/v1/proof')).body.refills).toHaveLength(before);
  });

  it('spending log: seller and item come only from a real https URL', async () => {
    const { whatWasBought } = await import('../../src/routes/proof.js');
    expect(whatWasBought('https://x402stock.xyz/api/v1/market-pulse')).toEqual({ seller: 'x402stock.xyz', item: 'market-pulse' });
    expect(whatWasBought(undefined)).toEqual({ seller: null, item: null });
    expect(whatWasBought('javascript:alert(1)')).toEqual({ seller: null, item: null });
  });

  it('chain down → balance "unavailable", never a guess', async () => {
    chain.state.fail = true;
    const res = await request(app).get('/v1/proof');
    expect(res.body.scout.usdcBalance).toBe('unavailable');
    chain.state.fail = false;
  });
});
