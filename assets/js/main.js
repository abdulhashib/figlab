/**
 * main.js — general website behavior
 * Navigation, mobile menu, tabs, accordions and small helpers.
 * Plain JavaScript, no dependencies. Loaded with `defer`, so the DOM is ready.
 */
(function () {
  "use strict";

  /* Mobile menu ----------------------------------------------------------- */
  function initMobileMenu() {
    var toggle = document.querySelector(".nav-toggle");
    var nav = document.getElementById("site-nav");
    if (!toggle || !nav) return;

    function setOpen(open) {
      toggle.setAttribute("aria-expanded", String(open));
      nav.classList.toggle("is-open", open);
    }

    toggle.addEventListener("click", function () {
      setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });

    // Close on Escape
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && nav.classList.contains("is-open")) {
        setOpen(false);
        toggle.focus();
      }
    });

    // Close when a link is chosen
    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) setOpen(false);
    });

    // Reset when resizing back to desktop
    window.matchMedia("(min-width: 721px)").addEventListener("change", function (mq) {
      if (mq.matches) setOpen(false);
    });
  }

  /* Tabs ------------------------------------------------------------------
     Markup: [data-tabs] > [role=tablist] > [role=tab][aria-controls]
             plus [role=tabpanel] elements with matching ids. */
  function initTabs() {
    document.querySelectorAll("[data-tabs]").forEach(function (container) {
      var tabs = Array.prototype.slice.call(container.querySelectorAll('[role="tab"]'));

      function select(tab) {
        tabs.forEach(function (t) {
          var selected = t === tab;
          t.setAttribute("aria-selected", String(selected));
          t.tabIndex = selected ? 0 : -1;
          var panel = document.getElementById(t.getAttribute("aria-controls"));
          if (panel) panel.hidden = !selected;
        });
      }

      tabs.forEach(function (tab, index) {
        tab.addEventListener("click", function () {
          select(tab);
        });

        // Arrow keys move between tabs
        tab.addEventListener("keydown", function (event) {
          var next = null;
          if (event.key === "ArrowRight") next = tabs[(index + 1) % tabs.length];
          if (event.key === "ArrowLeft") next = tabs[(index - 1 + tabs.length) % tabs.length];
          if (event.key === "Home") next = tabs[0];
          if (event.key === "End") next = tabs[tabs.length - 1];
          if (next) {
            event.preventDefault();
            select(next);
            next.focus();
          }
        });
      });
    });
  }

  /* Accordions ------------------------------------------------------------
     Markup: [data-accordion] .accordion-trigger[aria-controls]
     Add data-accordion="single" to keep only one item open at a time. */
  function initAccordions() {
    document.querySelectorAll("[data-accordion]").forEach(function (accordion) {
      var single = accordion.getAttribute("data-accordion") === "single";
      var triggers = accordion.querySelectorAll(".accordion-trigger");

      triggers.forEach(function (trigger) {
        trigger.addEventListener("click", function () {
          var open = trigger.getAttribute("aria-expanded") !== "true";

          if (single && open) {
            triggers.forEach(function (other) {
              if (other !== trigger) toggleItem(other, false);
            });
          }
          toggleItem(trigger, open);
        });
      });
    });

    function toggleItem(trigger, open) {
      trigger.setAttribute("aria-expanded", String(open));
      var panel = document.getElementById(trigger.getAttribute("aria-controls"));
      if (panel) panel.hidden = !open;
    }
  }

  /* Footer year ----------------------------------------------------------- */
  function initYear() {
    document.querySelectorAll("[data-year]").forEach(function (el) {
      el.textContent = new Date().getFullYear();
    });
  }

  initMobileMenu();
  initTabs();
  initAccordions();
  initYear();
})();
