/**
 * animations.js — animation setup, scroll effects and triggers
 *
 * Scroll reveal: add data-animate="fade-up" (or fade-down, fade-left,
 * fade-right, zoom-in) to any element. Optional data-animate-delay="200"
 * (milliseconds). Add data-animate-repeat to animate again each time the
 * element re-enters the viewport. The visual states live in main.css.
 *
 * Respects the visitor's "reduce motion" setting.
 */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var elements = document.querySelectorAll("[data-animate]");

  // Without IntersectionObserver, or with reduced motion, leave everything visible.
  if (!elements.length || reduceMotion || !("IntersectionObserver" in window)) return;

  // Turns on the hidden starting states in main.css (content stays visible if JS fails).
  document.documentElement.classList.add("js-animate");

  elements.forEach(function (el) {
    var delay = el.getAttribute("data-animate-delay");
    if (delay) el.style.setProperty("--animate-delay", parseInt(delay, 10) + "ms");
  });

  var observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        var el = entry.target;
        var repeat = el.hasAttribute("data-animate-repeat");

        if (entry.isIntersecting) {
          el.classList.add("is-visible");
          if (!repeat) observer.unobserve(el);
        } else if (repeat) {
          el.classList.remove("is-visible");
        }
      });
    },
    { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
  );

  elements.forEach(function (el) {
    observer.observe(el);
  });

  /* Header shadow on scroll ---------------------------------------------- */
  var header = document.querySelector(".site-header");
  if (header) {
    var onScroll = function () {
      header.classList.toggle("is-scrolled", window.scrollY > 8);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }
})();
