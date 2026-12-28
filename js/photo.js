/*
  Reads a clothing photo in the browser. Nothing is uploaded to a server.
  It shrinks the photo, finds the main color, and cuts a small patch of fabric.
  It does not know what the item is, so the person picks the type.
*/
(function (root) {
  "use strict";
  const D = root.Data;

  function load(file) {
    return new Promise(function (resolve, reject) {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        const k = Math.min(1, 440 / Math.max(img.naturalWidth, img.naturalHeight));
        const c = document.createElement("canvas");
        c.width = Math.max(8, Math.round(img.naturalWidth * k)); c.height = Math.max(8, Math.round(img.naturalHeight * k));
        const x = c.getContext("2d", { willReadFrequently: true });
        x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
        x.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c);
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error("unreadable")); };
      img.src = url;
    });
  }

  // Lab color space: distances match what the eye sees.
  function lab(r, g, b) {
    const f = [r, g, b].map(function (v) { v /= 255; return v > 0.04045 ? Math.pow((v + 0.055) / 1.055, 2.4) : v / 12.92; });
    const q = [(0.4124 * f[0] + 0.3576 * f[1] + 0.1805 * f[2]) / 0.9505, 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2], (0.0193 * f[0] + 0.1192 * f[1] + 0.9505 * f[2]) / 1.089]
      .map(function (v) { return v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116; });
    return [116 * q[1] - 16, 500 * (q[0] - q[1]), 200 * (q[1] - q[2])];
  }
  const gap = function (a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); };
  const NAMED = Object.keys(D.COLORS).filter(function (k) { return k !== "gold" && k !== "silver"; }).map(function (k) {
    const n = parseInt(D.COLORS[k].hex.slice(1), 16);
    return { key: k, lab: lab(n >> 16, (n >> 8) & 255, n & 255) };
  });
  // Shadows change lightness more than hue, so lightness counts a little less.
  const nearest = function (p) {
    let best = null, d = Infinity;
    NAMED.forEach(function (c) {
      const g = Math.hypot((p[0] - c.lab[0]) * 0.8, p[1] - c.lab[1], p[2] - c.lab[2]);
      if (g < d) { d = g; best = c.key; }
    });
    return best;
  };

  // The part of the photo most likely to be solid fabric.
  function area(category) {
    if (category === "pants" || category === "jeans") return [0.36, 0.16, 0.28, 0.18];
    if (category === "shoes" || category === "accessory") return [0.25, 0.3, 0.5, 0.4];
    return [0.34, 0.36, 0.32, 0.32];
  }
  function pixels(c, box) {
    const w = Math.max(4, Math.round(c.width * box[2])), h = Math.max(4, Math.round(c.height * box[3]));
    const d = c.getContext("2d").getImageData(Math.round(c.width * box[0]), Math.round(c.height * box[1]), w, h).data;
    const out = [], step = Math.max(1, Math.floor(w * h / 2500)) * 4;
    for (let i = 0; i < d.length; i += step) out.push([d[i], d[i + 1], d[i + 2]]);
    return out;
  }
  const middle = function (list, i) { const s = list.map(function (p) { return p[i]; }).sort(function (a, b) { return a - b; }); return s[s.length >> 1]; };

  function read(canvas, category) {
    const box = area(category);
    const corners = [[0, 0, 0.08, 0.08], [0.92, 0, 0.08, 0.08], [0, 0.92, 0.08, 0.08], [0.92, 0.92, 0.08, 0.08]];
    const edge = [].concat.apply([], corners.map(function (b) { return pixels(canvas, b); }));
    const back = lab(middle(edge, 0), middle(edge, 1), middle(edge, 2));
    const all = pixels(canvas, box);
    const cloth = all.filter(function (p) { return gap(lab(p[0], p[1], p[2]), back) > 14; });
    const used = cloth.length > all.length * 0.15 ? cloth : all;

    const votes = {};
    used.forEach(function (p) { const k = nearest(lab(p[0], p[1], p[2])); (votes[k] = votes[k] || []).push(p); });
    const color = Object.keys(votes).sort(function (a, b) { return votes[b].length - votes[a].length; })[0];
    const main = votes[color];
    const hex = "#" + [0, 1, 2].map(function (i) { return middle(main, i).toString(16).padStart(2, "0"); }).join("");

    // Only use the fabric patch when the background is not showing in it.
    let swatch = "";
    if (cloth.length > all.length * 0.85 && category !== "shoes" && category !== "accessory") {
      const s = document.createElement("canvas");
      s.width = 120; s.height = 150;
      s.getContext("2d").drawImage(canvas, canvas.width * box[0], canvas.height * box[1], canvas.width * box[2], canvas.height * box[3], 0, 0, 120, 150);
      swatch = s.toDataURL("image/jpeg", 0.75);
    }
    return { color: color, hex: hex, swatch: swatch };
  }

  const toPhoto = function (canvas) { return canvas.toDataURL("image/jpeg", 0.75); };

  // A useful file name saves a tap. Most phone photos have none, so this is often blank.
  function typeFromName(name) {
    const n = name.toLowerCase().replace(/[^a-z]+/g, " ");
    const rules = [["traditional", /kurta|sherwani|veshti|dhoti|saree|sari|lehenga|salwar/], ["tshirt", /t shirt|tshirt|\btee\b|\bpolo\b/], ["sweater", /sweater|hoodie|jumper|cardigan|sweatshirt/],
      ["jacket", /jacket|blazer|coat/], ["jeans", /jeans|denim/], ["pants", /pants|trouser|chino|jogger|shorts/], ["skirt", /skirt/], ["dress", /\bdress\b/],
      ["shoes", /shoe|sneaker|boot|sandal|loafer|heels/], ["accessory", /watch|belt|\bcap\b|scarf|\bbag\b/], ["shirt", /shirt|blouse/]];
    const hit = rules.find(function (r) { return r[1].test(n); });
    return hit ? hit[0] : "";
  }

  root.Photo = { load: load, read: read, toPhoto: toPhoto, typeFromName: typeFromName };
})(window);
