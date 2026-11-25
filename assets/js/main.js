/**
 * main.js — navigation and general interactions
 * - Mobile menu (below 1280px)
 * - AI toggle switch in the hero
 * Plain JavaScript, no dependencies. Loaded with `defer`.
 */
(function () {
  "use strict";

  // Must match the navigation breakpoint in main.css (max-width: 1279px)
  var DESKTOP_NAV = window.matchMedia("(min-width: 1280px)");

  /* Mobile menu ----------------------------------------------------------- */
  function initMobileMenu() {
    var toggle = document.querySelector(".nav-toggle");
    var nav = document.getElementById("site-nav");
    if (!toggle || !nav) return;

    function isOpen() {
      return toggle.getAttribute("aria-expanded") === "true";
    }

    function setOpen(open) {
      toggle.setAttribute("aria-expanded", String(open));
      nav.classList.toggle("is-open", open);
    }

    toggle.addEventListener("click", function () {
      setOpen(!isOpen());
      if (isOpen()) {
        var firstLink = nav.querySelector("a");
        if (firstLink) firstLink.focus();
      }
    });

    // Escape closes the menu and returns focus to the button
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && isOpen()) {
        setOpen(false);
        toggle.focus();
      }
    });

    // Choosing a link closes the menu
    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) setOpen(false);
    });

    // Clicking outside the header closes the menu
    document.addEventListener("click", function (event) {
      if (isOpen() && !event.target.closest(".site-header")) setOpen(false);
    });

    // Reset when the window grows to the desktop layout
    DESKTOP_NAV.addEventListener("change", function (mq) {
      if (mq.matches) setOpen(false);
    });
  }

  /* AI toggle -------------------------------------------------------------
     A role="switch" button. It flips aria-checked and announces the change
     with a "figlab:ai-toggle" event that animations.js listens for.
     The switch keeps working even if the animation script does not load. */
  function initAiToggle() {
    var toggle = document.getElementById("aiToggle");
    if (!toggle) return;

    toggle.addEventListener("click", function () {
      var on = toggle.getAttribute("aria-checked") !== "true";
      toggle.setAttribute("aria-checked", String(on));
      document.dispatchEvent(new CustomEvent("figlab:ai-toggle", { detail: { on: on } }));
    });
  }

  /* Process shelf ---------------------------------------------------------
     Five steps, one open at a time (Figma "Process shelf"). Each step has a
     toggle button (aria-expanded) and a panel (role="region"). Closed panels
     are made inert so their text is skipped by screen readers and Tab.
     .is-enhanced switches the CSS from the no-JS list to the shelf, and
     data-open on the shelf drives the progress line. */
  function initProcessShelves() {
    document.querySelectorAll("[data-process-shelf]").forEach(function (shelf) {
      var steps = Array.prototype.slice.call(shelf.querySelectorAll(".process-step"));
      if (!steps.length) return;

      function open(index) {
        steps.forEach(function (step, i) {
          var isOpen = i === index;
          var toggle = step.querySelector(".process-step__toggle");
          var body = step.querySelector(".process-step__body");
          step.classList.toggle("is-open", isOpen);
          if (toggle) toggle.setAttribute("aria-expanded", String(isOpen));
          if (body) {
            body.inert = !isOpen;
            if (isOpen) body.removeAttribute("aria-hidden");
            else body.setAttribute("aria-hidden", "true");
          }
        });
        shelf.setAttribute("data-open", String(index + 1));
      }

      steps.forEach(function (step, i) {
        var toggle = step.querySelector(".process-step__toggle");
        if (!toggle) return;
        toggle.addEventListener("click", function () {
          if (step.classList.contains("is-open")) return;
          open(i);
          // On desktop the clicked bar disappears into the open panel, so move
          // keyboard focus there instead of losing it
          if (DESKTOP_NAV.matches) {
            var body = step.querySelector(".process-step__body");
            if (body) {
              body.setAttribute("tabindex", "-1");
              body.focus({ preventScroll: true });
            }
          }
        });
      });

      var initial = steps.findIndex(function (s) { return s.classList.contains("is-open"); });
      open(initial === -1 ? 0 : initial);
      shelf.classList.add("is-enhanced");
    });
  }

  /* Services ---------------------------------------------------------------
     Vertical tabs (Figma "Services (full screen)"): click a name or use
     ↑/↓/Home/End to switch. On desktop the section is pinned (CSS sticky)
     and the scroll position inside it picks the service; clicking a name
     scrolls to that service's spot so scroll and tabs stay in sync.
     Hidden panels are inert so their buttons are skipped by Tab. */
  function initServices() {
    var section = document.querySelector("[data-services]");
    if (!section) return;
    // The stage (names, text, photo) pins inside the track; the heading above
    // scrolls normally
    var pin = section.querySelector(".services__stage");
    var track = section.querySelector(".services__track");
    if (!pin || !track) return;
    var tabs = Array.prototype.slice.call(section.querySelectorAll('[role="tab"]'));
    var panels = tabs.map(function (tab) { return document.getElementById(tab.getAttribute("aria-controls")); });
    if (!tabs.length || panels.indexOf(null) !== -1) return;

    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    var active = -1;

    function select(index, moveFocus) {
      if (index === active) return;
      active = index;
      tabs.forEach(function (tab, i) {
        var on = i === index;
        tab.setAttribute("aria-selected", String(on));
        tab.tabIndex = on ? 0 : -1;
        panels[i].classList.toggle("is-active", on);
        panels[i].inert = !on;
      });
      if (moveFocus) tabs[index].focus({ preventScroll: true });
    }

    function isPinned() {
      return DESKTOP_NAV.matches && pin && getComputedStyle(pin).position === "sticky";
    }

    // How far through the pinned stretch the page has scrolled (0–1)
    function pinMetrics() {
      var rect = track.getBoundingClientRect();
      var pinHeight = pin.offsetHeight;
      var topOffset = Math.min(0, window.innerHeight - pinHeight);
      var distance = Math.max(1, track.offsetHeight - pinHeight);
      return { rect: rect, topOffset: topOffset, distance: distance };
    }

    function syncToScroll() {
      if (!isPinned()) return;
      var m = pinMetrics();
      var progress = Math.max(0, Math.min(0.999, (m.topOffset - m.rect.top) / m.distance));
      select(Math.floor(progress * tabs.length), false);
    }

    function go(index, moveFocus) {
      if (isPinned()) {
        var m = pinMetrics();
        var trackTop = window.scrollY + m.rect.top;
        var target = trackTop - m.topOffset + ((index + 0.5) / tabs.length) * m.distance;
        window.scrollTo({ top: target, behavior: reduceMotion.matches ? "auto" : "smooth" });
      }
      select(index, moveFocus);
    }

    tabs.forEach(function (tab, i) {
      tab.addEventListener("click", function () { go(i, false); });
    });

    section.querySelector('[role="tablist"]').addEventListener("keydown", function (event) {
      var next = null;
      if (event.key === "ArrowDown" || event.key === "ArrowRight") next = (active + 1) % tabs.length;
      if (event.key === "ArrowUp" || event.key === "ArrowLeft") next = (active - 1 + tabs.length) % tabs.length;
      if (event.key === "Home") next = 0;
      if (event.key === "End") next = tabs.length - 1;
      if (next === null) return;
      event.preventDefault();
      go(next, true);
    });

    // The pinned panel is at least one screen tall (100dvh), or as tall as
    // the tallest service. CSS needs that height for the sticky offset and
    // the scroll length, so measure it and hand it over.
    function measurePin() {
      if (!pin) return;
      section.style.setProperty("--services-pin-height", pin.offsetHeight + "px");
    }

    // Cheap (a couple of measurements), so it runs on every scroll event
    window.addEventListener("scroll", syncToScroll, { passive: true });
    window.addEventListener("resize", function () { measurePin(); syncToScroll(); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measurePin);
    // Re-measure whenever the panel's size changes (fonts, images, text wrap)
    if ("ResizeObserver" in window && pin) {
      new ResizeObserver(function () { measurePin(); syncToScroll(); }).observe(pin);
    }

    var initial = tabs.findIndex(function (t) { return t.getAttribute("aria-selected") === "true"; });
    select(initial === -1 ? 0 : initial, false);
    section.classList.add("is-enhanced");
    measurePin();
    syncToScroll();
  }

  /* Technology filter ------------------------------------------------------
     Category chips (Figma "Filter chip"): the chosen group's tiles light up
     in their brand colours, the rest dim, and the status line lists them.
     The chips are hidden in the HTML and shown here, since they need JS.
     The field's data-active-group tells animations.js to pause its idle
     spotlight while a group is chosen. */
  function initTechFilter() {
    var section = document.querySelector("[data-tech]");
    if (!section) return;
    var chipsWrap = section.querySelector(".tech__filters");
    var field = section.querySelector("[data-tech-field]");
    var status = section.querySelector(".tech__status");
    if (!chipsWrap || !field) return;
    var chips = Array.prototype.slice.call(chipsWrap.querySelectorAll(".filter-chip"));
    var tiles = Array.prototype.slice.call(field.querySelectorAll(".tech-tile[data-group]"));
    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    function namesIn(group) {
      return tiles.filter(function (t) { return t.getAttribute("data-group") === String(group); })
        .map(function (t) { var n = t.querySelector(".tech-tile__name"); return n ? n.textContent : ""; });
    }

    function choose(chip) {
      var group = +chip.getAttribute("data-group");
      chips.forEach(function (c) { c.setAttribute("aria-pressed", String(c === chip)); });
      field.setAttribute("data-active-group", String(group));
      document.dispatchEvent(new CustomEvent("figlab:tech-filter", { detail: { group: group } }));

      var k = 0;
      tiles.forEach(function (t) {
        var on = group >= 0 && +t.getAttribute("data-group") === group;
        t.classList.remove("is-pop", "is-spot");
        t.classList.toggle("is-dim", group >= 0 && !on);
        t.classList.toggle("is-lit", on);
        if (on && !reduceMotion.matches) {
          // a little pop, one tile after another
          t.style.setProperty("--pop-delay", (k++ * 55) + "ms");
          void t.offsetWidth;
          t.classList.add("is-pop");
        }
      });

      if (status) {
        var label = chip.querySelector(".filter-chip__label");
        status.textContent = group < 0
          ? tiles.length + " tools across " + (chips.length - 1) + " groups"
          : (label ? label.textContent : "") + " · " + namesIn(group).join(", ");
      }
    }

    chips.forEach(function (chip) {
      chip.addEventListener("click", function () { choose(chip); });
    });
    field.setAttribute("data-active-group", "-1");
    chipsWrap.hidden = false;
  }

  /* Team index -------------------------------------------------------------
     Figma "Team index" with the motion from team-sticky-index.html.
     Tablet and desktop (>= 768, .is-index): the title and portrait stay put
     (CSS sticky) while the names scroll; the name crossing 55% of the screen
     becomes active. Clicking a name (or ↑/↓ on a focused name) shows that
     person. Each change adds a photo layer that wipes in from below when
     moving down the list, from above when moving up, and the name, role and
     counter roll in with it (keyframes in main.css). Only the last 3 layers
     are kept. With reduced motion the change is instant.
     Phones and no JavaScript: plain rows, each with its own photo. */
  function initTeam() {
    var section = document.querySelector("[data-team]");
    if (!section) return;
    var rows = Array.prototype.slice.call(section.querySelectorAll(".team-row"));
    var frame = section.querySelector(".team__frame");
    var meta = section.querySelector(".team__meta");
    if (!rows.length || !frame || !meta) return;
    var nameEl = meta.querySelector(".team__name");
    var roleEl = meta.querySelector(".team__role");
    var numEl = meta.querySelector(".team__num");
    var indexQuery = window.matchMedia("(min-width: 768px)");
    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    var current = -1;
    var indexMode = false;

    function pad(n) { return (n < 10 ? "0" : "") + n; }

    function restart(el, className) {
      el.classList.remove("is-up", "is-down", "is-from-below", "is-from-above");
      void el.offsetWidth;   // restart the CSS animation
      el.classList.add(className);
    }

    // Big portrait layer: a copy of the row's photo, asking for a larger file
    function makeLayer(row) {
      var layer = document.createElement("div");
      layer.className = "team-layer";
      var photo = row.querySelector(".team-photo").cloneNode(true);
      photo.querySelectorAll("source, img").forEach(function (el) {
        el.setAttribute("sizes", "(min-width: 1280px) 28vw, 45vw");
        if (el.tagName === "IMG") { el.loading = "eager"; el.alt = ""; }
      });
      layer.appendChild(photo);
      return layer;
    }

    function show(index, animate) {
      if (index === current) return;
      var down = index > current;
      current = index;

      rows.forEach(function (row, i) {
        var on = i === index;
        row.classList.toggle("is-active", on);
        var button = row.querySelector(".team-row__button");
        if (on) button.setAttribute("aria-current", "true");
        else button.removeAttribute("aria-current");
      });
      if (!indexMode) return;

      var row = rows[index];
      var layer = makeLayer(row);
      frame.appendChild(layer);
      while (frame.children.length > 3) frame.removeChild(frame.firstChild);

      nameEl.textContent = row.querySelector(".team-row__name").textContent;
      roleEl.textContent = row.querySelector(".team-row__role").textContent;
      numEl.textContent = pad(index + 1);

      if (animate && !reduceMotion.matches) {
        restart(layer, down ? "is-from-below" : "is-from-above");
        restart(meta, down ? "is-down" : "is-up");
      }
    }

    // The row under the line at 55% of the screen is the active one
    function syncToScroll() {
      if (!indexMode) return;
      var line = window.innerHeight * 0.55;
      var first = rows[0].getBoundingClientRect();
      var last = rows[rows.length - 1].getBoundingClientRect();
      if (last.bottom < 0 || first.top > window.innerHeight) return;   // section not on screen
      var pick = line < first.top ? 0 : rows.length - 1;
      for (var i = 0; i < rows.length; i++) {
        var r = rows[i].getBoundingClientRect();
        if (r.top <= line && r.bottom > line) { pick = i; break; }
      }
      show(pick, true);
    }

    function applyMode() {
      indexMode = indexQuery.matches;
      section.classList.toggle("is-index", indexMode);
      if (indexMode) {
        var keep = current < 0 ? 0 : current;
        current = -1;
        frame.textContent = "";
        show(keep, false);
        syncToScroll();
      }
    }

    rows.forEach(function (row, i) {
      var button = row.querySelector(".team-row__button");
      button.addEventListener("click", function () { show(i, true); });
      button.addEventListener("keydown", function (event) {
        var next = event.key === "ArrowDown" ? i + 1 : event.key === "ArrowUp" ? i - 1 : -1;
        if (next < 0 || next >= rows.length) return;
        event.preventDefault();
        rows[next].querySelector(".team-row__button").focus();
        show(next, true);
      });
    });

    window.addEventListener("scroll", syncToScroll, { passive: true });
    window.addEventListener("resize", syncToScroll);
    indexQuery.addEventListener("change", applyMode);
    applyMode();
    if (current < 0) show(0, false);
  }

  initMobileMenu();
  initAiToggle();
  initProcessShelves();
  initServices();
  initTechFilter();
  initTeam();
})();
