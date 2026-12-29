/* Screens, forms and buttons. The outfit logic lives in stylist.js. */
(function () {
  "use strict";
  const D = window.Data, S = window.Stylist, G = window.Garments, Store = window.Store, P = window.Photo;
  const $ = function (sel, el) { return (el || document).querySelector(sel); };
  const $$ = function (sel, el) { return Array.from((el || document).querySelectorAll(sel)); };
  const esc = window.escapeHtml;
  const own = function (obj, key) { return Object.prototype.hasOwnProperty.call(obj, key); };
  const newId = function (p) { return p + "-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); };

  let state = Store.load();
  let current = null;        // The look on the Today screen.
  let seen = [];             // Looks already shown for the current plan.
  let filter = "All";
  let draft = null;          // Photo in the "add by hand" form: { canvas, photo }.
  let batch = [];            // Photos waiting to be checked in the upload form.
  let toastTimer = 0;

  function persist() {
    const ok = Store.save(state);
    if (!ok) toast("This browser would not save that. Storage may be full or turned off.");
    return ok;
  }

  /* ---------- Small helpers ---------- */

  const toF = function (c) { return Math.round(c * 9 / 5 + 32); };
  const toC = function (f) { return (f - 32) * 5 / 9; };
  const showTemp = function (c) { return (state.unit === "F" ? toF(c) : Math.round(c)) + "°" + state.unit; };
  const options = function (map, chosen) {
    return Object.keys(map).map(function (k) {
      const label = typeof map[k] === "string" ? map[k] : map[k].label;
      return `<option value="${k}"${k === chosen ? " selected" : ""}>${esc(label)}</option>`;
    }).join("");
  };
  const segments = function (name, map, chosen) {
    return Object.keys(map).map(function (k) {
      return `<label><input type="radio" name="${name}" value="${k}"${k === chosen ? " checked" : ""}><span>${map[k]}</span></label>`;
    }).join("");
  };
  const swatches = function (name, type, chosen) {
    return Object.keys(D.COLORS).map(function (k) {
      const c = D.COLORS[k];
      return `<label><input type="${type}" name="${name}" value="${k}"${chosen.includes(k) ? " checked" : ""}><i style="background:${c.hex}"></i><span>${c.label}</span></label>`;
    }).join("");
  };
  const picture = function (item) {
    return item.photo ? `<img src="${esc(item.photo)}" alt="">` : G.svg(item);
  };
  const byId = function (id) { return state.wardrobe.find(function (i) { return i.id === id; }); };
  const todayName = function () { return D.DAYS[(new Date().getDay() + 6) % 7]; };
  const savedCores = function () { return state.saved.map(function (s) { return s.core; }); };

  function toast(text, action, fn) {
    const el = $("#toast");
    clearTimeout(toastTimer);
    el.innerHTML = `<span>${esc(text)}</span>`;
    if (action) {
      const b = document.createElement("button");
      b.type = "button"; b.className = "text-btn"; b.textContent = action;
      b.onclick = function () { el.hidden = true; fn(); };
      el.append(b);
    }
    el.hidden = false;
    toastTimer = setTimeout(function () { el.hidden = true; }, action ? 7000 : 4000);
  }

  /* ---------- Navigation and theme ---------- */

  const VIEWS = ["today", "wardrobe", "week", "saved", "profile"];
  function route(moveFocus) {
    const name = location.hash.slice(1);
    if (name === "main") return;
    show(VIEWS.includes(name) ? name : "today", moveFocus);
  }
  function show(name, moveFocus) {
    VIEWS.forEach(function (v) { $("#view-" + v).hidden = v !== name; });
    $$("[data-tab]").forEach(function (a) {
      if (a.dataset.tab === name) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    render(name);
    if (moveFocus) { window.scrollTo(0, 0); $("#main").focus({ preventScroll: true }); }
  }

  function applyTheme() {
    const prefersDark = window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches;
    const theme = state.theme || (prefersDark ? "dark" : "light");
    document.documentElement.dataset.theme = theme;
    $("#theme").setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
    $('meta[name="theme-color"]').content = theme === "dark" ? "#12161d" : "#f3f5f4";
  }

  function render(name) {
    if (name === "today") renderToday();
    if (name === "wardrobe") renderWardrobe();
    if (name === "week") renderWeek();
    if (name === "saved") renderSaved();
    if (name === "profile") renderProfile();
  }

  /* ---------- Today ---------- */

  function setupToday() {
    const f = $("#today-form"), t = state.today;
    f.day.innerHTML = D.DAYS.map(function (d) { return `<option${d === todayName() ? " selected" : ""}>${d}</option>`; }).join("");
    $("#occasion-chips").innerHTML = segments("occasion", D.OCCASIONS, t.occasion);
    $("#mood-seg").innerHTML = segments("mood", D.MOODS, t.mood);
    f.temp.value = t.temp;
    f.rain.value = t.rain ? "yes" : "no";
    renderTemp();
  }
  function renderTemp() {
    const c = Number($("#temp").value);
    $("#temp").style.setProperty("--at", ((c + 10) / 52) * 100 + "%");
    $("#temp-out").textContent = showTemp(c);
    $("#temp").setAttribute("aria-valuetext", showTemp(c));
    $('[data-act="unit"]').textContent = state.unit === "F" ? "Use °C" : "Use °F";
  }
  function renderToday() {
    const name = state.profile.name.trim();
    $("#greeting").textContent = (name ? "Hi " + name + ". " : "") + "What’s the plan today?";
    const stale = current && S.SLOTS.some(function (k) { return current.look[k] && !byId(current.look[k].id); });
    if (!current || stale) { seen = []; pick(false); } else renderLook(false);
  }
  function readToday() {
    const f = $("#today-form");
    return { day: f.day.value, temp: Number(f.temp.value), rain: f.rain.value === "yes", occasion: f.elements.occasion.value, mood: f.mood.value };
  }

  // another = true keeps the plan and moves to the next look.
  function pick(another, animate) {
    let plan;
    if (another && current) plan = current.plan;
    else {
      plan = readToday(); seen = [];
      state.today = { temp: plan.temp, rain: plan.rain, occasion: plan.occasion, mood: plan.mood };
      Store.save(state);
    }
    if (!state.wardrobe.length) { current = null; renderLook(false); return; }
    const used = {};
    if (another && current) S.SLOTS.forEach(function (k) { if (current.look[k]) used[current.look[k].id] = 1; });
    const ctx = Object.assign({ profile: state.profile }, plan);
    const r = S.generate(S.ownFirst(state.wardrobe), ctx, { seen: seen, saved: savedCores(), used: used });
    if (r.restarted) {
      seen = [];
      if (another) toast(r.onlyOne ? "This is the only outfit your wardrobe can make here. Add more clothes for options." : "You have seen the best matches. Starting again from the top.");
    }
    seen.push(r.core);
    current = Object.assign(r, { plan: plan, tip: S.fitTip(state.profile.fit, r.look, ctx) });
    renderLook(animate);
  }

  const uploadButton = function (cls) { return `<label class="${cls} file-btn">Upload photos<input type="file" data-upload accept="image/*" multiple></label>`; };
  const planText = function (p) {
    return `${p.day}, ${D.OCCASIONS[p.occasion].toLowerCase()}, ${showTemp(p.temp)}${p.rain ? " with rain" : ""}`;
  };

  const caption = function (item) { return esc(item.name) + (item.sample ? ' <span class="sample">Sample</span>' : ""); };
  const figureTabs = function () { return `<div class="figure-tabs"><div class="seg" role="radiogroup" aria-label="Show the outfit on">${segments("figure", D.FIGURES, state.profile.figure)}</div></div>`; };

  // The outfit on a person, with the real items beside it.
  function wearHtml(look) {
    const order = ["layer", "top", "bottom", "shoes", "accessory"];
    return `<div class="wear"><div class="wear-figure">${window.Figure.svg(look, state.profile.figure, state.profile.skin)}</div><ul class="wear-items">` +
      order.filter(function (k) { return look[k]; }).map(function (k) { return `<li><div class="tile">${picture(look[k])}</div><span>${caption(look[k])}</span></li>`; }).join("") + "</ul></div>";
  }

  function layHtml(look) {
    const full = look.top && S.isFull(look.top);
    const cls = ["lay", look.layer ? "layered" : "", full ? "set" : ""].filter(Boolean).join(" ");
    const order = ["layer", "top", "bottom", "shoes", "accessory"];
    const blank = { top: "Add a top", bottom: "Add pants or jeans", shoes: "Add shoes", accessory: "Add a watch" };
    return `<div class="${cls}">` + order.map(function (k) {
      if (look[k]) return `<figure class="piece" data-slot="${k}">${picture(look[k])}<figcaption>${caption(look[k])}</figcaption></figure>`;
      if (k === "layer" || (k === "bottom" && full)) return "";
      return `<figure class="piece empty" data-slot="${k}"><div></div><figcaption>${blank[k]}</figcaption></figure>`;
    }).join("") + "</div>";
  }

  function renderLook(animate) {
    const el = $("#look");
    if (!current) {
      el.innerHTML = `<div class="look-text"><h2>Your wardrobe is empty</h2><p>Add a few clothes, or bring back the samples to try the app.</p>
        <div class="actions">${uploadButton("btn btn-main")}<button class="btn" type="button" data-act="add-samples">Use samples</button></div></div>`;
      return;
    }
    const isSaved = savedCores().includes(current.core);
    const l = current.look, whole = l.top && l.shoes && (l.bottom || S.isFull(l.top));
    const usesSample = S.SLOTS.some(function (k) { return current.look[k] && current.look[k].sample; });
    el.innerHTML = figureTabs() + (state.profile.figure === "flat" ? layHtml(current.look) : wearHtml(current.look)) + `<div class="look-text">
      <div><h2>${whole ? "Why this one" : "The best match so far"}</h2><p class="look-for">Picked for ${esc(planText(current.plan))}</p></div>
      <p class="why">${esc(current.reasons.concat(current.tip || []).join(" "))}</p>
      ${current.missing.length ? `<div class="missing">${current.missing.map(function (m) { return `<p>${esc(m)}</p>`; }).join("")}</div>` : ""}
      <div class="actions"><button class="btn" type="button" data-act="another">Try another outfit</button>
      <button class="btn btn-main" type="button" data-act="save-look"${isSaved ? " disabled" : ""}>${isSaved ? "Outfit saved" : "Save this outfit"}</button></div>
      ${usesSample ? `<div class="own"><h3>Make it yours</h3><p>Add photos of your own clothes. Yours get picked first, and samples only fill the gaps.</p>${uploadButton("btn")}</div>` : ""}</div>`;
    el.classList.remove("fresh");
    if (animate) { void el.offsetWidth; el.classList.add("fresh"); }
  }

  function saveLook(look, core, plan) {
    if (savedCores().includes(core)) { toast("You already saved this outfit."); return; }
    const items = {};
    // Photos stay with the wardrobe item, so storage is not used twice.
    S.SLOTS.forEach(function (k) { if (look[k]) items[k] = Object.assign({}, look[k], { photo: "", swatch: "" }); });
    state.saved.unshift({ id: newId("look"), core: core, items: items, plan: plan });
    if (!persist()) { state.saved.shift(); return; }
    toast("Outfit saved.", "View saved", function () { location.hash = "saved"; });
  }

  /* ---------- Wardrobe ---------- */

  const HOOK = '<svg class="hook" viewBox="0 0 44 30" aria-hidden="true"><path d="M22 0v7c5 0 5 7 0 8v4M22 19 4 29M22 19l18 10"/></svg>';

  function renderWardrobe() {
    const all = state.wardrobe;
    const samples = all.filter(function (i) { return i.sample; }).length;
    $("#wardrobe-count").textContent = all.length === 1 ? "1 item" : all.length + " items";
    $("#sample-note").innerHTML = samples
      ? `<div class="sample-bar"><span>${all.length > samples ? "Your own clothes are used first. Samples only fill the gaps." : "These are samples, so you can try the app right away."}</span><button class="text-btn" type="button" data-act="remove-samples">Remove samples</button></div>`
      : `<div class="sample-bar"><span>Only your own clothes are used.</span><button class="text-btn" type="button" data-act="add-samples">Bring back samples</button></div>`;
    $("#filters").innerHTML = ["All"].concat(D.GROUPS).map(function (g) {
      return `<button class="chip" type="button" data-filter="${g}" aria-pressed="${g === filter}">${g}</button>`;
    }).join("");
    const groups = filter === "All" ? D.GROUPS : [filter];
    const html = groups.map(function (g) {
      const items = all.filter(function (i) { return D.CATEGORIES[i.category].group === g; });
      if (!items.length) return "";
      return `<section class="rail"><h2>${g}</h2><div class="rail-items">${items.map(card).join("")}</div></section>`;
    }).join("");
    $("#wardrobe").innerHTML = html || `<div class="empty-state"><h2>${filter === "All" ? "Nothing on the rail yet" : "No " + filter.toLowerCase() + " yet"}</h2><p>Upload a photo of something you wear often.</p>${uploadButton("btn btn-main")}</div>`;
  }
  function card(i) {
    const hangs = !i.photo && !["shoes", "accessory"].includes(i.category);
    return `<article class="card"><div class="card-pic">${hangs ? HOOK : ""}${picture(i)}</div>
      <div class="card-text"><h3>${esc(i.name)}</h3>
      <p><span class="dot" style="background:${D.COLORS[i.color].hex}"></span>${D.COLORS[i.color].label} ${D.CATEGORIES[i.category].label.toLowerCase()}</p>
      <p>${D.FORMALITY[i.formality]}, ${D.SEASONS[i.season].toLowerCase()}</p></div>
      <div class="card-foot">${i.sample ? '<span class="sample">Sample</span>' : ""}<button class="text-btn" type="button" data-act="delete-item" data-id="${esc(i.id)}" aria-label="Delete ${esc(i.name)}">Delete</button></div></article>`;
  }

  function wardrobeChanged() {
    current = null; seen = [];
    persist();
    renderWardrobe();
  }

  /* Move the wardrobe to another device as a file */

  function exportWardrobe() {
    const n = state.wardrobe.filter(function (i) { return !i.sample; }).length;
    if (!n) { toast("Add some of your own clothes first. The samples are already on every device."); return; }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([Transfer.toFile(state.wardrobe)], { type: "application/json" }));
    a.download = "my-wardrobe.json";
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 10000);
    toast((n === 1 ? "1 item" : n + " items") + " in your file. Open it in this app on your other device.");
  }
  function importWardrobe(file) {
    if (file.size > 30e6) { toast("That file is too big to be a wardrobe file."); return; }
    file.text().then(function (text) {
      const r = Transfer.fromFile(text, state.wardrobe), n = r.items.length;
      const before = state.wardrobe;
      const extra = (r.already ? " " + r.already + " already here." : "") + (r.skipped ? " " + r.skipped + " could not be read." : "");
      if (!n) { toast("Nothing new to add." + extra); return; }
      state.wardrobe = r.items.concat(before);
      if (!Store.save(state)) { state.wardrobe = before; toast("There is not enough room in this browser for that wardrobe. Nothing was changed."); return; }
      filter = "All";
      wardrobeChanged();
      toast((n === 1 ? "1 item" : n + " items") + " added." + extra);
    }).catch(function (e) { toast(e.message || "That file could not be read."); });
  }

  function deleteItem(id) {
    const at = state.wardrobe.findIndex(function (i) { return i.id === id; });
    if (at < 0) return;
    const item = state.wardrobe.splice(at, 1)[0];
    wardrobeChanged();
    $("#main").focus({ preventScroll: true });
    toast(item.name + " deleted.", "Undo", function () { state.wardrobe.splice(at, 0, item); wardrobeChanged(); });
  }

  /* Add dialog */

  function openAdd() {
    const f = $("#add-form");
    f.reset();
    draft = null;
    f.category.innerHTML = options(D.CATEGORIES, D.GROUPS.includes(filter)
      ? Object.keys(D.CATEGORIES).find(function (k) { return D.CATEGORIES[k].group === filter; }) : "shirt");
    f.formality.innerHTML = options(D.FORMALITY, "casual");
    f.season.innerHTML = options(D.SEASONS, "all");
    $("#add-colors").innerHTML = swatches("color", "radio", ["navy"]);
    $("#add-error").textContent = "";
    renderPreview();
    $("#add-dialog").showModal();
    f.name.focus();
  }
  function renderPreview() {
    const f = $("#add-form");
    $("#covers-field").hidden = f.category.value !== "traditional";
    $("#photo-clear").hidden = !draft;
    $("#photo-preview").innerHTML = picture({
      photo: draft ? draft.photo : "", name: f.elements.name.value, category: f.category.value, color: f.color.value,
      formality: f.formality.value, covers: f.covers.value
    });
  }

  // Keep the photo, plus its true color and a patch of fabric for the figure.
  function addPhoto(item, canvas) {
    const r = P.read(canvas, item.category);
    item.photo = P.toPhoto(canvas);
    // If the person corrected the color, trust them over the photo.
    if (r.color === item.color) { item.hex = r.hex; item.swatch = r.swatch; }
  }

  /* Upload several photos at once */

  function startUpload(files) {
    const list = Array.from(files);
    if (!list.length) return;
    toast(list.length === 1 ? "Reading your photo." : "Reading " + list.length + " photos.");
    Promise.all(list.map(function (file) {
      return P.load(file).then(function (canvas) {
        const category = P.typeFromName(file.name);
        return { canvas: canvas, photo: P.toPhoto(canvas), category: category, color: P.read(canvas, category).color, touched: false, formality: D.USUAL[category] || "casual", covers: "top" };
      }, function () { return null; });
    })).then(function (rows) {
      batch = rows.filter(Boolean);
      const bad = rows.length - batch.length;
      if (!batch.length) { toast("Those files could not be read as photos. Try JPG or PNG."); return; }
      $("#toast").hidden = true;
      $("#upload-error").textContent = bad ? (bad === 1 ? "1 file" : bad + " files") + " could not be read as a photo and was left out." : "";
      renderBatch();
      $("#upload-dialog").showModal();
    });
  }
  function renderBatch() {
    $("#upload-rows").innerHTML = batch.map(function (b, i) {
      return `<li class="up-row" data-row="${i}"><img src="${b.photo}" alt="Photo ${i + 1}">
        <div class="up-fields"><label class="field">What is it? <select data-u="category"><option value="">Choose a type</option>${options(D.CATEGORIES, b.category)}</select></label>
        <div class="row-2"><label class="field">Color <select data-u="color">${options(D.COLORS, b.color)}</select></label>
        ${b.category === "traditional" ? `<label class="field">Covers <select data-u="covers">${options({ top: "Top only", full: "Full set" }, b.covers)}</select></label>`
          : `<label class="field">Formality <select data-u="formality">${options(D.FORMALITY, b.formality)}</select></label>`}</div>
        <button type="button" class="text-btn" data-act="drop-photo">Leave out</button></div></li>`;
    }).join("");
    $("#upload-save").textContent = batch.length === 1 ? "Add 1 item" : "Add " + batch.length + " items";
  }
  function changeRow(el) {
    const i = Number(el.closest("[data-row]").dataset.row), b = batch[i], k = el.dataset.u;
    b[k] = el.value;
    if (k === "color") b.touched = true;
    if (k === "category") {
      b.formality = D.USUAL[b.category] || "casual";
      if (!b.touched) b.color = P.read(b.canvas, b.category).color;
      $("#upload-error").textContent = "";
      renderBatch();
      $(`[data-row="${i}"] [data-u="category"]`).focus({ preventScroll: true });
    }
  }
  function saveBatch() {
    const blank = batch.findIndex(function (b) { return !b.category; });
    if (blank >= 0) {
      $("#upload-error").textContent = "Choose a type for each photo, so the app knows where it goes.";
      const el = $(`[data-row="${blank}"] select`);
      el.scrollIntoView({ block: "center" }); el.focus({ preventScroll: true });
      return;
    }
    const before = state.wardrobe;
    const items = batch.map(function (b) {
      const type = b.category === "accessory" ? "watch" : D.CATEGORIES[b.category].label.toLowerCase();
      const item = { id: newId("item"), name: D.COLORS[b.color].label + " " + type, category: b.category, color: b.color, season: "all", formality: b.formality, covers: b.category === "traditional" ? b.covers : "top", photo: "", sample: false };
      addPhoto(item, b.canvas);
      return item;
    });
    state.wardrobe = items.concat(before);
    if (!Store.save(state)) {
      state.wardrobe = before;
      $("#upload-error").textContent = "There is not enough room in this browser for all of these. Leave some out, or delete items with photos.";
      return;
    }
    $("#upload-dialog").close();
    batch = []; current = null; seen = []; filter = "All";
    toast((items.length === 1 ? "1 item" : items.length + " items") + " added. Your clothes are now used first.");
    if (!$("#view-today").hidden) { renderToday(); $("#look").scrollIntoView({ block: "start" }); } else renderWardrobe();
  }

  function submitAdd(e) {
    e.preventDefault();
    const f = e.target, nameEl = f.elements.name, name = nameEl.value.trim();
    if (!name) { $("#add-error").textContent = "Give it a name so you can spot it later."; nameEl.focus(); return; }
    const item = {
      id: newId("item"), name: name, category: f.category.value, color: f.color.value, season: f.season.value,
      formality: f.formality.value, covers: f.category.value === "traditional" ? f.covers.value : "top", photo: "", sample: false
    };
    if (draft) addPhoto(item, draft.canvas);
    state.wardrobe.unshift(item);
    if (!Store.save(state)) {
      state.wardrobe.shift();
      $("#add-error").textContent = draft
        ? "There is no room left for this photo. Remove the photo, or delete an item with one."
        : "This browser would not save the item. Storage may be full or turned off.";
      $("#add-error").scrollIntoView({ block: "center" });
      return;
    }
    $("#add-dialog").close();
    current = null; seen = [];
    filter = "All";
    if (location.hash === "#wardrobe") renderWardrobe(); else location.hash = "wardrobe";
    toast(name + " added to your wardrobe.");
  }

  /* ---------- Week ---------- */

  const dayPlan = function (d) { return { day: d.day, occasion: d.occasion, temp: d.temp, rain: d.rain }; };
  const compact = function (r) {
    const ids = {};
    S.SLOTS.forEach(function (k) { if (r.look[k]) ids[k] = r.look[k].id; });
    return { ids: ids, core: r.core, why: r.reasons[0] || "", missing: r.missing };
  };
  function planWeek() {
    if (!state.wardrobe.length) { toast("Add some clothes first."); return; }
    state.week.looks = S.planWeek(S.ownFirst(state.wardrobe), state.week.days.map(dayPlan), state.profile, savedCores()).map(compact);
    persist();
    renderWeek();
  }
  // Replace one day and keep it different from the other six.
  function replanDay(n) {
    const looks = state.week.looks;
    if (!looks || !state.wardrobe.length) return;
    const used = {}, cores = [];
    looks.forEach(function (l, i) {
      if (!l) return;
      cores.push(l.core);
      Object.keys(l.ids).forEach(function (k) { used[l.ids[k]] = (used[l.ids[k]] || 0) + (i === n ? 2 : 1); });
    });
    const ctx = Object.assign({ profile: state.profile, mood: "" }, dayPlan(state.week.days[n]));
    looks[n] = compact(S.generate(S.ownFirst(state.wardrobe), ctx, { seen: cores, saved: savedCores(), used: used }));
    persist();
  }
  const lookFromIds = function (ids) {
    const look = {};
    S.SLOTS.forEach(function (k) { look[k] = ids[k] ? byId(ids[k]) || null : null; });
    return look;
  };
  const strip = function (look) {
    return `<div class="strip">${["layer", "top", "bottom", "shoes", "accessory"].map(function (k) { return look[k] ? picture(look[k]) : ""; }).join("")}</div>`;
  };
  const names = function (look) {
    return ["top", "bottom", "layer", "shoes", "accessory"].filter(function (k) { return look[k]; }).map(function (k) { return look[k].name; }).join(", ");
  };

  function renderWeek() {
    const w = state.week;
    // A deleted item may still be in the plan. Repick those days.
    if (w.looks) {
      if (!state.wardrobe.length) w.looks = null;
      else w.looks.forEach(function (l, i) {
        if (Object.keys(l.ids).some(function (k) { return !byId(l.ids[k]); })) replanDay(i);
      });
    }
    $('[data-act="plan-week"]').textContent = w.looks ? "Plan a new week" : "Plan my week";
    $("#week").innerHTML = w.days.map(dayCard).join("");
  }
  function dayCard(d, n) {
    const l = state.week.looks && state.week.looks[n];
    const look = l && lookFromIds(l.ids);
    const t = state.unit === "F" ? toF(d.temp) : Math.round(d.temp);
    const isSaved = l && savedCores().includes(l.core);
    return `<article class="day" data-day="${n}"><div class="day-head"><h2>${d.day}</h2><div class="day-inputs">
        <label class="field">Occasion <select data-k="occasion">${options(D.OCCASIONS, d.occasion)}</select></label>
        <label class="field">Temp °${state.unit} <input type="number" inputmode="numeric" data-k="temp" value="${t}" min="${state.unit === "F" ? 14 : -10}" max="${state.unit === "F" ? 108 : 42}"></label>
        <label class="check"><input type="checkbox" data-k="rain"${d.rain ? " checked" : ""}> Rain</label></div></div>
      ${look ? strip(look) + `<div class="day-text"><p>${esc(names(look))}</p><p class="day-why">${esc(l.why)}</p>${l.missing.length ? `<p class="missing">${esc(l.missing[0])}</p>` : ""}</div>
        <div class="day-foot"><button class="text-btn" type="button" data-act="swap-day" aria-label="Swap ${d.day}’s outfit">Swap outfit</button><button class="text-btn" type="button" data-act="save-day" aria-label="Save ${d.day}’s outfit"${isSaved ? " disabled" : ""}>${isSaved ? "Saved" : "Save"}</button></div>`
      : `<div class="strip"><p>No outfit planned yet</p></div>`}</article>`;
  }
  function changeDay(input) {
    const n = Number(input.closest("[data-day]").dataset.day), d = state.week.days[n], k = input.dataset.k;
    if (k === "rain") d.rain = input.checked;
    if (k === "occasion") d.occasion = input.value;
    if (k === "temp") {
      const v = parseFloat(input.value);
      if (!isNaN(v)) d.temp = Math.min(42, Math.max(-10, state.unit === "F" ? toC(v) : v));
    }
    replanDay(n);
    persist();
    renderWeek();
    const again = $(`[data-day="${n}"] [data-k="${k}"]`);
    if (again) again.focus({ preventScroll: true });
  }

  /* ---------- Saved ---------- */

  function renderSaved() {
    $("#saved").innerHTML = state.saved.length ? state.saved.map(function (s) {
      const look = {};
      let gone = false;
      S.SLOTS.forEach(function (k) {
        if (!s.items[k]) return;
        const live = byId(s.items[k].id);
        if (!live) gone = true;
        look[k] = live || s.items[k];
      });
      return `<article class="day"><div class="day-head"><h2>${esc(D.OCCASIONS[s.plan.occasion])}</h2><p class="look-for">${esc(planText(s.plan))}</p></div>${strip(look)}
        <div class="day-text"><p>${esc(names(look))}</p>${gone ? '<p class="missing">Something in this look is no longer in your wardrobe.</p>' : ""}</div>
        <div class="day-foot"><button class="text-btn" type="button" data-act="delete-look" data-id="${esc(s.id)}">Delete outfit</button></div></article>`;
    }).join("") : `<div class="empty-state"><h2>No saved outfits yet</h2><p>When you like a look, press “Save this outfit” and it will wait for you here.</p><a class="btn btn-main" href="#today">Pick an outfit</a></div>`;
  }

  /* ---------- Profile ---------- */

  function renderProfile() {
    const p = state.profile;
    $("#profile-form").elements.name.value = p.name;
    $("#style-seg").innerHTML = segments("style", D.STYLES, p.style);
    $("#fit-seg").innerHTML = segments("fit", D.FITS, p.fit);
    $("#figure-seg").innerHTML = segments("figure", D.FIGURES, p.figure);
    $("#skin-seg").innerHTML = segments("skin", D.SKINS, p.skin);
    $("#likes").innerHTML = swatches("likes", "checkbox", p.likes);
    $("#avoids").innerHTML = swatches("avoids", "checkbox", p.avoids);
  }
  function changeProfile(e) {
    const t = e.target, p = state.profile;
    if (t.name === "name") p.name = t.value.slice(0, 40);
    if (["style", "fit", "figure", "skin"].includes(t.name)) p[t.name] = t.value;
    if (t.name === "figure" || t.name === "skin") { persist(); return; }
    if (t.name === "likes" || t.name === "avoids") {
      const other = t.name === "likes" ? "avoids" : "likes";
      p[t.name] = p[t.name].filter(function (c) { return c !== t.value; });
      if (t.checked) {
        p[t.name].push(t.value);
        // A color can't be both a favorite and one to avoid.
        p[other] = p[other].filter(function (c) { return c !== t.value; });
        $(`#${other} input[value="${t.value}"]`).checked = false;
      }
    }
    current = null; seen = [];
    persist();
  }

  /* ---------- Buttons ---------- */

  const ACTIONS = {
    "unit": function () { state.unit = state.unit === "F" ? "C" : "F"; persist(); renderTemp(); if (current) renderLook(false); },
    "another": function () { pick(true, true); bringLookIntoView(); },
    "save-look": function () { saveLook(current.look, current.core, current.plan); renderLook(false); },
    "open-add": openAdd,
    "close-add": function () { $("#add-dialog").close(); },
    "clear-photo": function () { draft = null; $("#photo").value = ""; renderPreview(); },
    "drop-photo": function (b) { batch.splice(Number(b.closest("[data-row]").dataset.row), 1); if (batch.length) renderBatch(); else $("#upload-dialog").close(); },
    "save-upload": saveBatch,
    "close-upload": function () { $("#upload-dialog").close(); batch = []; },
    "export-wardrobe": exportWardrobe,
    "delete-item": function (b) { deleteItem(b.dataset.id); },
    "remove-samples": function () {
      const before = state.wardrobe.slice();
      state.wardrobe = state.wardrobe.filter(function (i) { return !i.sample; });
      wardrobeChanged();
      toast("Samples removed.", "Undo", function () { state.wardrobe = before; wardrobeChanged(); });
    },
    "add-samples": function () {
      const have = state.wardrobe.map(function (i) { return i.id; });
      state.wardrobe = state.wardrobe.concat(D.sampleItems().filter(function (i) { return !have.includes(i.id); }));
      wardrobeChanged();
      if (!$("#view-today").hidden) renderToday();
      toast("Sample clothes added.");
    },
    "plan-week": function () { planWeek(); if (state.wardrobe.length) toast("Week planned."); },
    "swap-day": function (b) { const n = b.closest("[data-day]").dataset.day; replanDay(Number(n)); renderWeek(); $(`[data-day="${n}"] [data-act="swap-day"]`).focus({ preventScroll: true }); },
    "save-day": function (b) {
      const n = Number(b.closest("[data-day]").dataset.day), l = state.week.looks[n];
      saveLook(lookFromIds(l.ids), l.core, dayPlan(state.week.days[n]));
      renderWeek();
    },
    "delete-look": function (b) {
      const at = state.saved.findIndex(function (s) { return s.id === b.dataset.id; });
      const gone = state.saved.splice(at, 1)[0];
      persist(); renderSaved();
      toast("Outfit deleted.", "Undo", function () { state.saved.splice(at, 0, gone); persist(); renderSaved(); });
    },
    "go-connect": function (b, e) { e.preventDefault(); history.pushState(null, "", "#profile"); show("profile"); $(".connect").scrollIntoView(); },
    "reset": function () { $("#reset-dialog").showModal(); },
    "reset-no": function () { $("#reset-dialog").close(); },
    "reset-yes": function () {
      $("#reset-dialog").close();
      Store.clear();
      state = Store.defaults(); current = null; seen = []; filter = "All";
      applyTheme(); setupToday(); renderProfile();
      window.scrollTo(0, 0);
      toast("Everything deleted. The samples are back.");
    }
  };

  function bringLookIntoView() {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const top = $("#look").getBoundingClientRect().top;
    if (top > innerHeight * 0.45 || top < -40) $("#look").scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
  }

  document.addEventListener("click", function (e) {
    if (e.target.closest("[data-tab]")) $("#toast").hidden = true;
    const chip = e.target.closest("[data-filter]");
    if (chip) { filter = chip.dataset.filter; renderWardrobe(); $(`[data-filter="${filter}"]`).focus({ preventScroll: true }); return; }
    const b = e.target.closest("[data-act]");
    if (b && own(ACTIONS, b.dataset.act)) ACTIONS[b.dataset.act](b, e);
  });

  $("#theme").addEventListener("click", function () {
    state.theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(); persist();
  });
  $("#temp").addEventListener("input", renderTemp);
  $("#today-form").addEventListener("submit", function (e) { e.preventDefault(); pick(false, true); bringLookIntoView(); });
  $("#profile-form").addEventListener("input", changeProfile);
  $("#profile-form").addEventListener("submit", function (e) { e.preventDefault(); });
  $("#look").addEventListener("change", function (e) {
    if (e.target.name !== "figure") return;
    state.profile.figure = e.target.value;
    persist(); renderLook(false);
    $('#look [name="figure"]:checked').focus({ preventScroll: true });
  });
  document.addEventListener("change", function (e) {
    if (e.target.matches("[data-upload]")) { startUpload(e.target.files); e.target.value = ""; }
    if (e.target.id === "import-file" && e.target.files[0]) { importWardrobe(e.target.files[0]); e.target.value = ""; }
    if (e.target.dataset.u) changeRow(e.target);
  });
  $("#week").addEventListener("change", function (e) { if (e.target.dataset.k) changeDay(e.target); });
  $("#add-form").addEventListener("submit", submitAdd);
  $("#add-form").addEventListener("input", function (e) { if (e.target.id !== "photo") renderPreview(); });
  $("#photo").addEventListener("change", function (e) {
    const file = e.target.files[0];
    if (!file) return;
    $("#add-error").textContent = "";
    P.load(file).then(function (canvas) {
      const f = $("#add-form");
      draft = { canvas: canvas, photo: P.toPhoto(canvas) };
      $(`#add-colors input[value="${P.read(canvas, f.category.value).color}"]`).checked = true;
      renderPreview();
    }, function () {
      $("#add-error").textContent = "That file could not be read as a photo. Try a JPG or PNG.";
      e.target.value = "";
    });
  });
  window.addEventListener("hashchange", function () { route(true); });

  applyTheme();
  setupToday();
  route(false);
})();
