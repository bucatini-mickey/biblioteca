/* Cookbook data logic. Pure functions, no DOM. Loaded by index.html and by tests/test-logic.js. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CookLogic = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Pantry keys the seed recipes use, with their display names and default units.
  var KNOWN = {
    'chickpeas': { name: 'Chickpeas', unit: 'portions' },
    'pasta': { name: 'Dried pasta', unit: 'portions' },
    'flour': { name: 'Flour', unit: 'portions' },
    'eggs': { name: 'Eggs', unit: 'eggs' },
    'rice': { name: 'Rice', unit: 'portions' },
    'chicken-thighs': { name: 'Chicken thighs', unit: 'thighs' },
    'pork': { name: 'Pork shoulder', unit: 'portions' },
    'tofu': { name: 'Tofu', unit: 'portions' },
    'black-beans': { name: 'Black beans', unit: 'portions' },
    'tinned-tomatoes': { name: 'Tinned tomatoes', unit: 'tins' },
    'potatoes': { name: 'Potatoes', unit: 'potatoes' },
    'onions': { name: 'Onions', unit: 'onions' },
    'masa-harina': { name: 'Masa harina', unit: 'portions' },
    'masarepa': { name: 'Masarepa', unit: 'portions' },
    'pizza-dough': { name: 'Pizza dough', unit: 'balls' },
    'cheese': { name: 'Cheese', unit: 'portions' },
    'coconut-milk': { name: 'Coconut milk', unit: 'tins' },
    'cream': { name: 'Double cream', unit: 'pots' }
  };

  var ALIASES = {
    'chickpea': 'chickpeas', 'ceci': 'chickpeas', 'garbanzo': 'chickpeas', 'garbanzos': 'chickpeas',
    'dried-chickpeas': 'chickpeas', 'tinned-chickpeas': 'chickpeas',
    'egg': 'eggs', 'potato': 'potatoes', 'onion': 'onions',
    'chicken': 'chicken-thighs', 'thighs': 'chicken-thighs', 'chicken-thigh': 'chicken-thighs', 'thigh': 'chicken-thighs',
    'pork-shoulder': 'pork',
    'tomatoes': 'tinned-tomatoes', 'tinned-tomato': 'tinned-tomatoes', 'chopped-tomatoes': 'tinned-tomatoes', 'tomato': 'tinned-tomatoes',
    'masa': 'masa-harina', 'black-bean': 'black-beans',
    'spaghetti': 'pasta', 'penne': 'pasta',
    'strong-flour': 'flour', 'bread-flour': 'flour', 'plain-flour': 'flour', '00-flour': 'flour',
    'sushi-rice': 'rice', 'japanese-rice': 'rice', 'jasmine-rice': 'rice',
    'coconut': 'coconut-milk', 'dough': 'pizza-dough'
  };

  var VERDICTS = [
    { id: 'staple', label: 'A staple' },
    { id: 'again', label: 'Would make again' },
    { id: 'interesting', label: 'Interesting, never again' },
    { id: 'never', label: 'Not for me' }
  ];

  var NUMBER_WORDS = { 'half': 0.5, 'a': 1, 'an': 1, 'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5, 'six': 6, 'seven': 7, 'eight': 8, 'nine': 9, 'ten': 10, 'twelve': 12 };
  var UNIT_WORDS = ['portion', 'portions', 'tin', 'tins', 'can', 'cans', 'bag', 'bags', 'jar', 'jars', 'pack', 'packs', 'packet', 'packets', 'box', 'boxes', 'bottle', 'bottles', 'pot', 'pots', 'of', 'big', 'small', 'large'];

  function slug(s) {
    return String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
      .replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
  }

  function canonKey(name) {
    var k = slug(name);
    if (!k) return '';
    if (KNOWN[k]) return k;
    if (ALIASES[k]) return ALIASES[k];
    if (k.endsWith('s') && KNOWN[k.slice(0, -1)]) return k.slice(0, -1);
    if (KNOWN[k + 's']) return k + 's';
    return k;
  }

  function displayName(key, typed) {
    if (KNOWN[key]) return KNOWN[key].name;
    var t = String(typed || key).trim().replace(/-/g, ' ');
    return t.charAt(0).toUpperCase() + t.slice(1);
  }

  function roundHalf(n) { return Math.round(n * 2) / 2; }

  /* "rice, 3" / "3 rice" / "2 tins chickpeas" / "half a bag of flour" / "masa harina"
     -> {key, name, qty, unit} or null. qty defaults to 1. */
  function parseQuick(text) {
    var raw = String(text || '').trim();
    if (!raw) return null;
    var qty = null, unit = null;
    var s = raw.toLowerCase().replace(/½/g, ' 0.5 ').replace(/\s+/g, ' ');
    var m = s.match(/(\d+(?:[.,]\d+)?)/);
    if (m) { qty = parseFloat(m[1].replace(',', '.')); s = s.replace(m[1], ' '); }
    var words = s.split(/[\s,;:]+/).filter(Boolean);
    var kept = [];
    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      if (qty === null && Object.prototype.hasOwnProperty.call(NUMBER_WORDS, w) && (w !== 'a' && w !== 'an' || i === 0)) {
        if (w === 'half') qty = 0.5; else if (qty === null) qty = NUMBER_WORDS[w];
        continue;
      }
      if (w === 'a' || w === 'an' || w === 'x') continue;
      if (UNIT_WORDS.indexOf(w) >= 0) {
        if (!unit && /^(tin|can|bag|jar|pack|packet|box|bottle|pot|portion)/.test(w)) unit = w.replace(/(e?s)$/, '').replace(/^can$/, 'tin');
        continue;
      }
      kept.push(w);
    }
    var name = kept.join(' ').trim();
    if (!name) return null;
    if (qty === null || !isFinite(qty) || qty <= 0) qty = 1;
    qty = Math.min(roundHalf(qty) || 0.5, 999);
    var key = canonKey(name);
    if (!key) return null;
    return { key: key, name: displayName(key, name), qty: qty, unit: unit ? unit + 's' : null };
  }

  function fmtQty(q) {
    q = roundHalf(Number(q) || 0);
    var whole = Math.floor(q), half = q - whole >= 0.5;
    if (whole === 0 && half) return '½';
    return String(whole) + (half ? '½' : '');
  }

  function portionsLabel(q, unit) {
    q = roundHalf(Number(q) || 0);
    unit = unit || 'portions';
    var one = unit.replace(/s$/, '');
    if (q <= 0) return 'none left';
    if (q < 1) return 'a little';
    if (q === 1) return 'about 1 ' + one;
    return 'about ' + fmtQty(q) + ' ' + unit;
  }

  /* A stock line in rough portions, so that 500 g of flour and 2 portions of rice can be ranked together.
     Only lines typed with an exact amount in a measured unit are converted. */
  function portionsOf(it) {
    var q = Number(it && it.qty) || 0;
    if (!it || !it.exact) return q;
    var u = it.unit || '';
    if (u === 'g') return Math.max(q / 100, q > 0 ? 0.5 : 0);
    if (u === 'ml') return Math.max(q / 200, q > 0 ? 0.5 : 0);
    if (u === 'kg') return q * 10;
    if (u === 'l') return q * 5;
    return q;
  }

  /* Days until the best-before date (negative once past), or null. */
  function daysLeft(it, today) {
    if (!it || !it.expires) return null;
    var a = Date.parse(String(it.expires).slice(0, 10) + 'T12:00:00');
    var b = Date.parse(dayStr(today || new Date()) + 'T12:00:00');
    return isFinite(a) && isFinite(b) ? Math.round((a - b) / 86400000) : null;
  }

  function adjustQty(q, delta) {
    var n = roundHalf((Number(q) || 0) + delta);
    return n < 0 ? 0 : Math.min(n, 999);
  }

  function dayStr(d) {
    var x = d instanceof Date ? d : new Date(d);
    var y = x.getFullYear(), m = x.getMonth() + 1, dd = x.getDate();
    return y + '-' + (m < 10 ? '0' : '') + m + '-' + (dd < 10 ? '0' : '') + dd;
  }
  function monthKey(d) { return dayStr(d).slice(0, 7); }

  function ageDays(since, today) {
    if (!since) return 0;
    var a = Date.parse(String(since).slice(0, 10) + 'T12:00:00');
    var b = Date.parse(dayStr(today || new Date()) + 'T12:00:00');
    if (!isFinite(a) || !isFinite(b)) return 0;
    return Math.max(0, Math.round((b - a) / 86400000));
  }

  /* Rank what to use up. Score grows with how much there is and how long it has been in.
     Returns items (qty > 0) best first, each with the recipes that use it, and a recipe list
     ranked by how much of the top stock they would use. */
  function useItUp(pantry, recipes, today) {
    var items = Object.keys(pantry || {}).map(function (k) {
      var it = pantry[k] || {};
      var qty = Number(it.qty) || 0;
      var age = ageDays(it.since, today);
      var left = daysLeft(it, today);
      var boost = left === null ? 1 : left <= 0 ? 4 : left <= 3 ? 3 : left <= 7 ? 2 : left <= 14 ? 1.4 : 1;
      return { key: k, item: it, qty: qty, age: age, left: left, score: portionsOf(it) * (1 + age / 30) * boost };
    }).filter(function (x) { return x.qty > 0; });
    items.sort(function (a, b) { return b.score - a.score || b.qty - a.qty || a.key.localeCompare(b.key); });
    var weight = {};
    items.forEach(function (x) { weight[x.key] = x.score; });
    items.forEach(function (x) {
      x.recipes = (recipes || []).filter(function (r) { return r.uses && r.uses[x.key] > 0; })
        .sort(function (a, b) { return (b.uses[x.key] || 0) - (a.uses[x.key] || 0) || a.title.localeCompare(b.title); })
        .map(function (r) { return r.id; });
    });
    var ranked = (recipes || []).map(function (r) {
      var matched = Object.keys(r.uses || {}).filter(function (k) { return weight[k] > 0; });
      var score = matched.reduce(function (s, k) { return s + weight[k] * Math.min(r.uses[k], portionsOf(pantry[k]) || 0); }, 0);
      return { id: r.id, matched: matched, score: score };
    }).filter(function (x) { return x.score > 0; })
      .sort(function (a, b) { return b.score - a.score || a.id.localeCompare(b.id); });
    return { items: items, recipes: ranked };
  }

  /* Seed recipes plus the database copies. A database copy with the same id overrides the seed;
     {hidden:true} hides a seed; other ids are recipes you added. */
  function mergeRecipes(seed, edits) {
    edits = edits || {};
    var out = [], seen = {};
    (seed || []).forEach(function (r) {
      seen[r.id] = true;
      var e = edits[r.id];
      if (e && e.hidden) return;
      if (e && e.title) out.push(Object.assign({}, r, e, { id: r.id, origin: 'edited' }));
      else out.push(Object.assign({}, r, { origin: 'seed' }));
    });
    Object.keys(edits).sort().forEach(function (id) {
      if (seen[id]) return;
      var e = edits[id];
      if (!e || e.hidden || !e.title) return;
      out.push(Object.assign({ uses: {}, wild: [], ingredients: [], method: [], draft: false, public: false }, e, { id: id, origin: 'own' }));
    });
    return out;
  }

  function linesOf(s) {
    return String(s || '').split(/\r?\n/).map(function (l) { return l.replace(/^\s*(\d+[.)]\s+|[-*•]\s+)/, '').trim(); }).filter(Boolean);
  }

  /* "chickpeas 3, rice 2" -> {chickpeas:3, rice:2} */
  function parseUses(s) {
    var out = {};
    String(s || '').split(/[,;\n]+/).forEach(function (part) {
      var p = parseQuick(part);
      if (p) out[p.key] = p.qty;
    });
    return out;
  }
  function usesToText(u) {
    return Object.keys(u || {}).map(function (k) { return k.replace(/-/g, ' ') + ' ' + fmtQty(u[k]).replace('½', '.5').replace(/^\./, '0.'); }).join(', ');
  }

  var CHAPTER_IDS = ['italy', 'japan', 'americas', 'other', 'staples'];

  function recipeFromForm(f) {
    return {
      title: String(f.title || '').trim().slice(0, 120),
      native: String(f.native || '').trim().slice(0, 120),
      ch: CHAPTER_IDS.indexOf(f.ch) >= 0 ? f.ch : 'other',
      serves: String(f.serves || '').trim().slice(0, 40),
      time: String(f.time || '').trim().slice(0, 40),
      cost: String(f.cost || '').trim().slice(0, 6),
      uses: parseUses(f.uses),
      wild: String(f.wild || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean),
      ingredients: linesOf(f.ingredients),
      method: linesOf(f.method),
      why: String(f.why || '').trim(),
      swaps: String(f.swaps || '').trim(),
      note: String(f.note || '').trim(),
      draft: !!f.draft,
      public: !!f.public
    };
  }

  function validateRecipe(r) {
    var errs = [];
    if (!r || !String(r.title || '').trim()) errs.push('Give the recipe a title.');
    if (!r || CHAPTER_IDS.indexOf(r.ch) < 0) errs.push('Pick a chapter.');
    if (!r || !r.ingredients || !r.ingredients.length) errs.push('Add at least one ingredient, one per line.');
    if (!r || !r.method || !r.method.length) errs.push('Add at least one step, one per line.');
    var size = JSON.stringify(r || {}).length;
    if (size > 200000) errs.push('This recipe is too long to save.');
    return errs;
  }

  function newRecipeId(title, existing) {
    var base = slug(title) || 'recipe';
    var id = base, n = 2;
    while (existing && existing[id]) { id = base + '-' + n; n++; }
    return id;
  }

  /* What "Cooked it" would take off the larder. Only items you have. */
  function cookedChanges(pantry, recipe) {
    var out = [];
    Object.keys((recipe && recipe.uses) || {}).forEach(function (k) {
      var it = pantry && pantry[k];
      if (!it || !(Number(it.qty) > 0) || (it.exact && /^(g|kg|ml|l)$/.test(it.unit || ''))) return;
      var to = adjustQty(it.qty, -recipe.uses[k]);
      out.push({ key: k, name: it.name || displayName(k), unit: it.unit, from: Number(it.qty), to: to });
    });
    return out;
  }

  var LOG_KINDS = ['ate', 'cooked', 'used'];

  /* Append to a month's entries; an entry of the same day, kind and thing merges (portions add). */
  function addLogEntry(entries, e) {
    var list = (entries || []).slice();
    var portions = roundHalf(Number(e.portions) || 0);
    if (LOG_KINDS.indexOf(e.kind) < 0) throw new Error('bad kind');
    var ref = e.ref || ('x:' + slug(e.what));
    for (var i = list.length - 1; i >= 0; i--) {
      var x = list[i];
      if (x.day === e.day && x.kind === e.kind && x.ref === ref) {
        list[i] = Object.assign({}, x, { portions: roundHalf((Number(x.portions) || 0) + portions) });
        return { entries: list, id: x.id, merged: true };
      }
    }
    var id = e.id || (Date.now().toString(36) + Math.random().toString(36).slice(2, 6));
    list.push({ id: id, day: e.day, kind: e.kind, ref: ref, what: String(e.what || '').slice(0, 120), portions: portions });
    return { entries: list, id: id, merged: false };
  }
  function removeLogEntry(entries, id) { return (entries || []).filter(function (x) { return x.id !== id; }); }

  function groupLogByDay(months) {
    var all = [];
    Object.keys(months || {}).forEach(function (m) { ((months[m] && months[m].entries) || []).forEach(function (e) { all.push(Object.assign({ month: m }, e)); }); });
    var byDay = {};
    all.forEach(function (e) { (byDay[e.day] = byDay[e.day] || []).push(e); });
    return Object.keys(byDay).sort().reverse().map(function (d) { return { day: d, entries: byDay[d] }; });
  }

  function weekSummary(months, today) {
    var t = Date.parse(dayStr(today || new Date()) + 'T12:00:00');
    var s = { ate: 0, cooked: 0, used: 0, days: 0 };
    var days = {};
    groupLogByDay(months).forEach(function (g) {
      var d = Date.parse(g.day + 'T12:00:00');
      if (t - d < 0 || t - d >= 7 * 86400000) return;
      days[g.day] = 1;
      g.entries.forEach(function (e) { s[e.kind] = roundHalf((s[e.kind] || 0) + (Number(e.portions) || 0)); });
    });
    s.days = Object.keys(days).length;
    return s;
  }

  /* First number of minutes named in a step: "simmer 8-10 min" -> 8; "1 h 15" -> 75. */
  function parseStepTimer(step) {
    var s = String(step || '');
    var h = s.match(/(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hours?)\b(?:\s*(\d+)\s*(?:min|mins|minutes)?\b)?/i);
    var m = s.match(/(\d+)(?:\s*(?:[–-]|to)\s*\d+)?\s*(?:min|mins|minutes)\b/i);
    if (h && (!m || h.index <= m.index)) return Math.round(parseFloat(h[1]) * 60 + (h[2] ? parseInt(h[2], 10) : 0));
    if (m) return parseInt(m[1], 10);
    var sec = s.match(/(\d+)(?:\s*(?:[–-]|to)\s*\d+)?\s*(?:s|sec|secs|seconds)\b/i);
    if (sec) return Math.max(0.1, Math.round(parseInt(sec[1], 10) / 60 * 10) / 10);
    return null;
  }

  /* The book's page order. */
  function pageSequence(chapters, recipes) {
    var seq = ['cover', 'contents', 'jobs', 'shopping', 'larder', 'use-it-up', 'day-book', 'verdicts'];
    (chapters || []).forEach(function (c) {
      seq.push(c.id);
      (recipes || []).filter(function (r) { return r.ch === c.id; }).forEach(function (r) { seq.push('r-' + r.id); });
    });
    return seq;
  }

  return {
    KNOWN: KNOWN, ALIASES: ALIASES, VERDICTS: VERDICTS, CHAPTER_IDS: CHAPTER_IDS, LOG_KINDS: LOG_KINDS,
    slug: slug, canonKey: canonKey, displayName: displayName, parseQuick: parseQuick,
    fmtQty: fmtQty, portionsLabel: portionsLabel, portionsOf: portionsOf, daysLeft: daysLeft, adjustQty: adjustQty, roundHalf: roundHalf,
    dayStr: dayStr, monthKey: monthKey, ageDays: ageDays, useItUp: useItUp,
    mergeRecipes: mergeRecipes, linesOf: linesOf, parseUses: parseUses, usesToText: usesToText,
    recipeFromForm: recipeFromForm, validateRecipe: validateRecipe, newRecipeId: newRecipeId,
    cookedChanges: cookedChanges, addLogEntry: addLogEntry, removeLogEntry: removeLogEntry,
    groupLogByDay: groupLogByDay, weekSummary: weekSummary, parseStepTimer: parseStepTimer,
    pageSequence: pageSequence
  };
});
