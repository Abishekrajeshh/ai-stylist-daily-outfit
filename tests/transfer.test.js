// Run with: node --test tests/*.test.js
const test = require("node:test");
const assert = require("node:assert");
const D = require("../js/data.js");
const T = require("../js/transfer.js");

const PHOTO = "data:image/jpeg;base64,/9j/4AAQ";
const mine = [
  { id: "item-a1", name: "Blue shirt", category: "shirt", color: "blue", season: "all", formality: "smart", covers: "top", photo: PHOTO, sample: false, hex: "#2b62c4", swatch: PHOTO },
  { id: "item-b2", name: "Silk set", category: "traditional", color: "teal", season: "all", formality: "formal", covers: "full", photo: "", sample: false }
];
const file = (items, more) => JSON.stringify({ app: "ai-stylist-wardrobe", version: 1, items, ...more });

test("a wardrobe comes back exactly as it was, without the samples", () => {
  const r = T.fromFile(T.toFile(D.sampleItems().concat(mine)), D.sampleItems());
  assert.deepEqual(r, { items: mine, already: 0, skipped: 0 });
});
test("adding the same file twice changes nothing", () => {
  const r = T.fromFile(T.toFile(mine), mine);
  assert.deepEqual(r, { items: [], already: 2, skipped: 0 });
});
test("files that are not a wardrobe are refused", () => {
  for (const t of ["", "hello", "null", "[]", "{}", '{"app":"other","version":1,"items":[]}']) assert.throws(() => T.fromFile(t, []), /not a wardrobe file/);
  assert.throws(() => T.fromFile(file([], { version: 2 }), []), /newer version/);
  assert.throws(() => T.fromFile(file(Array(1001).fill(mine[0])), []), /1,000/);
});
test("broken items are skipped and unsafe values are dropped", () => {
  const bad = [null, 5, {}, { ...mine[0], category: "constructor" }, { ...mine[0], color: "__proto__" }, { ...mine[0], id: '"><img>' }, { ...mine[0], name: " " }];
  assert.equal(T.fromFile(file(bad), []).skipped, bad.length);
  const odd = { ...mine[0], photo: "https://example.com/x.png", swatch: '"/><script>', hex: "red;", season: "x", formality: "y", sample: true, extra: 1 };
  const [i] = T.fromFile(file([odd]), []).items;
  assert.equal(i.photo, ""); assert.equal(i.season, "all"); assert.equal(i.formality, "casual"); assert.equal(i.sample, false);
  for (const k of ["swatch", "hex", "extra"]) assert.ok(!(k in i));
});
