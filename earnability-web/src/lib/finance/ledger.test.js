import test from "node:test";
import assert from "node:assert/strict";
import { replay, proposeAppend, walletView } from "./ledger.server.js";
import { createFinancialService } from "./store-contract.server.js";

const make = (type, reference, cents, eventId = type + ":" + reference) =>
  ({ type, reference, cents, eventId, userId: "consumer-a", mode: "sandbox", evidenceRef: "test-evidence:" + eventId });
const confirm = (key, n) => make("reward_confirmed", key, n);
const clear = (key, n) => make("reward_cleared", key, n);
const view = (events) => replay(events, "consumer-a", "sandbox");

test("provider confirmed is pending, not withdrawable", () => {
  const p = view([confirm("r1", 35)]);
  assert.equal(p.balances.pending, 35);
  assert.equal(p.balances.available, 0);
  assert.equal(walletView(p, { enabled: true, minimumCents: 1, feeCents: 0 }).cashout.eligible, false);
});
test("settlement, reserve and payout conserve balances", () => {
  const p = view([confirm("r1", 500), clear("r1", 500), make("cashout_reserved","p1", 400), make("cashout_paid","p1", 400)]);
  assert.deepEqual(p.balances, { pending:0, available:100, reserved:0, paid:400, reversed:0, debt:0 });
  assert.equal(walletView(p).cashout.eligible, false);
});
test("identical event is idempotent and altered duplicate is rejected", () => {
  const e = confirm("r1",35);
  assert.equal(proposeAppend([e],e,"consumer-a","sandbox").changed,false);
  assert.throws(() => proposeAppend([e],{...e,cents:36},"consumer-a","sandbox"),/conflict/);
  assert.throws(() => view([e,confirm("r1",35),make("reward_confirmed","r1",35,"different")]),/already/);
});
test("reversal of pending reward does not affect available funds", () => {
  const p = view([confirm("r1",35),make("reward_reversed","r1",35)]);
  assert.equal(p.balances.pending,0); assert.equal(p.balances.reversed,35);
  assert.throws(() => view([confirm("r1",35),make("reward_reversed","r1",35),clear("r1",35)]),/not pending/);
});
test("reversal after payout creates deficit and blocks withdrawal", () => {
  const history = [confirm("r1",100),clear("r1",100),make("cashout_reserved","p1",100),make("cashout_paid","p1",100),make("reward_reversed","r1",100)];
  assert.equal(view(history).balances.debt,100);
  assert.equal(walletView(view(history)).cashout.frozen,true);
  const p = view([...history,confirm("r2",150),clear("r2",150)]);
  assert.equal(p.balances.debt,0); assert.equal(p.balances.available,50);
});
test("failed reserved payout recovers debt before returning funds", () => {
  const p = view([confirm("r1",100),clear("r1",100),make("cashout_reserved","p1",100),make("reward_reversed","r1",100),make("cashout_failed","p1",100)]);
  assert.equal(p.balances.debt,0); assert.equal(p.balances.available,0);
  assert.equal(p.balances.reversed,100);
});
test("reject overspend, invalid amounts, wrong account and mixed modes", () => {
  assert.throws(() => view([confirm("r1",100),clear("r1",100),make("cashout_reserved","p1",100),make("cashout_reserved","p2",1)]),/eligible/);
  assert.throws(() => view([confirm("r1",1.1)]),/invalid/);
  assert.throws(() => view([{...confirm("r1",1),userId:"consumer-b"}]),/mismatch/);
  assert.throws(() => view([{...confirm("r1",1),mode:"live"}]),/mismatch/);
  assert.throws(() => view([confirm("r1",10),clear("r1",9)]),/not pending/);
});
test("storage contract requires adapter, refuses live writes and handles racing duplicate", async () => {
  assert.throws(() => createFinancialService(null),/adapter/);
  // Isolated test double ONLY; production code supplies no memory store.
  const events = [];
  const service = createFinancialService({
    async snapshot() { return { revision:events.length,events:[...events] }; },
    async compareAndAppend(_user,_mode,revision,event) {
      if (revision !== events.length) return false;
      events.push(event); return true;
    },
  });
  const e = confirm("r1",35);
  const responses = await Promise.all([service.appendSandboxEvent("consumer-a",e),service.appendSandboxEvent("consumer-a",e)]);
  assert.equal(responses.filter(r=>r.changed).length,1);
  assert.equal((await service.readWallet("consumer-a","sandbox")).balances.pending,35);
  await assert.rejects(service.appendSandboxEvent("consumer-a",{...e,mode:"live"}),/disabled/);
});
test("uncertain commit stops without retry", async () => {
  let writes = 0;
  const service = createFinancialService({
    async snapshot() { return {revision:0,events:[]}; },
    async compareAndAppend() { writes++; return undefined; },
  });
  await assert.rejects(service.appendSandboxEvent("consumer-a",confirm("r1",35)),/uncertain/);
  assert.equal(writes,1);
});
