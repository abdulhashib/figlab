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

  initMobileMenu();
  initAiToggle();
  initProcessShelves();
})();
