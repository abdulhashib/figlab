/**
 * animations.js — JavaScript animation setup
 * 1. Client logo marquee
 * 2. Hero architecture diagram
 */

/* ==========================================================================
   1. Client logo marquee
   Copies the logo list until the row is long enough to loop without a gap,
   then lets CSS (@keyframes clients-scroll in main.css) move it by exactly
   one list's width. Copies are hidden from screen readers. Skipped when the
   visitor prefers reduced motion; the row then stays still and scrollable.
   ========================================================================== */
(function () {
  "use strict";

  var section = document.querySelector(".clients");
  if (!section) return;
  var viewport = section.querySelector(".clients__viewport");
  var track = section.querySelector(".clients__track");
  var list = section.querySelector(".clients__list");
  if (!viewport || !track || !list) return;

  var motion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function makeCopy() {
    var copy = list.cloneNode(true);
    copy.setAttribute("aria-hidden", "true");
    copy.classList.add("clients__list--copy");
    copy.querySelectorAll("img").forEach(function (img) { img.alt = ""; });
    return copy;
  }

  function setup() {
    // Start fresh: remove earlier copies
    track.querySelectorAll(".clients__list--copy").forEach(function (c) { c.remove(); });

    if (motion.matches) {
      section.classList.remove("is-marquee");
      return;
    }

    var listWidth = list.getBoundingClientRect().width;
    if (!listWidth) return;

    // Enough copies that one list width of movement never shows a gap
    var needed = Math.ceil(viewport.clientWidth / listWidth) + 1;
    for (var i = 0; i < needed; i++) track.appendChild(makeCopy());

    section.style.setProperty("--clients-shift", listWidth + "px");
    section.classList.add("is-marquee");
  }

  setup();

  var resizeTimer = 0;
  window.addEventListener("resize", function () {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(setup, 150);
  });
  if (motion.addEventListener) motion.addEventListener("change", setup);
})();

/* ==========================================================================
   2. Hero architecture diagram
 *
 * Ported from "Developer HTML/hero-animation.html" (Figlab hero diagram,
 * Option A). Same drawing, data and timings, but without GSAP: a small
 * tween helper below replaces the GSAP timeline, the AI-switch tween and
 * the ScrollTrigger scrub, so the page has no external dependencies.
 *
 * - Boot: grid spreads out, core layers stack, routes draw, services rise,
 *   labels fade in (~2.3 s).
 * - Traffic: each packet is one request: API -> core -> Auth -> (AI) ->
 *   Cache or DB -> core -> API. Spawns every 1.3-2.2 s, max 3 in flight;
 *   ~35% also queue a background job. The log line reads each one out.
 * - The AI switch (main.js fires "figlab:ai-toggle") turns the AI service
 *   on/off over 0.8 s; requests skip AI when it is off.
 * - Hover a block or a legend chip to light its route and show what it does;
 *   slight pointer parallax.
 * - Scrolling the hero away spreads the core layers apart.
 * - Pauses off-screen and in hidden tabs. With prefers-reduced-motion it
 *   draws the finished diagram with no traffic.
 *
 * Layout comes from CSS (.tech-anim): --diagram-rows and --diagram-origin-y.
 * Ids used: techAnim, techAnimLegend, techAnimLog, aiToggle, hero.
 */
