"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { calcQuote, encodeQuote, decodeQuote } = require("../app.js");

test("lawn: base + extra area + extras + travel, GST inclusive", () => {
  const r = calcQuote({
    service: "lawn", qty: 400, extras: ["edges", "greenwaste"],
    distanceKm: 18, urgency: 1, gstInclusive: true,
  });
  // 45 base + (400-300)*0.08=8 + 25 + 30 + (18-10)*1.2=9.6
  assert.equal(r.total, 117.6);
  assert.ok(r.gstAmount > 0);
});

test("cleaning: urgency multiplier and GST exclusive", () => {
  const r = calcQuote({
    service: "cleaning", qty: 4, extras: ["deep"],
    distanceKm: 5, urgency: 1.2, gstInclusive: false,
  });
  // base 90 + 2 extra bedrooms*30=60 + deep 80 = 230; +20% = 276; +15% GST = 317.4
  assert.equal(r.total, 317.4);
});

test("handyman: minimum job, free travel zone", () => {
  const r = calcQuote({
    service: "handyman", qty: 1, extras: [],
    distanceKm: 10, urgency: 1, gstInclusive: true,
  });
  assert.equal(r.total, 85);
  assert.equal(r.lines.length, 1);
});

test("quote link encoding round-trips Chinese text", () => {
  const q = { id: "QS-TEST", bizName: "快乐花园", custName: "王小明", total: 117.6 };
  assert.deepEqual(decodeQuote(encodeQuote(q)), q);
});

test("unknown service is rejected", () => {
  assert.throws(() => calcQuote({ service: "plumbing", qty: 1 }));
});
