/*
  Draws a man or a woman wearing the outfit. This is an illustration, not a photo try-on.
  Each garment uses the color of the real item. If the item has a clear photo,
  a small piece of its fabric is used too.
*/
(function (root) {
  "use strict";
  const C = 120; // Center line of the 240 x 500 drawing.
  const BODY = {
    man:   { s: 46, a: 38, w: 34, h: 35, arm: 15, leg: 11, neck: 10 },
    woman: { s: 38, a: 31, w: 25, h: 35, arm: 11.5, leg: 9.5, neck: 7.5 }
  };
  const SKIN = { light: "#f0cfb4", tan: "#d9a57c", brown: "#a9714a", deep: "#6d4630" };
  // Quiet outlines. The shading filter gives the clothes their shape.
  const T = function (item) {
    const t = root.Garments.tones(item);
    return Object.assign({}, t, { edge: root.Garments.mix(t.solid, t.edge, 0.55) });
  };
  const FILTERS = [["fig-cloth", 6, -6, -3, 0.3], ["fig-soft", 3, -3, -1, 0.2]].map(function (f) {
    return `<filter id="${f[0]}" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB"><feGaussianBlur in="SourceAlpha" stdDeviation="${f[1]}"/><feOffset dx="${f[2]}" dy="${f[3]}" result="o"/><feComposite in="SourceAlpha" in2="o" operator="out" result="i"/><feFlood flood-color="#0b1424" flood-opacity="${f[4]}"/><feComposite in2="i" operator="in" result="s"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="s"/></feMerge></filter>`;
  }).join("");
  const shaded = function (s, soft) { return s ? `<g filter="url(#${soft ? "fig-soft" : "fig-cloth"})">${s}</g>` : ""; };

  // Draw one side, then mirror it.
  const both = function (s) { return s + `<g transform="matrix(-1 0 0 1 ${2 * C} 0)">${s}</g>`; };

  function armPath(b, to) {
    const x0 = C + b.s - b.arm / 2, x1 = C + b.s + 5, x2 = C + b.s + 9;
    if (to === "short") return `M${x0} 104Q${x0 + 5} 122 ${x1 - 1} 146`;
    return `M${x0} 104Q${x0 + 7} 140 ${x1} 176L${x2} ${to === "hand" ? 250 : 238}`;
  }
  // A thick line makes the arm. A slightly thicker one behind it makes the outline.
  function limb(d, width, fill, edge) {
    return `<path d="${d}" fill="none" stroke="${edge}" stroke-width="${width + 1.2}"/><path d="${d}" fill="none" stroke="${fill}" stroke-width="${width}"/>`;
  }
  const sleeves = function (b, t, to, extra) { return both(limb(armPath(b, to), b.arm + extra, t.fill, t.edge)); };

  // Half of the outline, going down. ease = how loose the garment is.
  function torso(b, ease, hem, neck) {
    const a = b.a + ease, w = b.w + ease, h = b.h + ease, n = b.neck + 4;
    const flare = hem > 262 ? (hem - 262) * 0.1 : 0;
    const side = function (m) {
      const x = function (v) { return C + m * v; };
      return { neck: `${x(n)} 85`, down: `L${x(b.s)} 97Q${x(b.s + 2)} 104 ${x(a + 1)} 138Q${x(w)} 176 ${x(w)} 204${hem > 206 ? `Q${x(h + 1)} 226 ${x(h + 1 + flare)} ${hem}` : ""}` };
    };
    const r = side(1), l = side(-1);
    const up = `L${C - (hem > 206 ? b.h + ease + 1 + flare : b.w + ease)} ${hem}` + (hem > 206 ? `Q${C - (b.h + ease + 1)} 226 ${C - (b.w + ease)} 204` : "") +
      `Q${C - (b.w + ease)} 176 ${C - (b.a + ease + 1)} 138Q${C - (b.s + 2)} 104 ${C - b.s} 97L${l.neck}`;
    return `M${r.neck}${r.down}${up}${neck === "v" ? `L${C} 112Z` : `Q${C} ${neck === "crew" ? 98 : 92} ${r.neck}Z`}`;
  }

  function legs(b, t, kind) {
    const out = kind === "jeans" ? b.leg + 3 : kind === "slim" ? b.leg + 1 : b.leg + 5, h = b.h + 2;
    const mid = C + 20;
    const d = `M${C} 204L${C + b.w + 1} 204Q${C + h + 2} 228 ${C + h + 1} 262Q${C + h - 1} 330 ${mid + out} 468L${mid - out + 1} 468Q${C + 5} 340 ${C} 272Z`;
    let s = both(`<path d="${d}" fill="${t.fill}" stroke="${t.edge}"/>`);
    s += `<path d="M${C - b.w - 1} 204h${2 * b.w + 2}l1 9h-${2 * b.w + 4}z" fill="${t.shade}" stroke="${t.edge}"/>`;
    s += `<path d="M${C} 213v30" fill="none" stroke="${t.edge}"/>`;
    s += both(`<path d="M${C + b.w - 9} 214q2 14 ${b.h - b.w + 13} 18" fill="none" stroke="${t.edge}"/>`);
    if (kind === "jeans") s += both(`<path d="M${mid - out + 1} 459h${2 * out}v9h-${2 * out}z" fill="${t.shade}" stroke="${t.edge}"/>`);
    if (kind === "pants") s += both(`<path d="M${mid - 1} 250L${mid + 1} 466" fill="none" stroke="${t.edge}" stroke-opacity=".45"/>`);
    return s;
  }
  function skirt(b, t) {
    return `<path d="M${C - b.w - 1} 204h${2 * b.w + 2}Q${C + b.h + 8} 250 ${C + b.h + 14} 348H${C - b.h - 14}Q${C - b.h - 8} 250 ${C - b.w - 1} 204z" fill="${t.fill}" stroke="${t.edge}"/>
      <path d="M${C - b.w - 1} 204h${2 * b.w + 2}l1 8h-${2 * b.w + 4}z" fill="${t.shade}" stroke="${t.edge}"/><path d="M${C - 14} 214l-7 132M${C + 14} 214l7 132" fill="none" stroke="${t.edge}" stroke-opacity=".5"/>`;
  }

  function shoes(item, t) {
    const smart = item.formality === "formal" || item.formality === "smart";
    const sole = smart ? t.shade : "#f4f4f2";
    return both(`<path d="M${C + 12} 462h17q0 12 7 20 3 6-3 9h-18q-7-1-6-9 3-9 3-20z" fill="${t.solid}" stroke="${t.edge}"/>
      <path d="M${C + 9} 487q-1 7 6 7h18q6-1 5-7-14 5-29 0z" fill="${sole}" stroke="${t.edge}"/>
      ${smart ? `<path d="M${C + 12} 479q10-5 22 0" fill="none" stroke="${t.edge}"/>` : `<path d="M${C + 15} 471h13M${C + 14} 477h17" stroke="${t.edge}" fill="none"/>`}`);
  }

  function top(item, b, t, tucked, covered) {
    // Under a jacket or sweater the sleeves are hidden.
    const arms = function (to, extra) { return covered ? "" : sleeves(b, t, to, extra); };
    const c = item.category, line = `fill="none" stroke="${t.edge}"`;
    if (c === "traditional") {
      return arms("wrist", 5) + `<path d="${torso(b, 5, 346, "low")}" fill="${t.fill}" stroke="${t.edge}"/>
        <path d="M${C - 5} 92h10v66h-10z" fill="${t.shade}" stroke="${t.edge}"/><path d="M${C - b.neck - 4} 85q${b.neck + 4} 13 ${2 * b.neck + 8} 0l1-6q-${b.neck + 5} 11-${2 * b.neck + 10} 0z" fill="${t.shade}" stroke="${t.edge}"/>
        ${both(`<path d="M${C + b.h + 3} 290l3 54" ${line}/>`)}<g fill="#c5a251"><circle cx="${C}" cy="104" r="1.700"/><circle cx="${C}" cy="120" r="1.700"/><circle cx="${C}" cy="136" r="1.700"/></g>`;
    }
    if (c === "dress") {
      const w = b.w + 2, k = b.h + 22;
      return arms("short", 4) + `<path d="${torso(b, 2, 204, "crew")}" fill="${t.fill}" stroke="${t.edge}"/>
        <path d="M${C - w} 203h${2 * w}Q${C + b.h + 8} 240 ${C + k} 362Q${C} 374 ${C - k} 362Q${C - b.h - 8} 240 ${C - w} 203z" fill="${t.fill}" stroke="${t.edge}"/>
        <path d="M${C - w} 199h${2 * w}v8h-${2 * w}z" fill="${t.shade}" stroke="${t.edge}"/><path d="M${C - 13} 212l-13 150M${C + 13} 212l13 150M${C} 212v154" ${line} stroke-opacity=".4"/>`;
    }
    const hem = tucked ? 206 : 258;
    if (c === "shirt") {
      return arms("wrist", 4) + `<path d="${torso(b, 3, hem, "low")}" fill="${t.fill}" stroke="${t.edge}"/>
        <path d="M${C} 98V${hem}" ${line}/>${both(`<path d="M${C} 99l${b.neck + 5}-20 6 10-9 17z" fill="${t.shade}" stroke="${t.edge}"/>`)}
        <g fill="${t.edge}"><circle cx="${C + 3}" cy="118" r="1.200"/><circle cx="${C + 3}" cy="140" r="1.200"/><circle cx="${C + 3}" cy="162" r="1.200"/><circle cx="${C + 3}" cy="184" r="1.200"/></g>`;
    }
    const knit = c === "sweater";
    return arms(knit ? "wrist" : "short", 6) + `<path d="${torso(b, knit ? 5 : 3, hem, "crew")}" fill="${t.fill}" stroke="${t.edge}"/>
      <path d="M${C - b.neck - 4} 85q${b.neck + 4} 26 ${2 * b.neck + 8} 0" ${line} stroke-width="3"/>`;
  }

  function layer(item, b, t) {
    if (item.category === "sweater") {
      return sleeves(b, t, "wrist", 7) + `<path d="${torso(b, 6, 258, "v")}" fill="${t.fill}" stroke="${t.edge}"/>
        <path d="M${C - b.h - 7} 249h${2 * b.h + 14}v9h-${2 * b.h + 14}z" fill="${t.shade}" stroke="${t.edge}"/>`;
    }
    const smart = item.formality === "formal" || item.formality === "smart";
    const e = 7, a = b.a + e, w = b.w + e, h = b.h + e;
    const panel = `<path d="M${C + b.neck + 3} 83L${C + b.s} 95Q${C + b.s + 4} 104 ${C + a + 1} 138Q${C + w} 176 ${C + w} 204Q${C + h + 2} 226 ${C + h + 3} 270H${C + (smart ? 12 : 9)}Q${C + 5} 230 ${C + (smart ? 4 : 8)} 178z" fill="${t.fill}" stroke="${t.edge}"/>`;
    const lapel = smart
      ? `<path d="M${C + b.neck + 3} 83L${C + 4} 178L${C + b.neck + 17} 128l-7-5 10-7-9-29z" fill="${t.shade}" stroke="${t.edge}"/><path d="M${C + 17} 228h19" fill="none" stroke="${t.edge}"/>`
      : `<path d="M${C + b.neck + 2} 78l9 9-10 24-8-12z" fill="${t.shade}" stroke="${t.edge}"/><path d="M${C + 20} 222l14 18" fill="none" stroke="${t.edge}"/>`;
    return sleeves(b, t, "wrist", 8) + both(panel + lapel);
  }

  // No drawn face: the clothes are the point, and anyone can picture themselves here.
  function head(kind, skin, line, b) {
    const hair = "#2b2220", glow = "#4a3a34";
    const scale = `transform="translate(${C} 88) scale(.84) translate(${-C} -88)"`;
    const back = kind === "woman" ? `<g ${scale} filter="url(#fig-soft)"><path d="M${C - 25} 42Q${C - 27} 8 ${C + 1} 8Q${C + 29} 9 ${C + 26} 44Q${C + 25} 66 ${C + 31} 84Q${C + 38} 104 ${C + 25} 116Q${C + 12} 122 ${C} 112Q${C - 12} 122 ${C - 26} 115Q${C - 37} 103 ${C - 30} 84Q${C - 24} 66 ${C - 25} 42z" fill="${hair}"/></g>` : "";
    const neck = `<g filter="url(#fig-soft)"><path d="M${C - b.neck} 62V80Q${C - b.neck - 1} 85 ${C - b.neck - 8} 87Q${C} 108 ${C + b.neck + 8} 87Q${C + b.neck + 1} 85 ${C + b.neck} 80V62z" fill="${skin}"/></g><path d="M${C - b.neck} 70Q${C} 88 ${C + b.neck} 70v7Q${C} 93 ${C - b.neck} 77z" fill="${line}" opacity=".35"/>`;
    const ear = kind === "man" ? both(`<path d="M${C + 18} 42q7-3 6 5-1 7-7 7z" fill="${skin}"/>`) : "";
    const face = `<path d="M${C - 19} 36Q${C - 20} 60 ${C - 11} 71Q${C} 82 ${C + 11} 71Q${C + 20} 60 ${C + 19} 36Q${C + 17} 17 ${C} 17Q${C - 17} 17 ${C - 19} 36z" fill="${skin}"/>`;
    const front = kind === "woman"
      ? `<path d="M${C - 21} 56Q${C - 27} 11 ${C + 1} 10Q${C + 28} 11 ${C + 22} 58Q${C + 20} 34 ${C - 6} 21Q${C - 17} 34 ${C - 21} 56z" fill="${hair}"/><path d="M${C + 2} 14Q${C + 18} 18 ${C + 21} 38" fill="none" stroke="${glow}" stroke-width="2"/>`
      : `<path d="M${C - 20} 43Q${C - 26} 21 ${C - 14} 11Q${C + 2} 1 ${C + 17} 9Q${C + 27} 17 ${C + 20} 43Q${C + 19} 30 ${C + 14} 25Q${C + 2} 28 ${C - 9} 22Q${C - 17} 29 ${C - 20} 43z" fill="${hair}"/><path d="M${C - 9} 14Q${C + 4} 7 ${C + 16} 14" fill="none" stroke="${glow}" stroke-width="2"/>`;
    return { back: back, neck: neck, front: `<g ${scale}><g filter="url(#fig-soft)">${ear}${face}</g>${front}</g>` };
  }

  function svg(look, kind, tone) {
    const b = BODY[kind] || BODY.man, skin = SKIN[tone] || SKIN.tan;
    const line = root.Garments.mix(skin, "#2a1a14", 0.42);
    const full = look.top && window.Stylist.isFull(look.top);
    const tops = look.top;
    const tucked = !!(tops && look.bottom && ["shirt", "tshirt"].includes(tops.category) && (look.bottom.category === "skirt" || (tops.category === "shirt" && ["formal", "smart"].includes(tops.formality))));
    const h = head(kind, skin, line, b);
    const defs = [];
    // The fabric patch from the photo becomes the fill. Shoes stay a plain color.
    const tones = function (item, key) {
      const t = T(item);
      if (item.swatch && key !== "shoes") {
        const id = "fabric-" + key;
        const box = key === "bottom" ? [78, 200, 84, 136] : [64, 82, 112, 180];
        defs.push(`<pattern id="${id}" patternUnits="userSpaceOnUse" x="${box[0]}" y="${box[1]}" width="${box[2]}" height="${box[3]}"><image href="${item.swatch}" width="${box[2]}" height="${box[3]}" preserveAspectRatio="xMidYMid slice"/></pattern>`);
        return Object.assign({}, t, { fill: `url(#${id})` });
      }
      return t;
    };

    let s = `<ellipse cx="${C}" cy="491" rx="62" ry="6" fill="#0b1424" opacity=".16"/>` + h.back;
    const skinArm = both(limb(armPath(b, "hand"), b.arm - 1, skin, line) + `<path d="M${C + b.s + 9 - b.arm / 2} 247Q${C + b.s + 3 - b.arm / 4} 262 ${C + b.s + 6} 270Q${C + b.s + 11} 275 ${C + b.s + 14} 268Q${C + b.s + 12 + b.arm / 2} 258 ${C + b.s + 9 + b.arm / 2} 247z" fill="${skin}"/>`);
    const skinLeg = both(`<path d="M${C} 262L${C + b.h - 5} 256Q${C + b.h - 4} 330 ${C + 28} 470H${C + 14}Q${C + 5} 350 ${C} 262z" fill="${skin}" stroke="${line}"/>`);
    s += shaded(skinLeg, true);
    // A plain base layer, so a missing item still gives a dressed figure.
    if (!tops || (!look.bottom && !full)) {
      s += `<path d="${torso(b, 0, 262, "crew")}" fill="#dfe4e6" stroke="#8d989f"/>` + both(`<path d="M${C} 204L${C + b.w} 204Q${C + b.h + 2} 230 ${C + b.h + 2} 300H${C + 4}L${C} 270z" fill="#dfe4e6" stroke="#8d989f"/>`);
    }
    s += shaded(skinArm, true) + h.neck;
    if (look.shoes) s += shaded(shoes(look.shoes, tones(look.shoes, "shoes")), true);
    else s += both(`<path d="M${C + 14} 466h14q1 14 6 20 2 5-4 5h-12q-6-1-5-8z" fill="${skin}" stroke="${line}"/>`);
    const bottom = look.bottom
      ? (look.bottom.category === "skirt" ? skirt(b, tones(look.bottom, "bottom")) : legs(b, tones(look.bottom, "bottom"), look.bottom.category === "jeans" ? "jeans" : "pants"))
      : full && tops.category === "traditional" ? legs(b, { fill: "#efe5cf", shade: "#e0d4ba", edge: "#a3987c" }, "slim") : "";
    const upper = tops ? top(tops, b, tones(tops, "top"), tucked, !!look.layer) : "";
    s += tucked ? shaded(upper) + shaded(bottom) : shaded(bottom) + shaded(upper);
    const acc = look.accessory;
    if (tucked && acc && /belt/i.test(acc.name)) {
      const t = T(acc);
      s += `<path d="M${C - b.w - 2} 204h${2 * b.w + 4}v9h-${2 * b.w + 4}z" fill="${t.solid}" stroke="${t.edge}"/><rect x="${C - 6}" y="203" width="12" height="11" rx="1.500" fill="none" stroke="#c5a251" stroke-width="2.400"/>`;
    }
    if (look.layer) s += shaded(layer(look.layer, b, tones(look.layer, "layer")));
    if (acc && /watch/i.test(acc.name)) {
      const t = T(acc), x = C + b.s + 9, r = b.arm / 2;
      s += `<path d="M${x - r} 241h${2 * r}v7h-${2 * r}z" fill="${t.solid}" stroke="${t.edge}"/><circle cx="${x}" cy="244.500" r="5" fill="#f7f7f5" stroke="${t.edge}"/>`;
    }
    s += h.front;
    // Collars sit over the neck.
    const collar = tops && tops.category === "shirt" ? T(tops) : null;
    if (collar) s += both(`<path d="M${C} 99l${b.neck + 3}-22 5 7-7 21z" fill="${collar.shade}" stroke="${collar.edge}"/>`);
    const label = "A " + kind + " wearing " + ["top", "bottom", "layer", "shoes", "accessory"].filter(function (k) { return look[k]; }).map(function (k) { return look[k].name; }).join(", ");
    return `<svg class="figure" viewBox="40 10 160 490" role="img" aria-label="${root.escapeHtml(label)}" stroke-width="0.900" stroke-linejoin="round" stroke-linecap="round"><defs>${FILTERS}${defs.join("")}</defs>${s}</svg>`;
  }

  root.Figure = { svg: svg, SKIN: SKIN };
})(window);
