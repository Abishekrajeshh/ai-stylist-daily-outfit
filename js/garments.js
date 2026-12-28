/* Simple drawn clothes, tinted with the item's color. Used when there is no photo. */
(function (root) {
  "use strict";

  function mix(hex, target, amount) {
    const n = parseInt(hex.slice(1), 16), t = parseInt(target.slice(1), 16);
    const ch = [16, 8, 0].map(function (s) {
      const a = (n >> s) & 255, b = (t >> s) & 255;
      return Math.round(a + (b - a) * amount).toString(16).padStart(2, "0");
    });
    return "#" + ch.join("");
  }

  // f = fabric, d = darker shade, e = edge line
  const DRAW = {
    shirt: function (f, d, e) {
      return `<path fill="${f}" stroke="${e}" d="M44 14 24 23 8 106l15 4 8-46v66h58V64l8 46 15-4-16-83-20-9-16 9z"/>
        <path fill="${d}" stroke="${e}" d="M8 106l15 4-2 9-15-4zM112 106l-15 4 2 9 15-4z"/>
        <path fill="${d}" stroke="${e}" d="m44 14 16 13-9 12-11-20zM76 14 60 27l9 12 11-20z"/>
        <path fill="none" stroke="${e}" d="M60 27v103M70 58h13v13q-6 5-13 0z"/>
        <g fill="${e}"><circle cx="64" cy="48" r="1.4"/><circle cx="64" cy="66" r="1.4"/><circle cx="64" cy="84" r="1.4"/><circle cx="64" cy="102" r="1.4"/><circle cx="64" cy="118" r="1.4"/></g>`;
    },
    tshirt: function (f, d, e) {
      return `<path fill="${f}" stroke="${e}" d="M43 16 24 23 6 49l17 13 9-10v76h56V52l9 10 17-13-18-26-19-7q-17 14-34 0z"/>
        <path fill="none" stroke="${e}" d="M39 18q21 20 42 0M32 52V40M88 52V40"/>`;
    },
    sweater: function (f, d, e) {
      return `<path fill="${f}" stroke="${e}" d="M43 18 23 27 7 108l15 5 10-46v55h56V67l10 46 15-5-16-81-20-9q-17 10-34 0z"/>
        <path fill="${d}" stroke="${e}" d="M43 18q17 10 34 0l3 5q-20 14-40 0zM32 122h56v9H32zM7 108l15 5-2 9-15-5zM113 108l-15 5 2 9 15-5z"/>
        <path fill="none" stroke="${e}" stroke-opacity=".45" d="M42 123v7M52 123v7M62 123v7M72 123v7M82 123v7"/>`;
    },
    jacket: function (f, d, e) {
      return `<path fill="${f}" stroke="${e}" d="M43 13 22 23 7 112l16 4 9-50v66h56V66l9 50 16-4-15-89-21-10-17 6z"/>
        <path fill="${d}" stroke="${e}" d="M43 13 60 72 42 48l5-7-11-6zM77 13 60 72l18-24-5-7 11-6z"/>
        <path fill="none" stroke="${e}" d="M60 72v60M38 94h15M67 94h15M70 58h10"/>
        <g fill="${e}"><circle cx="65" cy="80" r="2"/><circle cx="65" cy="97" r="2"/></g>`;
    },
    pants: function (f, d, e) {
      return `<path fill="${f}" stroke="${e}" d="M34 10h52l9 122H67L60 48l-7 84H25z"/>
        <path fill="${d}" stroke="${e}" d="M34 10h52l1 9H33z"/>
        <path fill="none" stroke="${e}" d="M60 19v29M35 24q3 12-3 16M85 24q-3 12 3 16"/>
        <path fill="none" stroke="${e}" stroke-opacity=".4" d="m44 42-5 88M76 42l5 88"/>`;
    },
    jeans: function (f, d, e) {
      return `<path fill="${f}" stroke="${e}" d="M34 10h52l9 122H67L60 50l-7 82H25z"/>
        <path fill="${d}" stroke="${e}" d="M34 10h52l1 9H33zM26 124h28l-1 8H25zM66 124h28l1 8H67z"/>
        <path fill="none" stroke="#d9a648" stroke-dasharray="3 2.4" d="M60 21q6 14 0 27M35 22q6 15 19 0M85 22q-6 15-19 0M31 48l-4 74M89 48l4 74"/>
        <circle cx="60" cy="14.500" r="1.800" fill="#d9a648"/>`;
    },
    sneaker: function (f, d, e) {
      const shoe = `<path fill="${f}" stroke="${e}" d="M8 34q8 4 17-9l22 14q8 7 24 8 8 2 8 10H6q-3-12 2-23z"/>
        <path fill="${d}" stroke="${e}" d="M62 46q17 1 17 11H56q0-8 6-11z"/>
        <path fill="#f4f4f2" stroke="${e}" d="M5 57h75q1 8-5 8H9q-5 0-4-8z"/>
        <path fill="none" stroke="${e}" d="m32 38 7-8M39 42l7-8M46 46l6-7"/>`;
      return `<g transform="translate(26 14) scale(.98)">${shoe}</g><g transform="translate(8 64) scale(1.080)">${shoe}</g>`;
    },
    leather: function (f, d, e) {
      const shoe = `<path fill="${f}" stroke="${e}" d="M7 33q9 5 19-7l19 15q10 6 25 8 11 2 11 9H7q-3-12 0-25z"/>
        <path fill="none" stroke="${e}" d="M60 47q-4 5-3 11M29 34l20 15q-9 5-22 4"/>
        <path fill="${d}" stroke="${e}" d="M6 58h75v5H30l-2-2v6H7z"/>
        <path fill="none" stroke="${e}" d="m33 39 6-6M39 43l6-6"/>`;
      return `<g transform="translate(26 14) scale(.98)">${shoe}</g><g transform="translate(8 64) scale(1.080)">${shoe}</g>`;
    },
    watch: function (f, d, e) {
      return `<path fill="${f}" stroke="${e}" d="M46 6h28l3 38H43zM43 96h34l-3 38H46z"/>
        <path fill="none" stroke="${e}" stroke-opacity=".5" d="M60 108v2M60 115v2M60 122v2"/>
        <rect x="87" y="65" width="7" height="10" rx="2" fill="#b9bec4" stroke="${e}"/>
        <circle cx="60" cy="70" r="29" fill="#c9cdd2" stroke="${e}"/><circle cx="60" cy="70" r="23" fill="#f7f7f5" stroke="${e}"/>
        <path fill="none" stroke="#23262b" stroke-width="2.4" stroke-linecap="round" d="M60 55v15l10 6"/>
        <path stroke="#23262b" d="M60 50v3M60 87v3M40 70h3M77 70h3"/>`;
    },
    belt: function (f, d, e) {
      return `<circle cx="60" cy="72" r="46" fill="none" stroke="${e}" stroke-width="20"/><circle cx="60" cy="72" r="46" fill="none" stroke="${f}" stroke-width="17"/>
        <circle cx="60" cy="72" r="27" fill="none" stroke="${d}" stroke-width="10"/>
        <rect x="46" y="14" width="28" height="24" rx="3" fill="none" stroke="#c5a251" stroke-width="5"/>`;
    },
    other: function (f, d, e) {
      return `<path fill="${f}" stroke="${e}" d="M60 26 92 48v72q0 6-6 6H34q-6 0-6-6V48z"/>
        <circle cx="60" cy="50" r="5" fill="${d}" stroke="${e}"/><path fill="none" stroke="${e}" d="M60 45q-12-20 4-32M42 78h36M42 92h36M42 106h22"/>`;
    },
    skirt: function (f, d, e) {
      return `<path fill="${f}" stroke="${e}" d="M38 22h44l22 92q-44 14-88 0z"/><path fill="${d}" stroke="${e}" d="M38 22h44l2 9H36z"/>
        <path fill="none" stroke="${e}" stroke-opacity=".55" d="M50 32 40 120M70 32l10 88M60 32v90"/>`;
    },
    dress: function (f, d, e) {
      return `<path fill="${f}" stroke="${e}" d="M43 10 28 16 18 40l13 6 5-9 5 27-21 66q40 12 80 0L79 64l5-27 5 9 13-6-10-24-15-6q-17 14-34 0z"/>
        <path fill="${d}" stroke="${e}" d="M41 60h38l1 7H40z"/><path fill="none" stroke="${e}" stroke-opacity=".5" d="M52 68 42 132M68 68l10 64M60 68v66"/>`;
    },
    kurta: function (f, d, e) {
      return `<path fill="${f}" stroke="${e}" d="M46 10 27 18 9 74l14 6 11-26-6 82h64l-6-82 11 26 14-6-18-56-19-8q-14 8-28 0z"/>
        <path fill="${d}" stroke="${e}" d="M46 10q14 8 28 0l2 5q-16 10-32 0zM55 20h10v44H55zM9 74l14 6-2 5-14-6zM111 74l-14 6 2 5 14-6z"/>
        <path fill="none" stroke="${e}" d="M34 104v32M86 104v32"/>
        <g fill="#c5a251"><circle cx="60" cy="30" r="1.800"/><circle cx="60" cy="41" r="1.800"/><circle cx="60" cy="52" r="1.800"/></g>`;
    },
    set: function (f, d, e) {
      return `<g transform="translate(37 60) scale(.62)">${DRAW.pants("#efe5cf", "#dccfb2", "#a3987c")}</g><g transform="translate(-6 0) scale(.86)">${DRAW.kurta(f, d, e)}</g>`;
    }
  };

  function shapeFor(item) {
    switch (item.category) {
      case "shoes": return item.formality === "formal" || item.formality === "smart" ? "leather" : "sneaker";
      case "accessory": return /belt/i.test(item.name) ? "belt" : /watch/i.test(item.name) ? "watch" : "other";
      case "traditional": return item.covers === "full" ? "set" : "kurta";
      default: return item.category;
    }
  }

  // Fill, darker shade and outline for an item. A photo gives a truer color than the name.
  function tones(item) {
    const c = root.Data.COLORS[item.color] || root.Data.COLORS.grey;
    const base = /^#[0-9a-f]{6}$/i.test(item.hex || "") ? item.hex : c.hex;
    const deep = c.light < 0.3;
    return { fill: base, solid: base, shade: mix(base, deep ? "#ffffff" : "#1a2433", 0.1), edge: mix(base, deep ? "#ffffff" : "#1a2433", deep ? 0.26 : 0.32) };
  }

  function svg(item) {
    const t = tones(item);
    return `<svg class="garment" viewBox="0 0 120 142" aria-hidden="true" focusable="false" stroke-width="1.200" stroke-linejoin="round">${(DRAW[shapeFor(item)] || DRAW.other)(t.solid, t.shade, t.edge)}</svg>`;
  }

  root.Garments = { svg: svg, tones: tones, mix: mix };
  root.escapeHtml = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
})(window);
