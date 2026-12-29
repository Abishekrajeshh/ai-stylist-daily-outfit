/*
  The stylist. Plain rules, no AI and no network calls.

  1. Sort the wardrobe into slots: top, bottom, shoes, layer, accessory.
  2. Score every item for the weather, occasion, mood and profile.
  3. Combine the best few items per slot and score how the colors work together.
  4. Take the highest score that has not just been shown.
  5. Explain the pick, and say what the wardrobe is missing.
*/
(function (root) {
  "use strict";
  const D = typeof module !== "undefined" && module.exports ? require("./data.js") : root.Data;

  const LAYER_BELOW = 18;   // Celsius. Below this, add a layer.
  const PER_SLOT = 7;       // Items per slot that go into the combination step.
  const LEVEL = { sport: 0, casual: 1, smart: 2, formal: 3 };

  const OCCASION_RULES = {
    office:    { level: 2.6, like: { shirt: 4, pants: 4, dress: 4, skirt: 3, tshirt: -4, jeans: -4 } },
    interview: { level: 3,   like: { shirt: 7, pants: 7, dress: 5, skirt: 4, tshirt: -8, jeans: -8, traditional: -4 } },
    casual:    { level: 1,   like: { dress: 1, skirt: 1, tshirt: 2, jeans: 2 } },
    date:      { level: 2,   like: { shirt: 3, dress: 5, skirt: 2, tshirt: -1 } },
    gym:       { level: 0,   like: { tshirt: 7, dress: -14, skirt: -9, shirt: -8, pants: 3, jeans: -9, jacket: 1, sweater: -3 } },
    travel:    { level: 1,   like: { tshirt: 2, jeans: 2 } },
    festival:  { level: 2.6, like: { traditional: 14, dress: 3, shirt: 2, pants: 2, tshirt: -4, jeans: -2 } },
    party:     { level: 2,   like: { dress: 5, skirt: 2, shirt: 2, jeans: 1 } }
  };

  const color = function (item) { return D.COLORS[item.color] || D.COLORS.grey; };
  const isDark = function (item) { return color(item).light <= 0.4; };
  const isPale = function (item) { return color(item).light >= 0.9; };

  // A dress or a full traditional set covers the top and the bottom.
  const isFull = function (item) { return item.category === "dress" || (item.category === "traditional" && item.covers === "full"); };

  function slotsOf(item) {
    switch (item.category) {
      case "shirt": case "tshirt": case "traditional": case "dress": return "top";
      case "sweater": case "jacket": return "layer";
      case "pants": case "jeans": case "skirt": return "bottom";
      case "shoes": return "shoes";
      default: return "accessory";
    }
  }

  function seasonScore(season, t) {
    if (season === "summer") return t >= 22 ? 2 : t < 15 ? -5 : -1;
    if (season === "winter") return t < 14 ? 3 : t > 21 ? -7 : 0;
    if (season === "mild") return t >= 11 && t <= 23 ? 2 : -2;
    return 0;
  }

  function itemScore(item, ctx) {
    const rule = OCCASION_RULES[ctx.occasion] || OCCASION_RULES.casual;
    const p = ctx.profile || {};
    const c = color(item);
    const weekend = ctx.day === "Saturday" || ctx.day === "Sunday";
    const level = LEVEL[item.formality] === undefined ? 1 : LEVEL[item.formality];
    // Weekends lean slightly less formal, except where the dress code is fixed.
    const fixed = ctx.occasion === "interview" || ctx.occasion === "gym" || ctx.occasion === "festival";
    const target = weekend && !fixed ? Math.max(1, rule.level - 0.3) : rule.level;

    let s = -3 * Math.abs(level - target) + (rule.like[item.category] || 0);
    // Sportswear belongs in the gym, and only sportswear does.
    if ((ctx.occasion === "gym") !== (level === 0)) s -= 8;
    // Keep traditional wear for the days that call for it.
    if (item.category === "traditional" && ctx.occasion !== "festival") s -= 5;
    s += seasonScore(item.season, ctx.temp);

    if (ctx.temp < 10 && (item.category === "dress" || item.category === "skirt")) s -= 3;

    if ((p.likes || []).includes(item.color)) s += 2.5;
    if ((p.avoids || []).includes(item.color)) s -= 9;

    if (ctx.rain) {
      if (item.category === "shoes" && isPale(item)) s -= 14;
      if (slotsOf(item) === "bottom") s += isDark(item) ? 3 : -4;
      if (item.category === "jacket") s += 3;
    }
    if (item.category === "jacket" && ctx.temp < 10) s += 3;

    switch (ctx.mood) {
      case "easy": if (level <= 1) s += 1; if (item.category === "sweater") s += 1; break;
      case "sharp": s += level >= 2 ? 1.5 : 0; if (isDark(item)) s += 0.7; break;
      case "bold": s += c.kind === "bright" ? 3 : c.kind === "soft" ? 2 : 0; break;
      case "quiet": s += c.kind === "neutral" ? 1.5 : -1; break;
    }
    switch (p.style) {
      case "minimal": s += c.kind === "neutral" ? 1.5 : c.kind === "bright" ? -2 : 0; break;
      case "classic": s += (level === 2 ? 1 : 0) + (c.kind === "neutral" ? 0.7 : 0); break;
      case "streetwear": if (["tshirt", "jeans"].includes(item.category)) s += 1.5; if (level === 1) s += 0.7; break;
      case "office": s += level >= 2 ? 1.2 : 0; break;
      case "traditional": if (item.category === "traditional" && ctx.occasion !== "gym") s += 6; break;
      case "colorful": s += c.kind === "neutral" ? 0 : 2; break;
    }
    return s;
  }

  // Neutrals go with everything. Two bright colors far apart on the wheel clash.
  function pairScore(a, b) {
    const x = color(a), y = color(b);
    if (x.kind === "neutral" || y.kind === "neutral") return 1;
    let gap = Math.abs(x.hue - y.hue);
    if (gap > 180) gap = 360 - gap;
    const brights = (x.kind === "bright") + (y.kind === "bright");
    if (gap <= 30) return 1;
    if (brights === 2) return -7;
    if (brights === 1) return -3;
    return gap >= 150 ? 0.5 : -0.5;
  }

  function comboScore(look) {
    const parts = [look.top, look.bottom, look.shoes, look.layer].filter(Boolean);
    let s = 0;
    for (let i = 0; i < parts.length; i++)
      for (let j = i + 1; j < parts.length; j++) s += pairScore(parts[i], parts[j]);

    if (look.top && look.bottom) {
      const gap = Math.abs(color(look.top).light - color(look.bottom).light);
      s += gap > 0.3 ? 1.5 : 0;
      if (look.top.color === look.bottom.color) s -= 2;
    }
    if (look.layer && look.top && look.layer.color === look.top.color) s -= 1.5;
    if (look.layer && look.bottom && look.layer.color === look.bottom.color) s -= 0.7;
    // Match leather to the watch strap when both are brown or both are black.
    if (look.shoes && look.accessory && look.shoes.color === look.accessory.color) s += 1;
    return s;
  }

  const SLOTS = ["top", "bottom", "shoes", "layer", "accessory"];
  function signature(look) {
    return SLOTS.map(function (k) { return look[k] ? look[k].id : "-"; }).join("|");
  }
  // The same clothes with a different watch still count as the same outfit.
  function coreSignature(look) {
    return SLOTS.slice(0, 4).map(function (k) { return look[k] ? look[k].id : "-"; }).join("|");
  }

  /*
    ctx: { day, temp (Celsius), rain, occasion, mood, profile }
    opts.seen: core signatures already shown, skipped while other looks remain
    opts.saved: core signatures of saved outfits, marked down so they repeat less
    opts.used: { itemId: count } used by the weekly planner to spread items out
  */
  function generate(wardrobe, ctx, opts) {
    opts = opts || {};
    const seen = new Set(opts.seen || []);
    const saved = new Set(opts.saved || []);
    const used = opts.used || {};
    const needLayer = ctx.temp < LAYER_BELOW;

    const slots = { top: [], bottom: [], shoes: [], layer: [], accessory: [] };
    wardrobe.forEach(function (item) {
      const slot = slotsOf(item);
      let s = itemScore(item, ctx);
      const weight = slot === "top" ? 3 : slot === "bottom" ? 2 : slot === "layer" ? 1.5 : 0.7;
      s -= (used[item.id] || 0) * weight;
      slots[slot].push({ item: item, s: s });
    });
    // No shirt or tee at all: a sweater can stand in as the top.
    if (!slots.top.length) {
      slots.top = slots.layer.filter(function (x) { return x.item.category === "sweater"; });
    }
    // White shoes stay home in the rain when another pair will do.
    // For the gym, only another sport pair will do.
    if (ctx.rain) {
      const others = slots.shoes.filter(function (x) { return !isPale(x.item); });
      if (others.some(function (x) { return ctx.occasion !== "gym" || x.item.formality === "sport"; })) slots.shoes = others;
    }
    const keep = function (list) {
      const best = list.sort(function (a, b) { return b.s - a.s; }).slice(0, PER_SLOT);
      return best.length ? best : [null];
    };
    const tops = keep(slots.top), bottoms = keep(slots.bottom), shoes = keep(slots.shoes);
    const layers = needLayer ? keep(slots.layer) : [null];
    const accessories = keep(slots.accessory).slice(0, 4);

    const looks = new Map();
    tops.forEach(function (t) {
      const full = t && isFull(t.item);
      (full ? [null] : bottoms).forEach(function (b) {
        shoes.forEach(function (sh) {
          layers.forEach(function (l) {
            if (l && t && l.item.id === t.item.id) l = null;
            accessories.forEach(function (a) {
              const look = {
                top: t && t.item, bottom: b && b.item, shoes: sh && sh.item,
                layer: l && l.item, accessory: a && a.item
              };
              let s = comboScore(look);
              [t, b, sh, l, a].forEach(function (x) { if (x) s += x.s; });
              // A full set fills two slots, so it earns its own item score for both.
              if (full) s += Math.max(0, t.s) * 0.5;
              const core = coreSignature(look);
              if (saved.has(core)) s -= 6;
              const old = looks.get(core);
              if (!old || s > old.score) looks.set(core, { look: look, score: s, core: core });
            });
          });
        });
      });
    });

    const ranked = Array.from(looks.values()).sort(function (a, b) { return b.score - a.score; });
    const fresh = ranked.filter(function (r) { return !seen.has(r.core); });
    // Stop offering looks far below the best one. Go round again instead.
    const floor = ranked[0].score - 16;
    let pick = fresh.find(function (r) { return r.score >= floor; });
    const restarted = !pick;
    if (!pick) pick = ranked[0];

    return {
      look: pick.look, core: pick.core, score: pick.score, restarted: restarted,
      onlyOne: ranked.length === 1,
      reasons: explain(pick.look, ctx),
      missing: findMissing(pick.look, wardrobe, ctx, needLayer)
    };
  }

  /* ---------- Words ---------- */

  const low = function (item) { return item.name.charAt(0).toLowerCase() + item.name.slice(1); };
  const the = function (item) { return "the " + low(item); };
  const plural = function (item) { return /s$/i.test(item.name.trim()) && !/dress$/i.test(item.name); };
  const verb = function (item, one, many) { return plural(item) ? many : one; };
  const cap = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };

  // Pick one of a few phrasings. The same outfit always gets the same words.
  function say(look, salt, list) {
    const key = coreSignature(look) + salt;
    let n = 0;
    for (let i = 0; i < key.length; i++) n = (n * 31 + key.charCodeAt(i)) >>> 0;
    return list[n % list.length];
  }

  function explain(look, ctx) {
    const out = [];
    const top = look.top, bottom = look.bottom, shoes = look.shoes, layer = look.layer;
    const level = function (i) { return i ? LEVEL[i.formality] : 0; };

    if (top) {
      const name = low(top), trad = top.category === "traditional", dress = top.category === "dress";
      const lines = {
        office: top.category === "shirt" ? ["Work-ready, but you won’t feel stiff in it.", "Smart enough for a last-minute meeting, easy enough for your desk."] : dress ? ["One piece and you’re ready for work."] : null,
        interview: level(top) >= 2 && !trad ? ["Clean and simple, so they remember you and not your clothes.", "Sharp without trying too hard. That’s what you want in an interview."] : null,
        casual: ["Easy, comfortable, done.", "Good for doing not much, or for wherever the day goes."],
        date: level(top) >= 2 ? ["You look like you made an effort, just not too much of one.", "Put together, but still you."] : ["Relaxed, so you can be too."],
        gym: level(top) === 0 ? ["Easy to move in, and you won’t mind sweating in it."] : null,
        travel: ["Comfortable for a long seat, and you’ll still look good when you land.", "Soft where it counts, tidy enough for wherever you’re going."],
        festival: trad ? ["This is what " + (plural(top) ? "those " : "that ") + name + (plural(top) ? " are for." : " is for."), "Let the " + name + " do the talking today."] : null,
        party: ["Dressed up enough for the photos, easy enough to stay late.", "It stands out a little, and that’s the point tonight."]
      };
      if (lines[ctx.occasion]) out.push(say(look, "o", lines[ctx.occasion]));
    }

    if (layer) {
      out.push(say(look, "l", ["It’s chilly, so throw the " + low(layer) + " over it.", "You’ll want the " + low(layer) + " on top. It’s cold out."]));
    }

    if (ctx.rain) {
      if (bottom && isDark(bottom) && shoes && !isPale(shoes)) out.push(say(look, "r", ["It’s wet out, so I kept the bottom half dark and left white shoes out.", "Dark " + (bottom.category === "skirt" ? "skirt" : bottom.category) + " and darker shoes won’t show the rain."]));
      else if (shoes && !isPale(shoes)) out.push("The shoes can take a bit of rain.");
    } else if (!layer && ctx.temp >= 27) {
      out.push("It’s hot, so no extra layers.");
    }

    if (top && bottom) {
      const a = color(top), b = color(bottom);
      const an = a.label.toLowerCase(), bn = b.label.toLowerCase();
      if (top.color === bottom.color) out.push(cap(an) + " on " + bn + " always looks deliberate.");
      else if (a.kind === "neutral" && b.kind === "neutral") out.push(say(look, "c", [cap(an) + " with " + bn + " is hard to get wrong.", cap(an) + " and " + bn + " just work together."]));
      else if (b.kind === "neutral") out.push(say(look, "c", ["The " + bn + " stays quiet and lets the " + an + " stand out.", cap(an) + " is the star here. The " + bn + " keeps it calm."]));
      else if (a.kind === "neutral") out.push("The " + bn + " adds some color, and the " + an + " balances it.");
      else if (pairScore(top, bottom) > 0) out.push(cap(an) + " and " + bn + " are close enough to look planned.");
    }

    const p = ctx.profile || {};
    const worn = SLOTS.map(function (k) { return look[k]; }).filter(Boolean);
    const liked = worn.find(function (i) { return (p.likes || []).includes(i.color); });
    if (liked) out.push("And there’s " + color(liked).label.toLowerCase() + " in there, because you like it.");
    if (!out.length) out.push("It’s the closest match in your wardrobe right now.");
    return out.slice(0, 4);
  }

  const FIT_TIPS = {
    slim: "Tuck it in and keep the ankles neat. It suits a slim fit.",
    regular: "Try a half tuck if it feels plain.",
    relaxed: "Leave it untucked and roll the sleeves once."
  };
  function fitTip(fit, look, ctx) {
    if (!look.top || isFull(look.top) || look.top.category === "traditional") return "";
    if (ctx.occasion === "gym") return "";
    if (ctx.occasion === "interview" || ctx.occasion === "office") {
      return fit === "relaxed" ? "I know you like it loose, but tuck this one in." : "Tuck it in for this one.";
    }
    return FIT_TIPS[fit] || "";
  }

  function findMissing(look, wardrobe, ctx, needLayer) {
    const out = [];
    const p = ctx.profile || {};
    const fullSet = look.top && isFull(look.top);
    if (!look.top) out.push("You have no top yet. Add a shirt or t-shirt.");
    if (!look.bottom && !fullSet) out.push("You have no pants or jeans yet. Add a pair to finish the look.");
    if (!look.shoes) out.push("You have no shoes here yet. Add a pair to finish the look.");
    if (needLayer && !look.layer) out.push("It’s cold and you have no layer yet. Add a jacket or sweater.");
    if (!look.accessory) out.push("No watch or accessory yet, but the outfit works without one.");

    const owns = function (test) { return wardrobe.some(test); };
    const smart = function (i) { return LEVEL[i.formality] >= 2; };
    const goodTop = function (i) { return (i.category === "shirt" || i.category === "dress") && smart(i); };
    const goodBottom = function (i) { return (i.category === "pants" || i.category === "skirt") && smart(i); };
    const goodShoes = function (i) { return i.category === "shoes" && smart(i); };
    const formalDay = ctx.occasion === "office" || ctx.occasion === "interview";
    if (formalDay && look.top && !owns(goodTop))
      out.push("A proper shirt would be better here. This is the closest you have.");
    if (formalDay && look.bottom && !owns(goodBottom))
      out.push("Trousers would be better here. This is the closest you have.");
    if (formalDay && look.shoes && !owns(goodShoes))
      out.push("Smart shoes would be better here. These are the closest you have.");
    if (ctx.occasion === "festival" && !wardrobe.some(function (i) { return i.category === "traditional"; }))
      out.push("You haven’t added any traditional wear, so this is the next best thing.");
    if (ctx.occasion === "gym" && look.shoes && !owns(function (i) { return i.category === "shoes" && i.formality === "sport"; }))
      out.push("You have no sport shoes yet. Worth adding for the gym.");
    if (ctx.rain && look.shoes && isPale(look.shoes))
      out.push("These shoes are pale, so rain may mark them. A dark pair would help.");
    const avoided = SLOTS.map(function (k) { return look[k]; }).filter(function (i) { return i && (p.avoids || []).includes(i.color); });
    if (avoided.length)
      out.push("You avoid " + color(avoided[0]).label.toLowerCase() + ", but " + the(avoided[0]) + " " + verb(avoided[0], "was", "were") + " the best match you own.");
    return out;
  }

  // Your own clothes come first. A sample is used only for a slot you have not filled yet.
  function ownFirst(wardrobe) {
    const mine = new Set(wardrobe.filter(function (i) { return !i.sample; }).map(slotsOf));
    return wardrobe.filter(function (i) { return !i.sample || !mine.has(slotsOf(i)); });
  }

  // Seven looks that share the wardrobe out across the week.
  function planWeek(wardrobe, days, profile, savedCores) {
    const used = {}, seen = [];
    return days.map(function (d) {
      const r = generate(wardrobe, Object.assign({ mood: "", profile: profile }, d), { used: used, seen: seen, saved: savedCores });
      seen.push(r.core);
      SLOTS.forEach(function (k) { if (r.look[k]) used[r.look[k].id] = (used[r.look[k].id] || 0) + 1; });
      return r;
    });
  }

  const api = { isFull, ownFirst, generate, planWeek, pairScore, signature, coreSignature, fitTip, slotsOf, SLOTS, LAYER_BELOW };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Stylist = api;
})(typeof window !== "undefined" ? window : globalThis);
