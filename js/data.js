/* Shared lists and sample data. Nothing here is personal. */
(function (root) {
  "use strict";

  // light: 0 = very dark, 1 = very light. hue only matters for non-neutrals.
  const COLORS = {
    black:      { label: "Black",      hex: "#23262b", kind: "neutral", light: 0.05 },
    charcoal:   { label: "Charcoal",   hex: "#4a4f57", kind: "neutral", light: 0.25 },
    grey:       { label: "Grey",       hex: "#9ea4ab", kind: "neutral", light: 0.6 },
    white:      { label: "White",      hex: "#fafafa", kind: "neutral", light: 1 },
    cream:      { label: "Cream",      hex: "#efe5cf", kind: "neutral", light: 0.92 },
    beige:      { label: "Beige",      hex: "#cfb996", kind: "neutral", light: 0.75 },
    brown:      { label: "Brown",      hex: "#6b4630", kind: "neutral", light: 0.25 },
    navy:       { label: "Navy",       hex: "#26375a", kind: "neutral", light: 0.15 },
    denim:      { label: "Denim blue", hex: "#4d6d94", kind: "neutral", light: 0.38 },
    lightblue:  { label: "Light blue", hex: "#a9c6e2", kind: "soft",   light: 0.78, hue: 210 },
    blue:       { label: "Blue",       hex: "#2b62c4", kind: "bright", light: 0.4,  hue: 220 },
    teal:       { label: "Teal",       hex: "#22777a", kind: "soft",   light: 0.38, hue: 182 },
    green:      { label: "Green",      hex: "#2f8a4e", kind: "bright", light: 0.42, hue: 140 },
    olive:      { label: "Olive",      hex: "#6c6f3f", kind: "soft",   light: 0.38, hue: 64 },
    yellow:     { label: "Yellow",     hex: "#f0c93a", kind: "bright", light: 0.8,  hue: 48 },
    mustard:    { label: "Mustard",    hex: "#c4902b", kind: "soft",   light: 0.58, hue: 40 },
    orange:     { label: "Orange",     hex: "#dd7430", kind: "bright", light: 0.55, hue: 24 },
    red:        { label: "Red",        hex: "#c23238", kind: "bright", light: 0.4,  hue: 358 },
    burgundy:   { label: "Burgundy",   hex: "#722a3c", kind: "soft",   light: 0.22, hue: 345 },
    pink:       { label: "Pink",       hex: "#e2a3b4", kind: "soft",   light: 0.72, hue: 344 },
    purple:     { label: "Purple",     hex: "#6c4a92", kind: "bright", light: 0.35, hue: 268 },
    gold:       { label: "Gold",       hex: "#c5a251", kind: "neutral", light: 0.65 },
    silver:     { label: "Silver",     hex: "#c3c8cd", kind: "neutral", light: 0.78 }
  };

  const CATEGORIES = {
    shirt:       { label: "Shirt",             group: "Tops" },
    tshirt:      { label: "T-shirt",           group: "Tops" },
    sweater:     { label: "Sweater",           group: "Layers" },
    jacket:      { label: "Jacket",            group: "Layers" },
    pants:       { label: "Pants",             group: "Bottoms" },
    jeans:       { label: "Jeans",             group: "Bottoms" },
    skirt:       { label: "Skirt",             group: "Bottoms" },
    dress:       { label: "Dress",             group: "Dresses" },
    shoes:       { label: "Shoes",             group: "Shoes" },
    accessory:   { label: "Watch / accessory", group: "Accessories" },
    traditional: { label: "Traditional wear",  group: "Traditional" }
  };
  const GROUPS = ["Tops", "Layers", "Bottoms", "Dresses", "Shoes", "Accessories", "Traditional"];

  const SEASONS = { all: "All year", summer: "Summer", winter: "Winter", mild: "Spring and autumn" };
  const FORMALITY = { sport: "Sport", casual: "Casual", smart: "Smart casual", formal: "Formal" };
  const OCCASIONS = {
    office: "Office", casual: "Casual", date: "Date", gym: "Gym", travel: "Travel",
    festival: "Festival", interview: "Interview", party: "Party"
  };
  const MOODS = { easy: "Relaxed", sharp: "Sharp", bold: "Bold", quiet: "Low-key" };
  const STYLES = {
    minimal: "Minimal", classic: "Classic", streetwear: "Streetwear",
    office: "Office", traditional: "Traditional", colorful: "Colorful"
  };
  const FITS = { slim: "Slim", regular: "Regular", relaxed: "Relaxed" };
  const FIGURES = { man: "Man", woman: "Woman", flat: "Clothes only" };
  const SKINS = { light: "Light", tan: "Tan", brown: "Brown", deep: "Deep" };
  // The most common formality for each type, used for quick photo uploads.
  const USUAL = { shirt: "smart", tshirt: "casual", sweater: "casual", jacket: "smart", pants: "smart", jeans: "casual", skirt: "smart", dress: "smart", shoes: "casual", accessory: "smart", traditional: "formal" };
  const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

  // Sample wardrobe: [name, category, color, season, formality, covers]
  const SAMPLES = [
    ["White Oxford shirt", "shirt", "white", "all", "formal"],
    ["Light blue shirt", "shirt", "lightblue", "all", "formal"],
    ["Olive overshirt", "shirt", "olive", "mild", "casual"],
    ["Burgundy shirt", "shirt", "burgundy", "all", "smart"],
    ["Plain black tee", "tshirt", "black", "all", "casual"],
    ["Grey training tee", "tshirt", "grey", "all", "sport"],
    ["Mustard tee", "tshirt", "mustard", "summer", "casual"],
    ["Navy crew sweater", "sweater", "navy", "winter", "smart"],
    ["Cream knit sweater", "sweater", "cream", "winter", "casual"],
    ["Charcoal blazer", "jacket", "charcoal", "all", "formal"],
    ["Black rain jacket", "jacket", "black", "all", "casual"],
    ["Navy trousers", "pants", "navy", "all", "formal"],
    ["Grey trousers", "pants", "grey", "all", "formal"],
    ["Beige chinos", "pants", "beige", "all", "smart"],
    ["Black joggers", "pants", "black", "all", "sport"],
    ["Dark blue jeans", "jeans", "denim", "all", "casual"],
    ["Black jeans", "jeans", "black", "all", "casual"],
    ["White sneakers", "shoes", "white", "all", "casual"],
    ["Black running shoes", "shoes", "black", "all", "sport"],
    ["Brown leather shoes", "shoes", "brown", "all", "formal"],
    ["Black leather shoes", "shoes", "black", "all", "formal"],
    ["Silver watch", "accessory", "silver", "all", "smart"],
    ["Brown strap watch", "accessory", "brown", "all", "smart"],
    ["Black sports watch", "accessory", "black", "all", "sport"],
    ["Cream kurta", "traditional", "cream", "all", "formal", "top"],
    ["Teal kurta set", "traditional", "teal", "all", "formal", "full"],
    ["Black ankle boots", "shoes", "black", "all", "casual"]
  ];

  function sampleItems() {
    return SAMPLES.map(function (s, i) {
      return {
        id: "sample-" + (i + 1), name: s[0], category: s[1], color: s[2],
        season: s[3], formality: s[4], covers: s[5] || "top", photo: "", sample: true
      };
    });
  }

  const api = { COLORS, CATEGORIES, GROUPS, SEASONS, FORMALITY, OCCASIONS, MOODS, STYLES, FITS, FIGURES, SKINS, USUAL, DAYS, sampleItems };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Data = api;
})(typeof window !== "undefined" ? window : globalThis);
