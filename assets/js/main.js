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

  /* Process ----------------------------------------------------------------
     Five tabs (click, ←/→, Home/End) choose the step. data-step on the
     section moves the picture (main.css). The section sends
     "figlab:process-change" with detail.byUser, and shows the next step when
     animations.js sends "figlab:process-next". */
  function initProcess() {
    var section = document.querySelector("[data-process]");
    if (!section) return;
    var tabs = Array.prototype.slice.call(section.querySelectorAll('[role="tab"]'));
    var panels = tabs.map(function (tab) { return document.getElementById(tab.getAttribute("aria-controls")); });
    if (!tabs.length || panels.indexOf(null) !== -1) return;
    var active = 0;

    function select(index, byUser) {
      active = index;
      tabs.forEach(function (tab, i) {
        var on = i === index;
        tab.setAttribute("aria-selected", String(on));
        tab.tabIndex = on ? 0 : -1;
        tab.classList.toggle("is-done", i < index);
        panels[i].classList.toggle("is-active", on);
        panels[i].inert = !on;
      });
      section.setAttribute("data-step", String(index + 1));
      section.dispatchEvent(new CustomEvent("figlab:process-change", { detail: { byUser: byUser } }));
    }

    tabs.forEach(function (tab, i) {
      tab.addEventListener("click", function () { select(i, true); });
    });

    section.querySelector('[role="tablist"]').addEventListener("keydown", function (event) {
      var next = null;
      if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (active + 1) % tabs.length;
      if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (active - 1 + tabs.length) % tabs.length;
      if (event.key === "Home") next = 0;
      if (event.key === "End") next = tabs.length - 1;
      if (next === null) return;
      event.preventDefault();
      select(next, true);
      tabs[next].focus({ preventScroll: true });
    });

    section.addEventListener("figlab:process-next", function () {
      select((active + 1) % tabs.length, false);
    });

    section.classList.add("is-enhanced");
    select(0, false);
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

  /* Team portrait strip ----------------------------------------------------
     Turns the list of people into a row of slim portraits (.is-strip). The
     active portrait opens; its name, role, LinkedIn link and number show
     below. Desktop: hover, click or arrow keys. Tablet and phones: the row
     scrolls sideways, so only a tap opens a portrait, which then moves to
     the middle. animations.js asks for the next person by firing
     "figlab:team-next" on the section, and hears "figlab:team-change". */
  function initTeam() {
    var section = document.querySelector("[data-team]");
    if (!section) return;
    var strip = section.querySelector(".team__strip");
    var meta = section.querySelector(".team__meta");
    var rows = Array.prototype.slice.call(section.querySelectorAll(".team-row"));
    if (!strip || !meta || !rows.length) return;
    var buttons = rows.map(function (row) { return row.querySelector(".team-row__button"); });
    var nameEl = meta.querySelector(".team__name");
    var roleEl = meta.querySelector(".team__role");
    var proofEl = meta.querySelector(".team__proof");
    var numEl = meta.querySelector(".team__num");
    var linkEl = meta.querySelector(".team__linkedin");
    var desktop = window.matchMedia("(min-width: 1280px)");
    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    var current = -1;

    // Scrolling row: bring the open portrait to the middle. Worked out from
    // the closed sizes because the widths are still animating.
    function centre(index, smooth) {
      if (desktop.matches) return;
      var css = getComputedStyle(strip);
      var closed = parseFloat(getComputedStyle(rows[index]).getPropertyValue("--strip-closed")) || 52;
      var open = strip.clientHeight * 0.8;
      var left = parseFloat(css.paddingLeft) + index * (closed + parseFloat(css.columnGap));
      strip.scrollTo({
        left: left - (strip.clientWidth - open) / 2,
        behavior: smooth && !reduceMotion.matches ? "smooth" : "auto"
      });
    }

    function show(index, animate) {
      if (index === current) return;
      current = index;
      rows.forEach(function (row, i) {
        row.classList.toggle("is-active", i === index);
        if (i === index) buttons[i].setAttribute("aria-current", "true");
        else buttons[i].removeAttribute("aria-current");
      });

      var row = rows[index];
      var link = row.querySelector(".team-row__linkedin");
      nameEl.textContent = row.querySelector(".team-row__name").textContent;
      roleEl.textContent = row.querySelector(".team-row__role").textContent;
      var proof = row.querySelector(".team-row__proof");
      proofEl.textContent = proof ? proof.textContent : "";
      numEl.textContent = (index < 9 ? "0" : "") + (index + 1);
      linkEl.hidden = !link;
      if (link) {
        linkEl.href = link.href;
        linkEl.setAttribute("aria-label", link.getAttribute("aria-label"));
      }

      meta.classList.remove("is-rolling");
      if (animate) {
        void meta.offsetWidth;   // restart the CSS animation
        meta.classList.add("is-rolling");
      }
      centre(index, animate);
      section.dispatchEvent(new CustomEvent("figlab:team-change"));
    }

    buttons.forEach(function (button, i) {
      button.addEventListener("click", function () { show(i, true); });
      button.addEventListener("pointerenter", function (event) {
        if (desktop.matches && event.pointerType === "mouse") show(i, true);
      });
      button.addEventListener("keydown", function (event) {
        var step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
        if (!step) return;
        event.preventDefault();
        var next = (i + step + rows.length) % rows.length;
        buttons[next].focus({ preventScroll: true });
        show(next, true);
      });
    });

    section.addEventListener("figlab:team-next", function () {
      show((current + 1) % rows.length, true);
    });
    desktop.addEventListener("change", function () { centre(current, false); });

    section.classList.add("is-strip");
    meta.hidden = false;
    show(0, false);
  }

  /* Selected work: one project at a time. The small pictures and the dots are
     made from the slides, so a new project only needs a new <li>. Click, arrow
     keys, Home/End or a sideways swipe choose a project; animations.js plays
     them one after another. */
  function initWork() {
    var section = document.querySelector("[data-work]");
    if (!section) return;
    var list = section.querySelector(".work__slides");
    var thumbs = section.querySelector(".work__thumbs");
    var dots = section.querySelector(".work__dots");
    var slides = Array.prototype.slice.call(section.querySelectorAll(".work-slide"));
    if (slides.length < 2) return;
    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    var current = -1;

    var buttons = slides.map(function (slide, i) {
      var button = document.createElement("button");
      var picture = slide.querySelector("picture").cloneNode(true);
      picture.removeAttribute("class");
      picture.querySelectorAll("[sizes]").forEach(function (el) { el.setAttribute("sizes", "152px"); });
      picture.querySelector("img").alt = "";
      button.type = "button";
      button.className = "work-thumb";
      button.setAttribute("aria-label", slide.querySelector(".work-slide__name").textContent);
      button.appendChild(picture);
      button.addEventListener("click", function () { show(i, true); });
      thumbs.appendChild(button);

      var dot = document.createElement("span");
      dot.className = "work__dot";
      dots.appendChild(dot);
      return button;
    });

    function show(index, byUser) {
      index = (index + slides.length) % slides.length;
      if (index !== current) {
        var last = current;
        current = index;
        slides.forEach(function (slide, i) {
          slide.classList.toggle("is-active", i === index);
          slide.classList.toggle("is-leaving", i === last);
          slide.inert = i !== index;
          dots.children[i].classList.toggle("is-active", i === index);
          if (i === index) buttons[i].setAttribute("aria-current", "true");
          else buttons[i].removeAttribute("aria-current");
        });
        // From the last project on to the first still counts as forward
        var wraps = !byUser && index === 0;
        section.classList.toggle("is-back", index < last && !wraps);
        section.classList.toggle("is-moving", last !== -1 && !reduceMotion.matches);

        // Keep the chosen small picture in view (scrolls only the column/row)
        var button = buttons[index];
        thumbs.scrollTo({
          top: button.offsetTop - (thumbs.clientHeight - button.offsetHeight) / 2,
          left: button.offsetLeft - (thumbs.clientWidth - button.offsetWidth) / 2,
          behavior: last === -1 || reduceMotion.matches ? "auto" : "smooth"
        });
      }
      section.dispatchEvent(new CustomEvent("figlab:work-change", { detail: { byUser: byUser } }));
    }

    thumbs.addEventListener("keydown", function (event) {
      var next = {
        ArrowDown: current + 1, ArrowRight: current + 1,
        ArrowUp: current - 1, ArrowLeft: current - 1,
        Home: 0, End: slides.length - 1
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      show(next, true);
      buttons[current].focus({ preventScroll: true });
    });

    // Swipe the big picture sideways
    var startX = null, startY = 0;
    list.addEventListener("touchstart", function (event) {
      startX = event.touches.length === 1 ? event.touches[0].clientX : null;
      startY = event.touches[0].clientY;
    }, { passive: true });
    list.addEventListener("touchend", function (event) {
      if (startX === null) return;
      var dx = event.changedTouches[0].clientX - startX;
      var dy = event.changedTouches[0].clientY - startY;
      startX = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) show(current + (dx < 0 ? 1 : -1), true);
    }, { passive: true });

    section.addEventListener("figlab:work-next", function () { show(current + 1, false); });

    thumbs.hidden = false;
    section.classList.add("is-enhanced");
    show(0, false);
  }

  initMobileMenu();
  initAiToggle();
  initProcess();
  initServices();
  initWork();
  initTechFilter();
  initTeam();
})();
