// Run with: node --test tests/stylist.test.js
const test = require("node:test");
const assert = require("node:assert");
const D = require("../js/data.js");
const S = require("../js/stylist.js");

const W = D.sampleItems();
const profile = { style: "classic", fit: "regular", likes: [], avoids: [] };
const day = (o) => Object.assign({ day: "Tuesday", temp: 22, rain: false, occasion: "casual", mood: "easy", profile }, o);
const go = (o, opts, w) => S.generate(w || W, day(o), opts);
const all = (fn) => {
  for (const occasion of Object.keys(D.OCCASIONS)) for (const mood of Object.keys(D.MOODS))
    for (const style of Object.keys(D.STYLES)) for (const temp of [-5, 5, 12, 17, 18, 24, 35])
      for (const rain of [true, false]) fn({ occasion, mood, temp, rain, profile: { ...profile, style } });
};

test("every plan gives a complete outfit, with a layer only when cold", () => all((o) => {
  const { look, reasons } = go(o);
  assert.ok(look.top && look.shoes && look.accessory, JSON.stringify(o));
  assert.ok(look.bottom || look.top.covers === "full", JSON.stringify(o));
  assert.equal(!!look.layer, o.temp < S.LAYER_BELOW);
  assert.ok(reasons.length >= 1);
}));
test("rain never picks white shoes or pale bottoms when there is a choice", () => all((o) => {
  if (!o.rain) return;
  const { look } = go(o);
  assert.notEqual(look.shoes.color, "white");
  if (look.bottom) assert.ok(D.COLORS[look.bottom.color].light < 0.7, JSON.stringify(o) + look.bottom.name);
}));
test("rain rules out white and cream shoes even when they fit the day better", () => {
  const shoe = (id, color, formality) => ({ id, name: id, category: "shoes", color, season: "all", formality });
  const rest = W.filter((i) => i.category !== "shoes");
  for (const color of ["white", "cream"]) {
    const w = rest.concat(shoe("pale", color, "formal"), shoe("dark", "black", "casual"));
    const plan = { rain: true, occasion: "interview", profile: { ...profile, likes: [color], avoids: ["black"] } };
    const seen = [];
    for (let i = 0; i < 12; i++) { const r = go(plan, { seen }, w); assert.equal(r.look.shoes.id, "dark"); seen.push(r.core); }
    assert.equal(go({ ...plan, rain: false }, {}, w).look.shoes.id, "pale");
  }
  const only = go({ rain: true }, {}, rest.concat(shoe("pale", "white", "casual")));
  assert.equal(only.look.shoes.id, "pale");
  assert.ok(only.missing.some((m) => /pale/.test(m)));
});
test("rain does not send leather shoes to the gym", () => {
  const shoe = (id, color, formality) => ({ id, name: id, category: "shoes", color, season: "all", formality });
  const rest = W.filter((i) => i.category !== "shoes");
  const w = rest.concat(shoe("white trainers", "white", "sport"), shoe("leather", "brown", "formal"));
  const r = go({ rain: true, occasion: "gym" }, {}, w);
  assert.equal(r.look.shoes.id, "white trainers");
  assert.ok(r.missing.some((m) => /pale/.test(m)));
  assert.equal(go({ rain: true, occasion: "gym" }, {}, w.concat(shoe("black trainers", "black", "sport"))).look.shoes.id, "black trainers");
});
test("office and interview get a formal shirt, trousers and smart shoes", () => all((o) => {
  if (!["office", "interview"].includes(o.occasion)) return;
  const { look } = go(o);
  assert.equal(look.top.category, "shirt", JSON.stringify(o));
  assert.equal(look.bottom.category, "pants", JSON.stringify(o));
  assert.equal(look.shoes.formality, "formal", JSON.stringify(o));
}));
test("festival picks traditional wear, and copes without it", () => {
  assert.equal(go({ occasion: "festival" }).look.top.category, "traditional");
  const r = go({ occasion: "festival" }, {}, W.filter((i) => i.category !== "traditional"));
  assert.equal(r.look.top.category, "shirt");
  assert.ok(r.missing.some((m) => /traditional/.test(m)));
});
test("gym picks sportswear", () => all((o) => {
  if (o.occasion !== "gym") return;
  const { look } = go(o);
  assert.deepEqual([look.top.formality, look.bottom.formality, look.shoes.formality], ["sport", "sport", "sport"]);
}));
test("two bright colors that clash are never worn together when there is a choice", () => {
  assert.ok(S.pairScore({ color: "red" }, { color: "green" }) < 0);
  assert.ok(S.pairScore({ color: "red" }, { color: "navy" }) > 0);
  const mk = (id, category, color) => ({ id, name: id, category, color, season: "all", formality: "casual" });
  const w = [mk("red tee", "tshirt", "red"), mk("green pants", "jeans", "green"), mk("black jeans", "jeans", "black"), mk("s", "shoes", "black")];
  assert.equal(go({ mood: "bold" }, {}, w).look.bottom.color, "black");
});
test("a saved outfit is not suggested again first", () => {
  const first = go({});
  assert.notEqual(go({}, { saved: [first.core] }).core, first.core);
});
test("try another gives different looks, then starts again", () => {
  const seen = []; let r;
  for (let i = 0; i < 5; i++) { r = go({}, { seen }); assert.ok(!seen.includes(r.core)); seen.push(r.core); }
  const w = W.filter((i) => ["sample-1", "sample-12", "sample-20"].includes(i.id));
  const one = go({ occasion: "office" }, {}, w);
  const two = go({ occasion: "office" }, { seen: [one.core] }, w);
  assert.ok(two.restarted && two.onlyOne);
});
test("missing categories are named and the rest is still picked", () => {
  const r = go({ temp: 5 }, {}, [W[0]]);
  assert.equal(r.look.top.id, W[0].id);
  assert.match(r.missing.join(" "), /pants or jeans.*shoes.*jacket or sweater/);
  assert.match(go({}, {}, [W[17]]).missing.join(" "), /no top/);
});
test("colors to avoid are avoided", () => {
  const p = { ...profile, avoids: ["white", "navy"] };
  const { look } = go({ occasion: "office", profile: p });
  for (const k of S.SLOTS) if (look[k]) assert.ok(!p.avoids.includes(look[k].color));
});
test("a week has seven different outfits and spreads the tops", () => {
  const days = D.DAYS.map((d, i) => ({ day: d, temp: 15, rain: i === 2, occasion: i < 5 ? "office" : "casual" }));
  const week = S.planWeek(W, days, profile, []);
  assert.equal(new Set(week.map((r) => r.core)).size, 7);
  assert.ok(new Set(week.map((r) => r.look.top.id)).size >= 3);
});
test("your own clothes come first, and samples only fill the gaps", () => {
  const mine = [{ id: "a", name: "Green shirt", category: "shirt", color: "green", season: "all", formality: "smart", sample: false },
    { id: "b", name: "Black pants", category: "pants", color: "black", season: "all", formality: "smart", sample: false }];
  all((o) => {
    const { look } = go(o, {}, S.ownFirst(W.concat(mine)));
    assert.equal(look.top.id, "a"); assert.equal(look.bottom.id, "b"); assert.ok(look.shoes.sample);
  });
});
test("a dress counts as a full outfit", () => {
  const dress = { id: "d", name: "Navy dress", category: "dress", color: "navy", season: "all", formality: "smart" };
  const r = go({ occasion: "party" }, {}, [dress, W[19]]);
  assert.equal(r.look.top.id, "d"); assert.equal(r.look.bottom, null);
  assert.ok(!r.missing.some((m) => /pants/.test(m)));
});
