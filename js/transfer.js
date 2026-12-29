/*
  Moves a wardrobe to another phone or computer as a file. No server.
  A file can come from anywhere, so every value is checked before it is used.
*/
(function (root) {
  "use strict";
  const D = typeof module !== "undefined" && module.exports ? require("./data.js") : root.Data;
  const APP = "ai-stylist-wardrobe", MAX_ITEMS = 1000;
  const has = function (obj, key) { return typeof key === "string" && Object.prototype.hasOwnProperty.call(obj, key); };
  const image = function (v) { return typeof v === "string" && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(v) ? v : ""; };

  function clean(raw) {
    if (!raw || typeof raw !== "object" || !has(D.CATEGORIES, raw.category) || !has(D.COLORS, raw.color)) return null;
    const name = typeof raw.name === "string" ? raw.name.trim().slice(0, 60) : "";
    if (!name || typeof raw.id !== "string" || !/^[\w-]{1,60}$/.test(raw.id)) return null;
    const item = {
      id: raw.id, name: name, category: raw.category, color: raw.color,
      season: has(D.SEASONS, raw.season) ? raw.season : "all",
      formality: has(D.FORMALITY, raw.formality) ? raw.formality : "casual",
      covers: raw.category === "traditional" && raw.covers === "full" ? "full" : "top",
      photo: image(raw.photo), sample: false
    };
    if (/^#[0-9a-f]{6}$/i.test(raw.hex || "")) item.hex = raw.hex;
    if (image(raw.swatch)) item.swatch = raw.swatch;
    return item;
  }

  // Only the person's own clothes. Every copy of the app already has the samples.
  function toFile(wardrobe) {
    return JSON.stringify({ app: APP, version: 1, items: wardrobe.filter(function (i) { return !i.sample; }) });
  }

  // Returns the items to add. Items that are already here are left alone.
  function fromFile(text, wardrobe) {
    let data = null;
    try { data = JSON.parse(text); } catch (e) { /* handled below */ }
    if (!data || data.app !== APP || !Array.isArray(data.items)) throw new Error("That is not a wardrobe file from this app.");
    if (data.version !== 1) throw new Error("That file is from a newer version of the app. Refresh this page and try again.");
    if (data.items.length > MAX_ITEMS) throw new Error("That file has more than 1,000 items, which is too many to add.");
    const ids = new Set(wardrobe.map(function (i) { return i.id; }));
    const out = { items: [], already: 0, skipped: 0 };
    data.items.forEach(function (raw) {
      const item = clean(raw);
      if (!item) out.skipped++;
      else if (ids.has(item.id)) out.already++;
      else { ids.add(item.id); out.items.push(item); }
    });
    return out;
  }

  const api = { toFile: toFile, fromFile: fromFile };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Transfer = api;
})(typeof window !== "undefined" ? window : globalThis);
