/* MA 3601 · study book — shared behaviour (no dependencies besides optional KaTeX). */
(function () {
  "use strict";
  var root = document.documentElement;
  var THEME_KEY = "ma3601-theme";
  var READ_KEY = "ma3601-read";

  function store(key, value) {
    try {
      if (value === undefined) return localStorage.getItem(key);
      localStorage.setItem(key, value);
    } catch (e) { return null; }
  }

  /* 1. Theme: saved choice, else system preference, else light. */
  function systemTheme() {
    return window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  function applyTheme(t) {
    root.setAttribute("data-theme", t);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", t === "dark" ? "#121316" : "#faf9f5");
  }
  var saved = store(THEME_KEY);
  applyTheme(saved === "light" || saved === "dark" ? saved : (root.getAttribute("data-theme") || systemTheme()));

  /* 2. KaTeX auto-render (scripts are deferred, so retry on load). */
  var mathDone = false;
  function renderMath() {
    if (mathDone || typeof window.renderMathInElement !== "function") return;
    mathDone = true;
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
  }

  /* 3. One-tap intuition checks. A button is right if data-answer="correct"
        (or data-correct), or if its data-value / 1-based index matches the
        data-answer on the [data-check] container. */
  var YES = { correct: 1, "true": 1, yes: 1, right: 1 };
  function isCorrect(btn, box, i) {
    if (btn.hasAttribute("data-answer")) return !!YES[btn.getAttribute("data-answer").toLowerCase()];
    if (btn.hasAttribute("data-correct")) return btn.getAttribute("data-correct") !== "false";
    var want = (box.getAttribute("data-answer") || box.getAttribute("data-check") || "").trim();
    return want !== "" && (want === btn.getAttribute("data-value") || want === String(i + 1));
  }
  document.addEventListener("click", function (ev) {
    var btn = ev.target.closest && ev.target.closest(".check-opts button");
    if (!btn) return;
    var box = btn.closest("[data-check]") || btn.closest(".check");
    if (!box) return;
    var all = box.querySelectorAll(".check-opts button");
    var i = Array.prototype.indexOf.call(all, btn);
    var ok = isCorrect(btn, box, i);
    Array.prototype.forEach.call(all, function (b) { b.classList.remove("is-active"); b.setAttribute("aria-pressed", "false"); });
    btn.classList.add(ok ? "is-correct" : "is-wrong", "is-active");
    btn.setAttribute("aria-pressed", "true");
    var fb = box.querySelector(".check-fb");
    if (fb) {
      fb.hidden = false;
      fb.textContent = btn.getAttribute("data-feedback") || (ok ? "Yes." : "Not quite — try another.");
      fb.setAttribute("aria-live", "polite");
      if (typeof window.renderMathInElement === "function") {
        window.renderMathInElement(fb, { delimiters: [{ left: "$", right: "$", display: false }, { left: "\\(", right: "\\)", display: false }], throwOnError: false });
      }
    }
  });

  /* 4. Copy text of a (possibly hidden) element. */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy") ? resolve() : reject(); } catch (e) { reject(e); }
      document.body.removeChild(ta);
    });
  }
  document.addEventListener("click", function (ev) {
    var btn = ev.target.closest && ev.target.closest("[data-copy-target]");
    if (!btn) return;
    var target = document.getElementById(btn.getAttribute("data-copy-target").replace(/^#/, ""));
    if (!target) return;
    var label = btn.getAttribute("data-label") || btn.textContent;
    btn.setAttribute("data-label", label);
    copyText(target.textContent.trim()).then(
      function () { btn.textContent = "Copied"; },
      function () { btn.textContent = "Copy failed"; }
    ).then(function () { setTimeout(function () { btn.textContent = label; }, 1600); });
  });

  /* 5. Quiet "mark read" toggle + dots on the contents page. */
  function readSet() {
    try { return JSON.parse(store(READ_KEY) || "{}") || {}; } catch (e) { return {}; }
  }
  function paintRead() {
    var set = readSet();
    document.querySelectorAll("[data-lesson-read]").forEach(function (b) {
      var on = !!set[b.getAttribute("data-lesson-read")];
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
      b.textContent = on ? "Read ✓" : "Mark as read";
    });
    document.querySelectorAll("[data-read-dot]").forEach(function (d) {
      var on = !!set[d.getAttribute("data-read-dot")];
      d.classList.toggle("is-read", on);
      d.setAttribute("aria-label", on ? "read" : "");
    });
  }
  document.addEventListener("click", function (ev) {
    var t = ev.target.closest && ev.target.closest("#theme-toggle");
    if (t) {
      var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(next); store(THEME_KEY, next);
      return;
    }
    var b = ev.target.closest && ev.target.closest("[data-lesson-read]");
    if (!b) return;
    var set = readSet(), id = b.getAttribute("data-lesson-read");
    if (set[id]) delete set[id]; else set[id] = Date.now();
    store(READ_KEY, JSON.stringify(set));
    paintRead();
  });

  function init() { renderMath(); paintRead(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
  window.addEventListener("load", renderMath);
  window.addEventListener("storage", function (e) { if (e.key === READ_KEY) paintRead(); });
})();