(function () {
  "use strict";

  var root = document.getElementById("techAnim");
  if (!root) return;
  var cv = root.querySelector("canvas");
  var ctx = cv && cv.getContext ? cv.getContext("2d") : null;
  if (!ctx) return;

  var REDUCE = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var logEl = document.getElementById("techAnimLog");
  var legendEl = document.getElementById("techAnimLegend");
  var aiSwitch = document.getElementById("aiToggle");
  var heroEl = document.getElementById("hero");

  /* ---- Easing (same curves as the GSAP names used in the original) ---- */
  var EASE = {
    linear: function (t) { return t; },
    "power2.out": function (t) { return 1 - Math.pow(1 - t, 3); },
    "power2.inOut": function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; },
    "power3.inOut": function (t) { return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2; },
    "expo.out": function (t) { return t === 1 ? 1 : 1 - Math.pow(2, -10 * t); },
    "back.out": function (t) { var c1 = 1.7, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
  };

  /* ---- Minimal tween engine ----
     tween(targets, { prop: value }, { duration, ease, delay, stagger })
     Tweens run on their own requestAnimationFrame loop so the AI switch
     still animates while the diagram's main loop is paused. */
  var tweens = [];
  var tweenRaf = 0;

  function tween(targets, props, opts) {
    var list = Array.isArray(targets) ? targets : [targets];
    var now = performance.now();
    list.forEach(function (target, i) {
      // A new tween on the same property replaces the running one
      tweens = tweens.filter(function (tw) {
        return !(tw.target === target && Object.keys(props).some(function (k) { return k in tw.from; }));
      });
      var from = {};
      Object.keys(props).forEach(function (k) { from[k] = target[k]; });
      tweens.push({
        target: target,
        from: from,
        to: props,
        start: now + ((opts.delay || 0) + (opts.stagger || 0) * i) * 1000,
        duration: (opts.duration || 0.5) * 1000,
        ease: EASE[opts.ease] || EASE.linear
      });
    });
    if (!tweenRaf) tweenRaf = requestAnimationFrame(runTweens);
  }

  function runTweens(now) {
    tweens = tweens.filter(function (tw) {
      if (now < tw.start) return true;
      var p = Math.min(1, (now - tw.start) / tw.duration);
      var e = tw.ease(p);
      Object.keys(tw.to).forEach(function (k) {
        tw.target[k] = tw.from[k] + (tw.to[k] - tw.from[k]) * e;
      });
      return p < 1;
    });
    if (!running) draw();
    tweenRaf = tweens.length ? requestAnimationFrame(runTweens) : 0;
  }

  // Run fn after `delay` seconds (used for the boot sequence log lines)
  function later(delay, fn) {
    window.setTimeout(fn, delay * 1000);
  }

  /* ---- Scene data + request engine. Edit NODES to rename or move services. ---- */
  var NODES = [
    { id: "api",   label: "API",      x: -3.4, y:  0.4, h: 0.55, info: "Endpoints for web & mobile" },
    { id: "auth",  label: "AUTH",     x: -0.6, y: -3.6, h: 0.80, info: "Sign-in, roles, permissions" },
    { id: "ai",    label: "AI",       x:  3.0, y: -2.6, h: 0.70, info: "RAG, agents, automation", ai: true },
    { id: "queue", label: "QUEUE",    x:  3.6, y:  0.8, h: 0.60, info: "Background jobs" },
    { id: "db",    label: "DATABASE", x:  0.4, y:  4.0, h: 1.00, info: "MySQL · PostgreSQL" },
    { id: "cache", label: "CACHE",    x: -2.6, y:  3.0, h: 0.45, info: "Redis" }
  ];
  var IDX = {};
  NODES.forEach(function (n, i) { IDX[n.id] = i; });
  var CORE_R = 1.0; // packets start and stop at the core's edge

  function makePaths() {
    return NODES.map(function (n) {
      var pts = [[0, 0], [n.x, 0], [n.x, n.y]].filter(function (p, i, a) {
        return i === 0 || p[0] !== a[i - 1][0] || p[1] !== a[i - 1][1];
      });
      var segs = [];
      var len = 0;
      for (var i = 1; i < pts.length; i++) {
        var l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        segs.push(l);
        len += l;
      }
      return { pts: pts, segs: segs, len: len };
    });
  }

  function at(path, d) {
    d = Math.max(0, Math.min(path.len, d));
    for (var i = 0; i < path.segs.length; i++) {
      var l = path.segs[i];
      if (d <= l || i === path.segs.length - 1) {
        var k = l ? d / l : 0, a = path.pts[i], b = path.pts[i + 1];
        return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
      }
      d -= l;
    }
    return path.pts[0];
  }

  /* One packet = one request. It walks a list of legs: [node, +1 out from core | -1 back to core]. */
  function makeTraffic(o) {
    var packets = [];
    var spawn = 0.4;
    var ROUTES = ["GET /api/projects", "POST /api/orders", "GET /api/users/42", "PUT /api/invoices/7", "GET /api/reports"];

    function newRequest() {
      var legs = [["api", -1], ["auth", 1], ["auth", -1]];
      var ai = o.aiOn() && Math.random() < 0.65;
      if (ai) legs.push(["ai", 1], ["ai", -1]);
      var hit = Math.random() < 0.6;
      legs.push([hit ? "cache" : "db", 1], [hit ? "cache" : "db", -1]);
      var job = Math.random() < 0.35;
      legs.push(["api", 1]);
      return {
        legs: legs, k: 0, d: o.paths[IDX.api].len, ai: ai, hit: hit, job: job, jobSent: false,
        route: ROUTES[Math.floor(Math.random() * ROUTES.length)], v: 4.6
      };
    }

    function update(dt) {
      spawn -= dt;
      var inFlight = packets.filter(function (p) { return !p.isJob; }).length;
      if (spawn <= 0 && inFlight < 3) {
        spawn = 1.3 + Math.random() * 0.9;
        packets.push(newRequest());
      }
      for (var i = packets.length - 1; i >= 0; i--) {
        var p = packets[i], leg = p.legs[p.k], id = leg[0], dir = leg[1], path = o.paths[IDX[id]];
        p.d += dir * p.v * dt;
        var arrivedOut = dir > 0 && p.d >= path.len;
        var arrivedIn = dir < 0 && p.d <= CORE_R;
        if (arrivedOut) {
          o.onNode(IDX[id], p);
          if (p.isJob || p.k === p.legs.length - 1) {
            packets.splice(i, 1);
            if (!p.isJob) o.onDone(p);
            continue;
          }
          p.k++;
          p.d = path.len;
        } else if (arrivedIn) {
          o.onCore(p);
          // fire an async job to the queue on the way out
          if (p.job && !p.jobSent && p.legs[p.k + 1] && p.legs[p.k + 1][0] === "api") {
            p.jobSent = true;
            packets.push({ legs: [["queue", 1]], k: 0, d: CORE_R, isJob: true, v: 3.2 });
          }
          p.k++;
          p.d = CORE_R;
          // AI switched off mid-request: skip its AI legs so the log stays truthful
          while (p.legs[p.k] && p.legs[p.k][0] === "ai" && !o.aiOn()) { p.k++; p.ai = false; }
        }
      }
    }

    return { packets: packets, update: update };
  }

  function logLine(p) {
    var ms = Math.round((p.hit ? 24 + Math.random() * 30 : 70 + Math.random() * 70) + (p.ai ? 280 + Math.random() * 200 : 0));
    return "<b>" + p.route + "</b> · auth ✓" + (p.ai ? " · ai ✓" : "") + " · " +
      (p.hit ? "cache hit" : "db query") + (p.job ? " · job queued" : "") + " · 200 OK · " + ms + " ms";
  }

  function setupLegend(el, onHover) {
    if (!el) return;
    el.innerHTML = NODES.map(function (n, i) {
      return '<button class="chip' + (n.ai ? " chip--ai" : "") + '" type="button" data-i="' + i + '">' + n.label + "</button>";
    }).join("");
    el.querySelectorAll(".chip").forEach(function (c) {
      var i = +c.getAttribute("data-i");
      c.addEventListener("pointerenter", function () { onHover(i); });
      c.addEventListener("focus", function () { onHover(i); });
      c.addEventListener("pointerleave", function () { onHover(-1); });
      c.addEventListener("blur", function () { onHover(-1); });
    });
  }

  /* ---- Diagram: Canvas 2D drawing ---- */
  var C = { ink: "#004822", acc: "#E5431D", lime: "#ADFF00", top: "#FFFFFF", left: "#E3EADD", right: "#CAD6C2", off: "#D6DCD1" };
  var K = Math.cos(Math.PI / 6);
  var W = 0, H = 0, S = 40, ox = 0, oy = 0, bx = 0, by = 0;

  function rgba(hex, a) {
    var n = parseInt(hex.slice(1), 16);
    return "rgba(" + (n >> 16 & 255) + "," + (n >> 8 & 255) + "," + (n & 255) + "," + a + ")";
  }
  function mix(h1, h2, t) {
    var a = parseInt(h1.slice(1), 16), b = parseInt(h2.slice(1), 16);
    function c(s) { return Math.round((a >> s & 255) * (1 - t) + (b >> s & 255) * t); }
    return "rgb(" + c(16) + "," + c(8) + "," + c(0) + ")";
  }
  function P(x, y, z) {
    return [ox + (x - y) * K * S, oy + (x + y) * 0.5 * S - z * S];
  }
  var paths = makePaths();

  // animated state (tweens change these numbers; the draw loop reads them)
  var st = { grid: 0, labels: 0, ai: aiSwitch && aiSwitch.getAttribute("aria-checked") === "false" ? 0 : 1, explode: 0, explodeTarget: 0, hover: -1 };
  var slab = [0, 1, 2].map(function () { return { v: 0 }; });
  var route = NODES.map(function () { return { v: 0 }; });
  var rise = NODES.map(function () { return { v: 0 }; });
  var pulse = NODES.map(function () { return 0; });
  var corePulse = 0;
  var rings = [];
  var par = { x: 0, y: 0, tx: 0, ty: 0 };

  function cssNumber(name, fallback) {
    var v = parseFloat(getComputedStyle(root).getPropertyValue(name));
    return isNaN(v) ? fallback : v;
  }

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = root.clientWidth;
    H = root.clientHeight;
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    S = Math.min(W / 13, H / cssNumber("--diagram-rows", 9.2));
    bx = W / 2;
    by = H * cssNumber("--diagram-origin-y", 0.5);
  }

  function poly(pts, fill, lw, stroke) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    ctx.lineWidth = lw || 1.25;
    ctx.lineJoin = "round";
    ctx.strokeStyle = stroke || C.ink;
    ctx.stroke();
  }

  function box(x, y, w, d, z, h, topFill, faces) {
    var a = P(x, y, z + h), b = P(x + w, y, z + h), c = P(x + w, y + d, z + h), e = P(x, y + d, z + h);
    var b0 = P(x + w, y, z), c0 = P(x + w, y + d, z), e0 = P(x, y + d, z);
    poly([e, c, c0, e0], faces ? faces[0] : C.left);
    poly([c, b, b0, c0], faces ? faces[1] : C.right);
    poly([a, b, c, e], topFill || C.top);
  }

  function ell(x, y, r) {
    var c = P(x, y, 0);
    ctx.beginPath();
    ctx.ellipse(c[0], c[1], 1.2247 * r * S, 0.7071 * r * S, 0, 0, Math.PI * 2);
  }

  function pathTo(path, upto) {
    ctx.beginPath();
    var p = P(path.pts[0][0], path.pts[0][1], 0);
    ctx.moveTo(p[0], p[1]);
    var d = 0;
    for (var i = 0; i < path.segs.length; i++) {
      var l = path.segs[i], b = path.pts[i + 1];
      if (d + l <= upto) {
        p = P(b[0], b[1], 0); ctx.lineTo(p[0], p[1]); d += l;
      } else {
        var q = at(path, upto); p = P(q[0], q[1], 0); ctx.lineTo(p[0], p[1]); break;
      }
    }
    ctx.stroke();
  }

  function pill(x, y, text, sub, kind, alpha) {
    var fs = Math.max(10, Math.round(S * 0.19));
    ctx.font = "600 " + fs + 'px "JetBrains Mono", ui-monospace, Menlo, monospace';
    var tw = ctx.measureText(text).width, sw2 = 0;
    if (sub) {
      ctx.font = "400 " + (fs - 2) + 'px "JetBrains Mono", ui-monospace, monospace';
      sw2 = ctx.measureText(sub).width;
    }
    var ph = fs + 10 + (sub ? fs + 2 : 0), pw = Math.max(tw, sw2) + fs + 10, r = Math.min(ph / 2, 14);
    var left = x - pw / 2, topY = y - ph;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(left, topY, pw, ph, r); else ctx.rect(left, topY, pw, ph);
    ctx.fillStyle = kind === "ai" ? C.acc : kind === "off" ? "#FFFFFF" : C.top;
    ctx.fill();
    ctx.lineWidth = 1.25;
    ctx.strokeStyle = kind === "ai" ? C.acc : kind === "off" ? "#C9D1C4" : C.ink;
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = kind === "ai" ? "#FFFFFF" : kind === "off" ? "#9AA595" : C.ink;
    ctx.font = "600 " + fs + 'px "JetBrains Mono", ui-monospace, Menlo, monospace';
    ctx.fillText(text, x, topY + (fs + 10) / 2 + 1);
    if (sub) {
      ctx.font = "400 " + (fs - 2) + 'px "JetBrains Mono", ui-monospace, monospace';
      ctx.fillStyle = kind === "ai" ? "rgba(255,255,255,.85)" : "#3D6F55";
      ctx.fillText(sub, x, topY + fs + 10 + (fs + 2) / 2 - 2);
    }
    ctx.globalAlpha = 1;
  }

  var traffic = makeTraffic({
    paths: paths,
    aiOn: function () { return st.ai > 0.5; },
    onNode: function (i) {
      pulse[i] = 1;
      rings.push({ x: NODES[i].x, y: NODES[i].y, r: 0.3, max: 1.3, acc: NODES[i].ai });
    },
    onCore: function () { corePulse = 1; },
    onDone: function (p) { say(logLine(p)); }
  });

  var t = 0;

  function draw() {
    // pointer parallax: the scene drifts a few pixels toward the cursor
    par.x += (par.tx - par.x) * 0.06;
    par.y += (par.ty - par.y) * 0.06;
    ctx.clearRect(0, 0, W, H);

    // grid (moves half as much as the scene)
    ox = bx + par.x * 0.5;
    oy = by + par.y * 0.5;
    if (st.grid > 0) {
      ctx.save();
      ctx.strokeStyle = rgba(C.ink, 0.12);
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (var i = -9; i <= 9; i++) {
        var a = P(i, -9, 0), b = P(i, 9, 0);
        ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
        a = P(-9, i, 0); b = P(9, i, 0);
        ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
      }
      ctx.stroke();
      ctx.globalCompositeOperation = "destination-in";
      var R = Math.max(W, H) * 0.6 * st.grid;
      var g = ctx.createRadialGradient(ox, oy + S, 0, ox, oy + S, Math.max(R, 1));
      g.addColorStop(0, "rgba(0,0,0,1)");
      g.addColorStop(0.6, "rgba(0,0,0,.5)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
    ox = bx + par.x;
    oy = by + par.y;

    // routes
    ctx.save();
    ctx.lineWidth = 1.25;
    paths.forEach(function (p, i) {
      var r = route[i].v;
      if (r <= 0) return;
      var hot = st.hover === i, ai = NODES[i].ai;
      ctx.setLineDash(hot ? [] : [4, 5]);
      ctx.lineDashOffset = -t * 14;
      ctx.lineWidth = hot ? 2 : 1.25;
      ctx.strokeStyle = rgba(ai ? C.acc : C.ink, (hot ? 0.9 : 0.42) * (ai ? 0.25 + 0.75 * st.ai : 1));
      pathTo(p, p.len * r);
    });
    ctx.restore();

    // arrival rings
    rings.forEach(function (r) {
      ell(r.x, r.y, r.r);
      ctx.strokeStyle = rgba(r.acc ? C.acc : C.ink, (1 - r.r / r.max) * 0.55);
      ctx.lineWidth = 1.5;
      ctx.stroke();
    });

    // packets, with a 4-step trail
    traffic.packets.forEach(function (pk) {
      var leg = pk.legs[pk.k], id = leg[0], dir = leg[1], path = paths[IDX[id]], col = id === "ai" ? C.acc : C.ink;
      for (var k = 4; k >= 0; k--) {
        var d = pk.d - dir * k * 0.16;
        if (d < CORE_R - 0.01 || d > path.len) continue;
        var q = at(path, d), s = (pk.isJob ? 0.1 : 0.14) * (1 - k * 0.14);
        ctx.beginPath();
        var pts = [P(q[0] - s, q[1] - s, 0.02), P(q[0] + s, q[1] - s, 0.02), P(q[0] + s, q[1] + s, 0.02), P(q[0] - s, q[1] + s, 0.02)];
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (var m = 1; m < 4; m++) ctx.lineTo(pts[m][0], pts[m][1]);
        ctx.closePath();
        ctx.fillStyle = rgba(col, k === 0 ? 1 : 0.32 - k * 0.06);
        ctx.fill();
      }
    });

    // ground shadows
    NODES.forEach(function (n, i) {
      var g = rise[i].v;
      if (g <= 0) return;
      ell(n.x, n.y, 0.56 - 0.06 * Math.sin(t * 1.5 + i * 1.3));
      ctx.fillStyle = rgba(C.ink, 0.07 * Math.min(1, g));
      ctx.fill();
    });

    // blocks, back to front
    var tops = [];
    var items = NODES.map(function (n, i) {
      return {
        k: n.x + n.y,
        f: function () {
          var g = rise[i].v;
          if (g <= 0) return;
          var aiF = n.ai ? st.ai : 1;
          var z = 0.3 + 0.06 * Math.sin(t * 1.5 + i * 1.3) * aiF + 0.18 * pulse[i] + (st.hover === i ? 0.12 : 0);
          var h = n.h * Math.max(g, 0.02) * (n.ai ? 0.3 + 0.7 * st.ai : 1);
          var topCol = n.ai ? mix(C.off, C.acc, st.ai) : C.top;
          var faces = n.ai ? [mix("#E3E6E0", C.left, st.ai), mix("#D0D5CC", C.right, st.ai)] : null;
          box(n.x - 0.45, n.y - 0.45, 0.9, 0.9, z, h, topCol, faces);
          tops[i] = P(n.x, n.y, z + h);
        }
      };
    });
    items.push({
      k: 0,
      f: function () {
        var s = 1.8, x = -s / 2, y = -s / 2, th = 0.32;
        var gap = 0.14 + 0.04 * Math.sin(t * 1.2) + 0.08 * corePulse + st.explode * 0.9;
        for (var j = 0; j < 3; j++) {
          var g = slab[j].v;
          if (g <= 0) continue;
          var z = j * (th + gap) + (1 - g) * 2.4;
          ctx.globalAlpha = Math.min(1, g * 1.4);
          box(x, y, s, s, z, th);
          if (j === 2) {
            var zt = z + th, m = 0.55;
            poly([P(x + m, y + m, zt), P(x + s - m, y + m, zt), P(x + s - m, y + s - m, zt), P(x + m, y + s - m, zt)], rgba(C.lime, 0.75 + 0.25 * corePulse), 1);
            tops.core = P(0, 0, zt);
          }
        }
        ctx.globalAlpha = 1;
      }
    });
    items.sort(function (a, b) { return a.k - b.k; }).forEach(function (it) { it.f(); });

    // labels float above each block
    if (st.labels > 0) {
      if (tops.core) pill(tops.core[0], tops.core[1] - S * 0.45, "LARAVEL CORE", null, "core", st.labels);
      NODES.forEach(function (n, i) {
        if (!tops[i]) return;
        var hot = st.hover === i, kind = n.ai ? (st.ai > 0.5 ? "ai" : "off") : "node";
        pill(tops[i][0], tops[i][1] - S * 0.42, n.ai && st.ai <= 0.5 ? "AI · OFF" : n.label, hot ? n.info : null, kind, st.labels * Math.min(1, rise[i].v));
        n._sx = tops[i][0];
        n._sy = tops[i][1];
      });
    }
  }

  function step(dt) {
    t += dt;
    for (var i = 0; i < pulse.length; i++) pulse[i] = Math.max(0, pulse[i] - dt * 1.8);
    corePulse = Math.max(0, corePulse - dt * 1.6);
    for (var k = rings.length - 1; k >= 0; k--) {
      rings[k].r += dt * 1.4;
      if (rings[k].r >= rings[k].max) rings.splice(k, 1);
    }
    // scroll "scrub": ease toward the scroll position (~0.5 s lag, like ScrollTrigger scrub: .5)
    st.explode += (st.explodeTarget - st.explode) * Math.min(1, dt / 0.5 * 3);
    if (ready && !REDUCE) traffic.update(dt);
  }

  /* ---- Main loop: runs only while the diagram is visible ---- */
  var raf = 0, running = false, last = 0, ready = false;

  function frame(now) {
    var dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    step(dt);
    draw();
    raf = requestAnimationFrame(frame);
  }
  function start() {
    if (running) return;
    running = true;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  function stop() {
    running = false;
    cancelAnimationFrame(raf);
  }

  /* ---- Boot sequence (was a GSAP timeline; same timings) ---- */
  function say(m) {
    if (logEl) logEl.innerHTML = m;
  }

  function boot() {
    if (REDUCE) {
      st.grid = 1;
      st.labels = 1;
      slab.forEach(function (s) { s.v = 1; });
      route.forEach(function (r) { r.v = 1; });
      rise.forEach(function (r) { r.v = 1; });
      ready = true;
      draw();
      say("<b>Ready</b> · 6 services connected");
      return;
    }
    say("Booting Laravel core…");
    tween(st, { grid: 1 }, { duration: 1.2, ease: "power2.out" });
    tween(slab, { v: 1 }, { duration: 0.9, ease: "expo.out", stagger: 0.16, delay: 0.2 });
    later(0.9, function () { say("Registering services…"); });
    tween(route, { v: 1 }, { duration: 0.8, ease: "power2.inOut", stagger: 0.09, delay: 0.9 });
    tween(rise, { v: 1 }, { duration: 0.7, ease: "back.out", stagger: 0.09, delay: 1.25 });
    tween(st, { labels: 1 }, { duration: 0.5, delay: 1.7 });
    later(2.3, function () {
      ready = true;
      say("<b>Ready</b> · 6 services connected");
    });
  }

  /* ---- Interaction ---- */
  function setHover(i) {
    st.hover = i;
    if (legendEl) {
      legendEl.querySelectorAll(".chip").forEach(function (c, k) { c.classList.toggle("is-active", k === i); });
    }
    if (!running) draw();
  }
  setupLegend(legendEl, setHover);

  root.addEventListener("pointermove", function (e) {
    var r = root.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (!REDUCE) {
      par.tx = (x / r.width - 0.5) * 14;
      par.ty = (y / r.height - 0.5) * 10;
    }
    var best = -1, bd = S * 1.1;
    NODES.forEach(function (n, i) {
      if (n._sx == null) return;
      var d = Math.hypot(n._sx - x, n._sy + S * 0.3 - y);
      if (d < bd) { bd = d; best = i; }
    });
    if (best !== st.hover) setHover(best);
  });
  root.addEventListener("pointerleave", function () {
    par.tx = par.ty = 0;
    setHover(-1);
  });

  // AI switch: main.js flips aria-checked and fires this event
  document.addEventListener("figlab:ai-toggle", function (e) {
    var on = e.detail && e.detail.on;
    if (REDUCE) { st.ai = on ? 1 : 0; draw(); }
    else tween(st, { ai: on ? 1 : 0 }, { duration: 0.8, ease: "power3.inOut" });
    say(on ? "<b>AI enabled</b> · requests can use the AI service" : "<b>AI disabled</b> · requests skip the AI service");
  });

  // Scroll: spread the core layers apart as the hero scrolls away
  // (was ScrollTrigger: start "center center", end "bottom top")
  function onScroll() {
    if (!heroEl || REDUCE) return;
    var r = heroEl.getBoundingClientRect();
    var p = -r.top;
    var p0 = r.height / 2 - window.innerHeight / 2;
    var p1 = r.height;
    st.explodeTarget = Math.max(0, Math.min(1, (p - p0) / Math.max(1, p1 - p0)));
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  st.explode = st.explodeTarget;

  /* ---- Start ---- */
  resize();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { if (!running) draw(); });
  }
  if ("ResizeObserver" in window) {
    new ResizeObserver(function () { resize(); if (!running) draw(); }).observe(root);
  } else {
    window.addEventListener("resize", function () { resize(); if (!running) draw(); });
  }

  var booted = false;
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) {
        if (!booted) { booted = true; boot(); }
        if (!REDUCE) start();
      } else {
        stop();
      }
    }, { threshold: 0.25 }).observe(root);
  } else {
    booted = true;
    boot();
    if (!REDUCE) start();
  }

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stop();
    else if (booted && !REDUCE) start();
  });
})();
