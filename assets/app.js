/* MA 3601 · shared behavior (zero frameworks, optional KaTeX). */
(function () {
  "use strict";
  var root = document.documentElement;
  var THEME_KEY = "ma3601-theme";
  var READ_KEY = "ma3601-read";
  var WEAK_KEY = "ma3601-weak";

  function store(key, value) {
    try {
      if (value === undefined) return localStorage.getItem(key);
      localStorage.setItem(key, value);
    } catch (e) { return null; }
  }

  /* 1. Theme */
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

  /* 2. KaTeX auto-render helper */
  var KATEX_OPTS = {
    delimiters: [
      { left: "$$", right: "$$", display: true },
      { left: "\\[", right: "\\]", display: true },
      { left: "$", right: "$", display: false },
      { left: "\\(", right: "\\)", display: false }
    ],
    throwOnError: false,
    ignoredTags: ["script", "noscript", "style", "textarea", "pre", "code"]
  };
  function renderIn(el) {
    if (typeof window.renderMathInElement === "function" && el) {
      window.renderMathInElement(el, KATEX_OPTS);
    }
  }
  var mathDone = false;
  function renderMath() {
    if (mathDone || typeof window.renderMathInElement !== "function") return;
    mathDone = true;
    renderIn(document.body);
  }

  /* 3. Mount full A4 Cheat Sheet (for cheat-sheet.html and 1-tap A4 drawer) */
  function mountA4() {
    if (!window.MA3601_A4_HTML) return;
    document.querySelectorAll("[data-a4-mount]").forEach(function (el) {
      if (el.getAttribute("data-mounted")) return;
      el.innerHTML = window.MA3601_A4_HTML;
      el.setAttribute("data-mounted", "1");
      renderIn(el);
    });
  }

  /* 4. Weak-spot logging (quiet, local only) */
  function getWeak() {
    try { return JSON.parse(store(WEAK_KEY) || "{}") || {}; } catch (e) { return {}; }
  }
  function logWeak(page, id, note) {
    if (!page || !id) return;
    var all = getWeak();
    all[page] = all[page] || {};
    all[page][id] = note || "missed";
    store(WEAK_KEY, JSON.stringify(all));
    paintWeak();
  }
  function clearWeak(page, id) {
    var all = getWeak();
    if (all[page] && all[page][id]) {
      delete all[page][id];
      store(WEAK_KEY, JSON.stringify(all));
      paintWeak();
    }
  }
  function paintWeak() {
    var btn = document.querySelector("[data-copy-weak]");
    if (!btn) return;
    var page = btn.getAttribute("data-copy-weak");
    var items = (getWeak()[page]) || {};
    var keys = Object.keys(items);
    var status = document.querySelector("[data-weak-status]");
    if (status) {
      status.textContent = keys.length
        ? keys.length + " weak spot" + (keys.length === 1 ? "" : "s") + " logged on this page."
        : "No weak spots logged yet on this page.";
    }
  }

  /* 5. Legacy 1-tap intuition checks (used by Chapter 1 pages) */
  var YES = { correct: 1, "true": 1, yes: 1, right: 1 };
  function isCorrect(btn, box, i) {
    if (btn.hasAttribute("data-answer")) return !!YES[btn.getAttribute("data-answer").toLowerCase()];
    if (btn.hasAttribute("data-correct")) return btn.getAttribute("data-correct") !== "false";
    var want = (box.getAttribute("data-answer") || box.getAttribute("data-check") || "").trim();
    return want !== "" && (want === btn.getAttribute("data-value") || want === String(i + 1));
  }

  /* 6. Commit-then-check numeric / short-answer inputs */
  function normAnswer(s) {
    return String(s || "").trim().toLowerCase().replace(/\s+/g, "").replace(/,/g, ".");
  }
  function handleNumCheck(box) {
    var input = box.querySelector("input");
    var fb = box.querySelector(".num-fb");
    if (!input || !fb) return;
    var raw = normAnswer(input.value);
    if (!raw) {
      fb.hidden = false;
      fb.classList.remove("is-ok");
      fb.textContent = "Commit an answer first — even a rough guess.";
      return;
    }
    var page = document.body.getAttribute("data-page") || "";
    var itemId = box.getAttribute("data-item") || "";
    var accepts = (box.getAttribute("data-accept") || "").split("|").map(normAnswer).filter(Boolean);
    var numVal = Number(raw);
    var ok = accepts.some(function (a) {
      if (a === raw) return true;
      var an = Number(a);
      return !isNaN(numVal) && !isNaN(an) && Math.abs(numVal - an) < 1e-6;
    });
    fb.hidden = false;
    if (ok) {
      fb.classList.add("is-ok");
      fb.textContent = box.getAttribute("data-ok") || "Correct.";
      clearWeak(page, itemId);
    } else {
      fb.classList.remove("is-ok");
      var trapMsg = "";
      try {
        var traps = JSON.parse(box.getAttribute("data-traps") || "{}");
        for (var k in traps) {
          if (!Object.prototype.hasOwnProperty.call(traps, k)) continue;
          var kn = normAnswer(k);
          if (kn === raw || (!isNaN(numVal) && !isNaN(Number(kn)) && Math.abs(numVal - Number(kn)) < 1e-6)) {
            trapMsg = traps[k];
            break;
          }
        }
      } catch (e) {}
      fb.textContent = trapMsg || box.getAttribute("data-wrong") || "Not right yet — re-check the sign/formula or open Hint 1.";
      logWeak(page, itemId, "wrong answer (" + input.value.trim() + ")");
    }
    renderIn(fb);
  }

  /* 7. Focused Term-Assembly (tap slot or chip to fill/clear) */
  function initTileChecks() {
    document.querySelectorAll(".tile-check").forEach(function (box) {
      var slots = Array.prototype.slice.call(box.querySelectorAll(".tile-slot"));
      var chips = Array.prototype.slice.call(box.querySelectorAll(".tile-chip"));
      var fb = box.querySelector(".num-fb");
      var activeIdx = 0;

      function highlight() {
        slots.forEach(function (s, idx) { s.classList.toggle("is-active", idx === activeIdx); });
        var usedIds = {};
        slots.forEach(function (s) {
          var uid = s.getAttribute("data-chip-id");
          if (uid) usedIds[uid] = true;
        });
        chips.forEach(function (c) {
          c.classList.toggle("is-used", !!usedIds[c.getAttribute("data-chip")]);
        });
      }
      function nextEmpty(from) {
        for (var i = from; i < slots.length; i++) if (!slots[i].getAttribute("data-chip-id")) return i;
        for (var j = 0; j < from; j++) if (!slots[j].getAttribute("data-chip-id")) return j;
        return Math.min(from, slots.length - 1);
      }

      slots.forEach(function (slot, idx) {
        slot.addEventListener("click", function () {
          if (slot.getAttribute("data-chip-id")) {
            slot.removeAttribute("data-chip-id");
            slot.innerHTML = "___";
            slot.classList.remove("is-filled", "is-right", "is-wrong");
          }
          activeIdx = idx;
          highlight();
        });
      });

      chips.forEach(function (chip) {
        chip.addEventListener("click", function () {
          var cid = chip.getAttribute("data-chip");
          if (slots.some(function (s) { return s.getAttribute("data-chip-id") === cid; })) return;
          var target = slots[activeIdx];
          if (!target) return;
          target.setAttribute("data-chip-id", cid);
          target.innerHTML = chip.innerHTML;
          target.classList.add("is-filled");
          target.classList.remove("is-right", "is-wrong");
          activeIdx = nextEmpty(activeIdx + 1);
          highlight();
        });
      });

      var resetBtn = box.querySelector("[data-tile-reset]");
      if (resetBtn) {
        resetBtn.addEventListener("click", function () {
          slots.forEach(function (s) {
            s.removeAttribute("data-chip-id");
            s.innerHTML = "___";
            s.classList.remove("is-filled", "is-right", "is-wrong");
          });
          if (fb) { fb.hidden = true; fb.textContent = ""; }
          activeIdx = 0;
          highlight();
        });
      }

      var checkBtn = box.querySelector("[data-tile-check]");
      if (checkBtn) {
        checkBtn.addEventListener("click", function () {
          var page = document.body.getAttribute("data-page") || "";
          var itemId = box.getAttribute("data-item") || "";
          var unfilled = slots.some(function (s) { return !s.getAttribute("data-chip-id"); });
          if (unfilled) {
            if (fb) { fb.hidden = false; fb.classList.remove("is-ok"); fb.textContent = "Fill every slot first."; }
            return;
          }
          var groups = {};
          slots.forEach(function (s) {
            var g = s.getAttribute("data-group");
            if (g) {
              groups[g] = groups[g] || { want: [], got: [], nodes: [] };
              groups[g].want.push(s.getAttribute("data-want"));
              groups[g].got.push(s.getAttribute("data-chip-id"));
              groups[g].nodes.push(s);
            }
          });
          var allOk = true;
          slots.forEach(function (s) {
            var g = s.getAttribute("data-group");
            if (g) return;
            var ok = s.getAttribute("data-chip-id") === s.getAttribute("data-want");
            s.classList.toggle("is-right", ok);
            s.classList.toggle("is-wrong", !ok);
            if (!ok) allOk = false;
          });
          Object.keys(groups).forEach(function (g) {
            var gr = groups[g];
            var wantSet = gr.want.slice().sort().join("|");
            var gotSet = gr.got.slice().sort().join("|");
            var ok = wantSet === gotSet;
            gr.nodes.forEach(function (n) {
              var inWant = gr.want.indexOf(n.getAttribute("data-chip-id")) !== -1;
              n.classList.toggle("is-right", ok || inWant);
              n.classList.toggle("is-wrong", !(ok || inWant));
            });
            if (!ok) allOk = false;
          });
          if (fb) {
            fb.hidden = false;
            fb.classList.toggle("is-ok", allOk);
            fb.textContent = allOk
              ? (box.getAttribute("data-ok") || "Exact match.")
              : (box.getAttribute("data-wrong") || "At least one dashed slot has an index or sign error — tap a dashed slot to clear it.");
            renderIn(fb);
          }
          if (allOk) clearWeak(page, itemId);
          else logWeak(page, itemId, "term-assembly error");
        });
      }
      highlight();
    });
  }

  /* 8. Red-Pen Bug-Hunt */
  function handleBugLine(btn) {
    var box = btn.closest(".bughunt");
    if (!box) return;
    var fb = box.querySelector(".bh-fb");
    var isBug = btn.hasAttribute("data-bug");
    var page = document.body.getAttribute("data-page") || "";
    var itemId = box.getAttribute("data-item") || "";
    if (isBug) {
      btn.classList.add("is-bug");
      if (fb) {
        fb.hidden = false;
        fb.textContent = "Bug caught — " + (btn.getAttribute("data-why") || "that line is wrong.");
        renderIn(fb);
      }
      if (!box.getAttribute("data-missed")) clearWeak(page, itemId);
    } else {
      btn.classList.add("is-clean");
      box.setAttribute("data-missed", "1");
      if (fb) {
        fb.hidden = false;
        fb.textContent = btn.getAttribute("data-why") || "That line is actually valid — keep auditing.";
        renderIn(fb);
      }
      logWeak(page, itemId, "bug-hunt false click");
    }
  }

  /* 9. 12-minute countdown timer for the 48-hour cold test */
  function initTimers() {
    document.querySelectorAll(".cold-timer").forEach(function (box) {
      var totalSec = parseInt(box.getAttribute("data-seconds") || "720", 10);
      var left = totalSec;
      var id = null;
      var clock = box.querySelector(".cold-clock");
      var startBtn = box.querySelector("[data-timer-start]");
      var resetBtn = box.querySelector("[data-timer-reset]");

      function paint() {
        var m = Math.floor(left / 60);
        var s = left % 60;
        if (clock) clock.textContent = (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
      }
      function stop() {
        if (id) { clearInterval(id); id = null; }
        if (startBtn) startBtn.textContent = left === 0 ? "Time's up" : "Start";
      }
      if (startBtn) {
        startBtn.addEventListener("click", function () {
          if (id) { stop(); return; }
          if (left <= 0) left = totalSec;
          startBtn.textContent = "Pause";
          id = setInterval(function () {
            left = Math.max(0, left - 1);
            paint();
            if (left === 0) stop();
          }, 1000);
        });
      }
      if (resetBtn) {
        resetBtn.addEventListener("click", function () { stop(); left = totalSec; paint(); });
      }
      paint();
    });
  }

  /* 10. Copy helper */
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

  /* 11. Read progress */
  function readSet() {
    try { return JSON.parse(store(READ_KEY) || "{}") || {}; } catch (e) { return {}; }
  }
  function paintRead() {
    var set = readSet();
    document.querySelectorAll("[data-lesson-read]").forEach(function (b) {
      var on = !!set[b.getAttribute("data-lesson-read")];
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
      b.textContent = on ? "Done ✓" : "Mark done";
    });
    document.querySelectorAll("[data-read-dot]").forEach(function (d) {
      var on = !!set[d.getAttribute("data-read-dot")];
      d.classList.toggle("is-read", on);
      d.setAttribute("aria-label", on ? "done" : "");
    });
  }

  /* 12. Global delegated clicks & Enter key */
  document.addEventListener("click", function (ev) {
    var t = ev.target.closest && ev.target.closest("#theme-toggle");
    if (t) {
      var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(next); store(THEME_KEY, next);
      return;
    }

    var openA4 = ev.target.closest && ev.target.closest("[data-open-a4]");
    if (openA4) {
      var dlg = document.getElementById("a4-drawer");
      if (dlg) {
        mountA4();
        if (typeof dlg.showModal === "function") dlg.showModal();
        else dlg.setAttribute("open", "");
      }
      return;
    }

    var closeA4 = ev.target.closest && ev.target.closest("[data-close-a4]");
    if (closeA4) {
      var d = document.getElementById("a4-drawer");
      if (d) { if (typeof d.close === "function") d.close(); else d.removeAttribute("open"); }
      return;
    }

    var numBtn = ev.target.closest && ev.target.closest(".num-check button");
    if (numBtn) { handleNumCheck(numBtn.closest(".num-check")); return; }

    var bhBtn = ev.target.closest && ev.target.closest(".bh-line");
    if (bhBtn) { handleBugLine(bhBtn); return; }

    var checkBtn = ev.target.closest && ev.target.closest(".check-opts button");
    if (checkBtn) {
      var box = checkBtn.closest("[data-check]") || checkBtn.closest(".check");
      if (!box) return;
      var all = box.querySelectorAll(".check-opts button");
      var i = Array.prototype.indexOf.call(all, checkBtn);
      var ok = isCorrect(checkBtn, box, i);
      Array.prototype.forEach.call(all, function (b) { b.classList.remove("is-active"); b.setAttribute("aria-pressed", "false"); });
      checkBtn.classList.add(ok ? "is-correct" : "is-wrong", "is-active");
      checkBtn.setAttribute("aria-pressed", "true");
      var fb = box.querySelector(".check-fb");
      if (fb) {
        fb.hidden = false;
        fb.textContent = checkBtn.getAttribute("data-feedback") || (ok ? "Yes." : "Not quite — try another.");
        fb.setAttribute("aria-live", "polite");
        renderIn(fb);
      }
      return;
    }

    var copyBtn = ev.target.closest && ev.target.closest("[data-copy-target]");
    if (copyBtn) {
      var target = document.getElementById(copyBtn.getAttribute("data-copy-target").replace(/^#/, ""));
      if (!target) return;
      var label = copyBtn.getAttribute("data-label") || copyBtn.textContent;
      copyBtn.setAttribute("data-label", label);
      copyText(target.textContent.trim()).then(
        function () { copyBtn.textContent = "Copied"; },
        function () { copyBtn.textContent = "Copy failed"; }
      ).then(function () { setTimeout(function () { copyBtn.textContent = label; }, 1600); });
      return;
    }

    var weakBtn = ev.target.closest && ev.target.closest("[data-copy-weak]");
    if (weakBtn) {
      var page = weakBtn.getAttribute("data-copy-weak");
      var items = (getWeak()[page]) || {};
      var keys = Object.keys(items);
      var text = "MA 3601 Examiner drill request — " + page + "\n" +
        (keys.length
          ? "Logged weak spots:\n" + keys.map(function (k) { return "- " + k + ": " + items[k]; }).join("\n")
          : "No weak spots logged yet — give me a cold unseen exam variant of " + page + ", one sub-part at a time.");
      var wLabel = weakBtn.getAttribute("data-label") || weakBtn.textContent;
      weakBtn.setAttribute("data-label", wLabel);
      copyText(text).then(
        function () { weakBtn.textContent = "Copied"; },
        function () { weakBtn.textContent = "Copy failed"; }
      ).then(function () { setTimeout(function () { weakBtn.textContent = wLabel; }, 1600); });
      return;
    }

    var readBtn = ev.target.closest && ev.target.closest("[data-lesson-read]");
    if (readBtn) {
      var set = readSet(), id = readBtn.getAttribute("data-lesson-read");
      if (set[id]) delete set[id]; else set[id] = Date.now();
      store(READ_KEY, JSON.stringify(set));
      paintRead();
    }
  });

  document.addEventListener("keydown", function (ev) {
    if (ev.key === "Enter" && ev.target && ev.target.closest && ev.target.closest(".num-check")) {
      ev.preventDefault();
      handleNumCheck(ev.target.closest(".num-check"));
    }
  });

  /* Click backdrop to close A4 dialog */
  document.addEventListener("click", function (ev) {
    var dlg = ev.target;
    if (dlg && dlg.id === "a4-drawer" && ev.target === dlg) {
      if (typeof dlg.close === "function") dlg.close(); else dlg.removeAttribute("open");
    }
  });

  function init() {
    mountA4();
    renderMath();
    initTileChecks();
    initTimers();
    paintRead();
    paintWeak();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
  window.addEventListener("load", function () { mountA4(); renderMath(); });
  window.addEventListener("storage", function (e) {
    if (e.key === READ_KEY) paintRead();
    if (e.key === WEAK_KEY) paintWeak();
  });
})();
