/* Everything is kept in this browser with localStorage. Nothing is sent anywhere. */
(function (root) {
  "use strict";
  const KEY = "ai-stylist:v1";
  const D = root.Data;

  function defaults() {
    const usesF = /^en-US$/i.test(navigator.language || "");
    return {
      profile: { name: "", style: "classic", fit: "regular", figure: "man", skin: "tan", likes: [], avoids: [] },
      wardrobe: D.sampleItems(),
      saved: [],
      week: {
        days: D.DAYS.map(function (day, i) {
          return { day: day, occasion: i < 5 ? "office" : "casual", temp: 18, rain: false };
        }),
        looks: null
      },
      today: { temp: 18, rain: false, occasion: "office", mood: "easy" },
      unit: usesF ? "F" : "C",
      theme: ""
    };
  }

  function load() {
    const base = defaults();
    try {
      const raw = JSON.parse(localStorage.getItem(KEY));
      if (raw && Array.isArray(raw.wardrobe)) {
        const state = Object.assign(base, raw);
        state.profile = Object.assign(defaults().profile, raw.profile);
        return state;
      }
    } catch (e) { /* Blocked or damaged storage: start fresh. */ }
    return base;
  }

  // Returns false when the browser refuses, for example when storage is full.
  function save(state) {
    try { localStorage.setItem(KEY, JSON.stringify(state)); return true; }
    catch (e) { return false; }
  }

  function clear() { try { localStorage.removeItem(KEY); } catch (e) { /* nothing to clear */ } }

  root.Store = { load, save, clear, defaults };
})(window);
