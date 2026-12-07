/* =========================================================================
   MA 3601 — Mathematical Models in Biology 1 · shared behaviour
   Used by index.html and modules/*.html. No dependencies, no build step.

   Features
   1. Theme: light/dark, defaults to system preference, persisted in
      localStorage["ma3601-theme"]; #theme-toggle switches it.
   2. KaTeX auto-render ($$..$$, \[..\], $..$, \(..\)) when renderMathInElement exists.
   3. Progress: <input type="checkbox" data-progress="m01-s1e1"> persisted in
      localStorage["ma3601-progress"] as {"m01-s1e1": true, ...}.
      Key convention: "mNN-..." (e.g. m01-s1e1 = Module 1, Sheet 1, Ex. 1).
   4. Progress readouts (index.html):
      [data-progress-fill="m01"]  -> style.width = done/total %
      [data-progress-count="m01"] -> text "done / total"
      [data-progress-percent="m01"] -> text "NN%"
      Use "all" instead of a module id for the overall count.
      Totals come from [data-module-total="m01"][data-total="6"] elements.
   5. Copy: [data-copy-target="#id"] copies innerText of the target, shows "Copied!".
   6. [data-reset-progress] clears all stored progress (with confirm).
   ========================================================================= */
(function () {
  "use strict";

  var THEME_KEY = "ma3601-theme";
  var PROGRESS_KEY = "ma3601-progress";
  var root = document.documentElement;

  /* ---------- storage helpers (never throw) ---------- */
  function storeGet(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }
  function storeSet(key, value) {
    try { window.localStorage.setItem(key, value); } catch (e) { /* private mode */ }
  }
  function storeRemove(key) {
    try { window.localStorage.removeItem(key); } catch (e) { /* ignore */ }
  }

  /* ---------- 1. Theme (runs immediately to minimise flash) ---------- */
  function systemTheme() {
    try {
      return window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
    } catch (e) { return "dark"; }
  }
  function currentTheme() {
    var stored = storeGet(THEME_KEY);
    return stored === "light" || stored === "dark" ? stored : systemTheme();
  }
  function updateToggle(theme) {
    var btn = document.getElementById("theme-toggle");
    if (!btn) return;
    var next = theme === "dark" ? "light" : "dark";
    var icon = theme === "dark" ? "☀" : "☾"; // sun : moon
    var label = "Switch to " + next + " mode";
    var iconEl = btn.querySelector("[data-theme-icon], .icon");
    var textEl = btn.querySelector("[data-theme-label]");
    if (iconEl) iconEl.textContent = icon;
    if (textEl) textEl.textContent = next === "light" ? "Light" : "Dark";
    if (!iconEl && !textEl) btn.textContent = icon;
    btn.setAttribute("aria-label", label);
    btn.setAttribute("title", label);
    btn.setAttribute("aria-pressed", theme === "dark" ? "true" : "false");
  }
  function applyTheme(theme, persist) {
    root.setAttribute("data-theme", theme);
    if (persist) storeSet(THEME_KEY, theme);
    updateToggle(theme);
  }
  applyTheme(currentTheme(), false);

  // Follow the OS setting live until the user picks a theme explicitly.
  try {
    var mq = window.matchMedia("(prefers-color-scheme: light)");
    var onSystemChange = function () {
      if (!storeGet(THEME_KEY)) applyTheme(systemTheme(), false);
    };
    if (mq.addEventListener) mq.addEventListener("change", onSystemChange);
    else if (mq.addListener) mq.addListener(onSystemChange);
  } catch (e) { /* old browser */ }

  /* ---------- 2. KaTeX ---------- */
  function renderMath() {
    if (typeof window.renderMathInElement !== "function") return false;
    window.renderMathInElement(document.body, {
      delimiters: [
        { left: "$$", right: "$$", display: true },
        { left: "\\[", right: "\\]", display: true },
        { left: "$", right: "$", display: false },
        { left: "\\(", right: "\\)", display: false }
      ],
      throwOnError: false,
      ignoredTags: ["script", "noscript", "style", "textarea", "pre", "code"]
    });
    return true;
  }

  /* ---------- 3. Progress ---------- */
  function readProgress() {
    var raw = storeGet(PROGRESS_KEY);
    if (!raw) return {};
    try {
      var data = JSON.parse(raw);
      return data && typeof data === "object" && !Array.isArray(data) ? data : {};
    } catch (e) { return {}; }
  }
  function writeProgress(data) {
    storeSet(PROGRESS_KEY, JSON.stringify(data));
  }
  function moduleOf(key) {
    var m = /^m0*(\d+)(?:[-_:.]|$)/i.exec(String(key));
    return m ? "m" + (m[1].length < 2 ? "0" + m[1] : m[1]) : null;
  }
  function countDone(data, moduleId) {
    var n = 0;
    for (var key in data) {
      if (!Object.prototype.hasOwnProperty.call(data, key) || data[key] !== true) continue;
      if (moduleId === "all" || moduleOf(key) === moduleId) n++;
    }
    return n;
  }
  function totals() {
    var map = {};
    var sum = 0;
    var els = document.querySelectorAll("[data-module-total]");
    for (var i = 0; i < els.length; i++) {
      var id = els[i].getAttribute("data-module-total");
      var t = parseInt(els[i].getAttribute("data-total"), 10) || 0;
      if (id && !(id in map)) { map[id] = t; sum += t; }
    }
    map.all = sum;
    return map;
  }

  function syncCheckboxes(data) {
    var boxes = document.querySelectorAll('input[type="checkbox"][data-progress]');
    for (var i = 0; i < boxes.length; i++) {
      var box = boxes[i];
      var done = data[box.getAttribute("data-progress")] === true;
      box.checked = done;
      markDone(box, done);
    }
  }
  function markDone(box, done) {
    var pill = box.closest ? box.closest(".check-pill") : null;
    var card = box.closest ? box.closest(".exercise-card") : null;
    if (pill) pill.classList.toggle("is-done", done);
    if (card) card.classList.toggle("is-done", done);
  }

  function updateReadouts() {
    var data = readProgress();
    var t = totals();
    var ids = {};
    var nodes = document.querySelectorAll("[data-progress-fill],[data-progress-count],[data-progress-percent]");
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var id = el.getAttribute("data-progress-fill") || el.getAttribute("data-progress-count") || el.getAttribute("data-progress-percent");
      if (!ids[id]) {
        var total = t[id] || 0;
        var done = countDone(data, id);
        if (total) done = Math.min(done, total);
        ids[id] = { done: done, total: total, pct: total ? Math.round((done / total) * 100) : 0 };
      }
      var s = ids[id];
      if (el.hasAttribute("data-progress-fill")) {
        el.style.width = s.pct + "%";
        var bar = el.parentElement;
        if (bar && bar.classList.contains("progress-bar")) {
          bar.setAttribute("role", "progressbar");
          bar.setAttribute("aria-valuemin", "0");
          bar.setAttribute("aria-valuemax", String(s.total));
          bar.setAttribute("aria-valuenow", String(s.done));
        }
      }
      if (el.hasAttribute("data-progress-count")) el.textContent = s.done + " / " + s.total;
      if (el.hasAttribute("data-progress-percent")) el.textContent = s.pct + "%";
    }
  }

  function initProgress() {
    syncCheckboxes(readProgress());
    updateReadouts();

    document.addEventListener("change", function (ev) {
      var box = ev.target;
      if (!box || box.type !== "checkbox" || !box.hasAttribute("data-progress")) return;
      var key = box.getAttribute("data-progress");
      var data = readProgress();
      if (box.checked) data[key] = true; else delete data[key];
      writeProgress(data);
      // keep duplicates of the same key (e.g. top + bottom of page) in sync
      syncCheckboxes(data);
      updateReadouts();
    });

    window.addEventListener("storage", function (ev) {
      if (ev.key === PROGRESS_KEY) { syncCheckboxes(readProgress()); updateReadouts(); }
      if (ev.key === THEME_KEY) applyTheme(currentTheme(), false);
    });

    var resetBtns = document.querySelectorAll("[data-reset-progress]");
    for (var i = 0; i < resetBtns.length; i++) {
      resetBtns[i].addEventListener("click", function () {
        if (window.confirm("Reset all saved exercise progress on this device?")) {
          storeRemove(PROGRESS_KEY);
          syncCheckboxes({});
          updateReadouts();
        }
      });
    }
  }

  /* ---------- 5. Copy to clipboard ---------- */
  function findTarget(sel) {
    if (!sel) return null;
    try {
      return document.querySelector(sel) || document.getElementById(sel.replace(/^#/, ""));
    } catch (e) {
      return document.getElementById(sel.replace(/^#/, ""));
    }
  }
  function fallbackCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "-1000px";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    return ok;
  }
  function flash(btn, msg) {
    if (!btn.hasAttribute("data-label")) btn.setAttribute("data-label", btn.textContent);
    btn.textContent = msg;
    btn.classList.add("is-copied");
    clearTimeout(btn._copyTimer);
    btn._copyTimer = setTimeout(function () {
      btn.textContent = btn.getAttribute("data-label");
      btn.classList.remove("is-copied");
    }, 1800);
  }
  function initCopy() {
    document.addEventListener("click", function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest("[data-copy-target]") : null;
      if (!btn) return;
      ev.preventDefault();
      var target = findTarget(btn.getAttribute("data-copy-target"));
      if (!target) return;
      var text = (target.innerText || target.textContent || "").replace(/\s+$/, "") + "\n";
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(
          function () { flash(btn, "Copied!"); },
          function () { flash(btn, fallbackCopy(text) ? "Copied!" : "Copy failed"); }
        );
      } else {
        flash(btn, fallbackCopy(text) ? "Copied!" : "Copy failed");
      }
    });
  }

  /* ---------- boot ---------- */
  function init() {
    updateToggle(root.getAttribute("data-theme") || currentTheme());
    var toggle = document.getElementById("theme-toggle");
    if (toggle) {
      toggle.addEventListener("click", function () {
        applyTheme(root.getAttribute("data-theme") === "dark" ? "light" : "dark", true);
      });
    }

    // KaTeX may load after this file if both are deferred; retry on window load.
    if (!renderMath()) {
      window.addEventListener("load", function () { renderMath(); }, { once: true });
    }

    initProgress();
    initCopy();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  // Small public hook for module widgets that want to re-render math.
  window.MA3601 = { renderMath: renderMath, readProgress: readProgress };
})();
