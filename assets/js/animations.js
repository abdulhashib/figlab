/**
 * animations.js — JavaScript animation setup
 * 1. Client logo marquee
 * 2. Hero architecture diagram
 * 3. Engagement slides
 * 4. Technology logo field
 * 5. Laravel team story (auto-plays)
 * 6. Founder letter
 * 7. Team portrait strip (auto-plays)
 * 8. Process steps (auto-play)
 * 9. Selected work (auto-play)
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


/* ==========================================================================
   3. Engagement slides
   Port of Developer HTML/engagements-section.html without GSAP.
   - Pinned (>= 768 wide, >= 520 tall, motion allowed): the stage is sticky
     inside a tall track (CSS). Scroll position -> P (0 … slides-1), smoothed
     like a 0.6 s scrub. render(P) sets every slide's state from P alone, so
     scrolling back always restores the right state. Each step: headline
     words slide up and out, the next photo opens from the grid's top line
     (clip-path) while settling 1.12 -> 1, the new headline rises word by
     word, the text fades up and the grid nodes pulse. Stops snap to the
     nearest slide. The top bar fills per slide; click a name or use the
     arrow keys to jump.
   - Otherwise (phones, short windows, reduced motion): CSS stacks one
     full-screen slide per engagement; text fades up as each one arrives
     (skipped with reduced motion).
   ========================================================================== */
(function () {
  "use strict";

  var section = document.querySelector("[data-cases]");
  if (!section) return;
  var track = section.querySelector(".cases__track");
  var stage = section.querySelector(".cases__stage");
  var lineV1 = section.querySelector(".cases__line--v1");
  var slides = Array.prototype.slice.call(section.querySelectorAll(".case"));
  var navItems = Array.prototype.slice.call(section.querySelectorAll(".cases__nav-item"));
  var nodes = Array.prototype.slice.call(section.querySelectorAll(".cases__node"));
  var N = slides.length;
  if (!track || !stage || N < 2) return;

  var parts = slides.map(function (s) {
    return {
      media: s.querySelector(".case__media"),
      img: s.querySelector(".case__photo img"),
      words: Array.prototype.slice.call(s.querySelectorAll(".case__word > span")),
      text: s.querySelector(".case__text")
    };
  });

  /* Easing (GSAP names from the developer file) */
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  var power2In = function (t) { return t * t * t; };
  var power2Out = function (t) { return 1 - Math.pow(1 - t, 3); };
  var power3Out = function (t) { return 1 - Math.pow(1 - t, 4); };
  var power3InOut = function (t) { return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2; };
  var expoOut = function (t) { return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t); };

  var pinnedQuery = window.matchMedia("(min-width: 768px) and (min-height: 520px) and (prefers-reduced-motion: no-preference)");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var pinned = false;
  var P = 0;        // shown position (smoothed)
  var target = 0;   // position from the scroll bar
  var raf = 0;
  var lastTime = 0;
  var settled = false;
  var active = -1;

  // Step timing runs a little faster than the scroll (x1.15) so every
  // change has finished before the next slide is reached
  var SPEED = 1.15;

  function percentVar(name, fallback) {
    var v = parseFloat(getComputedStyle(section).getPropertyValue(name));
    return isNaN(v) ? fallback : v;
  }

  function render(pos) {
    var gy1 = percentVar("--gy1", 63);
    var stageW = stage.clientWidth || 1;
    var side = lineV1 ? ((lineV1.getBoundingClientRect().left - stage.getBoundingClientRect().left) / stageW) * 100 : 4.2;

    for (var k = 0; k < N; k++) {
      var p = parts[k];
      var tIn = k > 0 ? (pos - (k - 1)) * SPEED : Infinity;   // time inside the step that brings this slide in
      var tOut = k < N - 1 ? (pos - k) * SPEED : -Infinity;   // time inside the step that takes it out

      // Photo: opens from a zero-height line on the band's top guide
      if (k > 0) {
        var c = power3InOut(clamp01((tIn - 0.2) / 0.7));
        var inv = 1 - c;
        p.media.style.clipPath = "inset(" + (gy1 * inv).toFixed(3) + "% " + (side * inv).toFixed(3) + "% " +
          ((100 - gy1) * inv).toFixed(3) + "% " + (side * inv).toFixed(3) + "%)";
        p.media.style.visibility = c > 0 ? "visible" : "hidden";
        if (p.img) p.img.style.transform = "scale(" + (1.12 - 0.12 * power2Out(clamp01((tIn - 0.2) / 0.9))).toFixed(4) + ")";
      }

      // Copy is shown from mid-way through its arrival until mid-way through its exit
      var shown = (k === 0 || tIn >= 0.45) && (k === N - 1 || tOut < 0.47);
      slides[k].classList.toggle("is-active", shown);

      // Before the intro has played, CSS animates the first headline
      if (k === 0 && !settled) continue;

      // Headline words: rise in (expo.out, staggered), slide up out (power2.in)
      for (var j = 0; j < p.words.length; j++) {
        var y;
        var out = power2In(clamp01((tOut - 0.05 - 0.01 * j) / 0.35));
        if (out > 0) y = -110 * out;
        else y = k === 0 ? 0 : 110 * (1 - expoOut(clamp01((tIn - 0.5 - 0.025 * j) / 0.5)));
        p.words[j].style.transform = "translateY(" + y.toFixed(2) + "%)";
      }

      // Text: fades up in, fades up out
      if (p.text) {
        var bin = k === 0 ? 1 : power3Out(clamp01((tIn - 0.65) / 0.4));
        var bout = power2In(clamp01((tOut - 0.05) / 0.3));
        p.text.style.opacity = (bin * (1 - bout)).toFixed(3);
        p.text.style.transform = "translateY(" + (20 * (1 - bin) - 14 * bout).toFixed(2) + "px)";
      }
    }

    // Grid nodes pulse once in each step
    var step = Math.floor(pos);
    var tt = (pos - step) * SPEED;
    var pulse = step < N - 1 ? Math.max(0, 1 - Math.abs(tt - 0.57) / 0.12) : 0;
    nodes.forEach(function (n) { n.style.transform = pulse > 0 ? "scale(" + (1 + 0.9 * pulse).toFixed(3) + ")" : ""; });

    // Top bar: underline fills slide by slide; the nearest slide is current
    navItems.forEach(function (b, i) {
      var fill = b.querySelector("b");
      if (fill) fill.style.transform = "scaleX(" + clamp01(pos - i + 1).toFixed(3) + ")";
    });
    var now = Math.min(N - 1, Math.round(pos));
    if (now !== active) {
      active = now;
      navItems.forEach(function (b, i) {
        if (i === now) b.setAttribute("aria-current", "true");
        else b.removeAttribute("aria-current");
      });
    }
  }

  function clearInline() {
    parts.forEach(function (p) {
      p.media.style.clipPath = "";
      p.media.style.visibility = "";
      if (p.img) p.img.style.transform = "";
      p.words.forEach(function (w) { w.style.transform = ""; });
      if (p.text) { p.text.style.opacity = ""; p.text.style.transform = ""; }
    });
    nodes.forEach(function (n) { n.style.transform = ""; });
    navItems.forEach(function (b) { var f = b.querySelector("b"); if (f) f.style.transform = ""; });
    slides.forEach(function (s) { s.classList.remove("is-active"); });
  }

  /* Scroll position -> target slide position */
  function metrics() {
    var rect = track.getBoundingClientRect();
    var distance = Math.max(1, track.offsetHeight - stage.offsetHeight);
    return { rect: rect, distance: distance, top: window.scrollY + rect.top };
  }

  function readScroll() {
    var m = metrics();
    target = clamp01(-m.rect.top / m.distance) * (N - 1);
  }

  // Smooth towards the scroll position (like GSAP scrub: 0.6). Frames come
  // from requestAnimationFrame, with a timer as back-up for when the
  // browser throttles frames (background tabs), so a slide never stays
  // half-switched.
  var fallback = 0;
  var running = false;

  function frame() {
    cancelAnimationFrame(raf);
    clearTimeout(fallback);
    raf = 0;
    var now = performance.now();
    var dt = Math.min(0.1, (now - lastTime) / 1000 || 0.016);
    lastTime = now;
    P += (target - P) * (1 - Math.exp(-dt / 0.18));
    if (Math.abs(target - P) < 0.0005) P = target;
    render(P);
    if (P === target) { running = false; return; }
    raf = requestAnimationFrame(frame);
    fallback = setTimeout(frame, 100);
  }

  function kick() {
    if (running) return;
    running = true;
    lastTime = performance.now();
    raf = requestAnimationFrame(frame);
    fallback = setTimeout(frame, 100);
  }

  /* Snap to the nearest slide when scrolling stops inside the pinned stretch */
  var snapTimer = 0;
  var snapping = false;      // a jump (click, key or snap) is in progress
  var jumpTarget = 0;
  var jumpTimer = 0;
  function scheduleSnap() {
    clearTimeout(snapTimer);
    snapTimer = setTimeout(function () {
      if (!pinned || snapping) return;
      var m = metrics();
      if (m.rect.top > 0 || -m.rect.top >= m.distance) return;   // not inside the pinned stretch
      var nearest = Math.round(target);
      if (Math.abs(target - nearest) < 0.02) return;
      goTo(nearest);
    }, 160);
  }

  // Jumps run until the page arrives (long smooth scrolls can pause on the
  // way, which must not count as "scrolling stopped"); 3 s safety limit
  function goTo(index) {
    var m = metrics();
    jumpTarget = Math.round(m.top + (index / (N - 1)) * m.distance + 1);
    snapping = true;
    clearTimeout(jumpTimer);
    jumpTimer = setTimeout(function () { snapping = false; }, 3000);
    window.scrollTo({ top: jumpTarget, behavior: reduceMotion.matches ? "auto" : "smooth" });
  }

  function onScroll() {
    if (!pinned) return;
    if (snapping && Math.abs(window.scrollY - jumpTarget) < 3) {
      snapping = false;
      clearTimeout(jumpTimer);
    }
    readScroll();
    if (!settled && target > 0.02) settle();
    kick();
    scheduleSnap();
  }

  /* Arrival: draw the grid, raise the first headline, then hand over to scroll */
  function settle() {
    if (settled) return;
    section.classList.add("is-drawn");
    settled = true;
    section.classList.add("is-settled");
    render(P);
  }

  var introObserver = null;
  function watchIntro() {
    if (!("IntersectionObserver" in window)) { section.classList.add("is-drawn"); settle(); return; }
    introObserver = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      introObserver.disconnect();
      section.classList.add("is-drawn");
      setTimeout(settle, 1700);
    }, { rootMargin: "0px 0px -35% 0px" });
    introObserver.observe(section);
  }

  /* Stacked: fade each slide's text up as it arrives */
  var revealObserver = null;
  function watchReveals() {
    if (reduceMotion.matches || !("IntersectionObserver" in window)) return;
    section.classList.add("is-revealing");
    revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("is-revealed"); revealObserver.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -40% 0px" });
    slides.forEach(function (s) { revealObserver.observe(s); });
  }

  function applyMode() {
    pinned = pinnedQuery.matches;
    section.classList.toggle("is-pinned", pinned);
    if (revealObserver) { revealObserver.disconnect(); revealObserver = null; }
    section.classList.remove("is-revealing");
    slides.forEach(function (s) { s.classList.remove("is-revealed"); });
    if (pinned) {
      if (!settled && !introObserver) watchIntro();
      readScroll();
      P = target;
      render(P);
    } else {
      clearInline();
      watchReveals();
    }
  }

  /* Top bar: click a name or use the arrow keys to jump */
  navItems.forEach(function (b, i) {
    b.addEventListener("click", function () { goTo(i); });
  });
  var nav = section.querySelector(".cases__nav");
  if (nav) {
    nav.addEventListener("keydown", function (event) {
      var d = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 0;
      if (!d) return;
      event.preventDefault();
      var next = Math.max(0, Math.min(N - 1, (active < 0 ? 0 : active) + d));
      navItems[next].focus();
      goTo(next);
    });
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", function () { if (pinned) { readScroll(); P = target; render(P); } });
  if (pinnedQuery.addEventListener) pinnedQuery.addEventListener("change", applyMode);
  applyMode();
})();

/* ==========================================================================
   4. Technology logo field
   From Developer HTML/our-technology.html:
   - Entrance: the first time the field is seen, tiles rise in a ripple
     from the top-left corner.
   - Glow: a soft lime light follows the pointer over the field.
   - Spotlight: while idle (no group chosen, not hovering, on screen), one
     tile at a time lights up in its brand colour every 1.7 s.
   All skipped with prefers-reduced-motion. The category filter itself is
   in main.js.
   ========================================================================== */
(function () {
  "use strict";

  var field = document.querySelector("[data-tech-field]");
  if (!field) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var tiles = Array.prototype.slice.call(field.querySelectorAll(".tech-tile"));
  var logoTiles = tiles.filter(function (t) { return t.hasAttribute("data-group"); });
  var columns = function () { return getComputedStyle(field).gridTemplateColumns.split(" ").length || 7; };

  /* Entrance ripple: delay grows with distance from the top-left tile */
  function setDelays() {
    var cols = columns();
    tiles.forEach(function (t, i) {
      var r = Math.floor(i / cols), c = i % cols;
      t.style.setProperty("--tile-delay", Math.round(Math.hypot(r, c) * 45) + "ms");
    });
  }

  if ("IntersectionObserver" in window) {
    var rect = field.getBoundingClientRect();
    if (rect.top > window.innerHeight) {          // only when it starts off-screen
      setDelays();
      field.classList.add("is-waiting");
      var entrance = new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting) return;
        entrance.disconnect();
        field.classList.remove("is-waiting");
        field.classList.add("is-entering");
        setTimeout(function () { field.classList.remove("is-entering"); }, 1500);
      }, { rootMargin: "0px 0px -15% 0px" });
      entrance.observe(field);
    }
  }

  /* Pointer glow */
  var hovering = false;
  field.addEventListener("pointermove", function (e) {
    var r = field.getBoundingClientRect();
    field.style.setProperty("--glow-x", (e.clientX - r.left) + "px");
    field.style.setProperty("--glow-y", (e.clientY - r.top) + "px");
  });
  field.addEventListener("pointerenter", function () { hovering = true; clearSpot(); });
  field.addEventListener("pointerleave", function () { hovering = false; });

  /* Idle spotlight */
  var spot = null, last = -1, visible = false;
  function clearSpot() {
    if (spot) { spot.classList.remove("is-lit", "is-spot"); spot = null; }
  }
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) { visible = entries[0].isIntersecting; }).observe(field);
  }
  document.addEventListener("figlab:tech-filter", clearSpot);

  setInterval(function () {
    clearSpot();
    var groupChosen = field.getAttribute("data-active-group") && field.getAttribute("data-active-group") !== "-1";
    if (hovering || groupChosen || !visible || document.hidden || field.classList.contains("is-entering")) return;
    var i;
    do { i = Math.floor(Math.random() * logoTiles.length); } while (i === last && logoTiles.length > 1);
    last = i;
    spot = logoTiles[i];
    spot.classList.add("is-lit", "is-spot");
  }, 1700);
})();

/* ==========================================================================
   5. Laravel team story (auto-plays)
   Port of PlugInStory.dc.html (no React, no libraries). A 10.6 s loop at
   0.8 × speed: the project card drops in, the Technical Lead plugs in, then
   six specialists, they build in parallel (pulses run along the wires), QA
   joins, it ships, and everything drifts back home.
   - Desktop (>= 1280): tags, card, wires and pulses move in the demo's
     1440-wide coordinates (CSS turns them into the layout size).
   - Tablet/phones: only states change (card text, dimmed chips, stepper).
   - Pauses off-screen and in background tabs; play/pause button; the step
     buttons jump to a phase.
   - Reduced motion: no autoplay. The story shows the shipped state and the
     step buttons switch between settled states.
   Without JavaScript the controls stay hidden and the tags sit still
   around the card.
   ========================================================================== */
(function () {
  "use strict";

  var root = document.querySelector("[data-plugin]");
  if (!root) return;

  var PH = [0, 1400, 3000, 4800, 7800];   // phase starts (ms)
  var TOTAL = 10600, SHIP_AT = 9000, RETURN_AT = 9900, SPEED = 0.8;
  var CAPTIONS = [
    "A new project lands on our desk.",
    "A Technical Lead scopes it and plans the architecture.",
    "The right specialists plug in. No hiring delay.",
    "Everyone builds in parallel, sprint by sprint.",
    "QA signs off, and it ships to production."
  ];
  var CARD = { x: 720, y: 420, w: 330, h: 164 };
  // Same order as the <li>s: home = idle spot, form = spot around the card
  var TAGS = [
    { home: [300, 640],  form: [385, 420],  join: 1400, rot: 0 },
    { home: [180, 300],  form: [455, 270],  join: 3000, rot: 0 },
    { home: [1250, 520], form: [720, 262],  join: 3160, rot: 0 },
    { home: [1150, 215], form: [985, 270],  join: 3320, rot: -2 },
    { home: [1250, 330], form: [1070, 420], join: 3480, rot: 3 },
    { home: [1060, 640], form: [985, 570],  join: 3640, rot: 3 },
    { home: [290, 215],  form: [455, 570],  join: 3800, rot: -3 },
    { home: [160, 470],  form: [720, 600],  join: 7800, rot: -2 }
  ];
  // Reduced motion: the state each step button shows
  var SETTLED = [700, 2900, 4700, 6800, 9600];

  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var c01 = function (v) { return clamp(v, 0, 1); };
  var ease = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var back = function (t) { var c1 = 1.5, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
  var r1 = function (n) { return Math.round(n * 10) / 10; };

  var caption = root.querySelector(".plugin__caption");
  var card = root.querySelector(".plugin-card");
  var kicker = root.querySelector(".plugin-card__kicker");
  var state = root.querySelector(".plugin-card__state");
  var pct = root.querySelector(".plugin-card__pct");
  var bar = root.querySelector(".plugin-card__bar");
  var tagEls = Array.prototype.slice.call(root.querySelectorAll(".plugin-tag"));
  var steps = Array.prototype.slice.call(root.querySelectorAll(".plugin-step"));
  var toggle = root.querySelector(".plugin__toggle");
  var controls = root.querySelector(".plugin__controls");
  var svg = root.querySelector(".plugin__wires");
  if (!card || tagEls.length !== TAGS.length || !controls) return;

  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var desktop = window.matchMedia("(min-width: 1280px)");

  /* SVG wires, anchor dots and pulses, made once */
  var NS = "http://www.w3.org/2000/svg";
  function make(name, attrs) {
    var el = document.createElementNS(NS, name);
    Object.keys(attrs).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    svg.appendChild(el);
    return el;
  }
  var wires = TAGS.map(function () { return make("path", { pathLength: "1" }); });
  var dots = TAGS.map(function () { return make("circle", { "class": "plugin-dot", r: "0" }); });
  var pulses = TAGS.map(function () {
    return [make("circle", { "class": "plugin-pulse", r: "0" }), make("circle", { "class": "plugin-pulse", r: "0" })];
  });

  /* Only touch the DOM when a value changes */
  var last = {};
  function setText(key, el, text) { if (last[key] !== text) { last[key] = text; el.textContent = text; } }
  function setProp(key, el, prop, val) { if (last[key] !== val) { last[key] = val; el.style.setProperty(prop, val); } }
  function setAttr(key, el, name, val) { if (last[key] !== val) { last[key] = val; el.setAttribute(name, val); } }
  function setClass(key, el, name, on) { if (last[key] !== on) { last[key] = on; el.classList.toggle(name, on); } }

  var t = reduced ? SETTLED[4] : 0;
  var paused = false, visible = true, lastTs = null, lastFrame = 0;

  function render(clock) {
    var phase = 0;
    PH.forEach(function (s, i) { if (t >= s) phase = i; });
    var ret = ease(c01((t - RETURN_AT) / 700));
    var shipped = t >= SHIP_AT && t < RETURN_AT + 700;
    var build = c01((t - PH[3]) / 3000);
    var wide = desktop.matches;
    if (reduced) clock = 0;

    // Card
    var drop = back(c01(t / 750));
    var cardY = CARD.y - 320 * (1 - drop);
    if (wide) {
      setProp("cy", card, "--card-y", String(r1(cardY)));
      setProp("cr", card, "--card-r", String(r1((1 - drop) * -6)));
      setProp("co", card, "--card-o", String(r1(c01(t / 250) * (1 - ret) * 100) / 100));
    }
    setClass("ship", card, "is-shipped", shipped);
    setText("kick", kicker, shipped ? "Live in production" : "New project");
    var status = "Brief received", progress = 0.04;
    if (phase === 1) { status = "Scoping & architecture"; progress = 0.04 + 0.08 * c01((t - PH[1]) / 1600); }
    if (phase === 2) {
      var people = 1 + TAGS.slice(1, 7).filter(function (g) { return t >= g.join; }).length;
      status = "Squad assembled · " + people + " people"; progress = 0.12;
    }
    if (phase === 3) { status = "Sprint " + Math.min(3, Math.floor(build * 3) + 1) + " of 3"; progress = 0.12 + 0.78 * build; }
    if (phase === 4) { status = shipped ? "Shipped. Monitoring on." : "QA testing"; progress = shipped ? 1 : 0.9 + 0.1 * c01((t - PH[4]) / 1200); }
    setText("state", state, status);
    setText("pct", pct, Math.round(progress * 100) + "%");
    setProp("bar", bar, "--progress", String(r1(progress * 1000) / 1000));
    setText("cap", caption, t >= RETURN_AT ? "Ready for the next one." : CAPTIONS[phase]);

    // Tags, wires, pulses
    TAGS.forEach(function (g, i) {
      var el = tagEls[i];
      var joined = t >= g.join && t < RETURN_AT;
      setClass("j" + i, el, "is-joined", joined);
      setClass("d" + i, el, "is-dim", t >= PH[1] && !joined && t < RETURN_AT);
      if (!wide) return;

      var k = ease(c01((t - g.join) / 650)) * (1 - ret);
      var fx = Math.sin(clock * 0.0011 + i * 1.7) * 3, fy = Math.cos(clock * 0.0013 + i * 2.3) * 3;
      var x = g.home[0] + (g.form[0] - g.home[0]) * k + fx;
      var y = g.home[1] + (g.form[1] - g.home[1]) * k + fy;
      var lift = joined && t - g.join < 650 ? Math.sin(c01((t - g.join) / 650) * Math.PI) * 6 : 0;
      setProp("x" + i, el, "--x", String(r1(x)));
      setProp("y" + i, el, "--y", String(r1(y)));
      setProp("r" + i, el, "--r", String(r1(g.rot * (1 - k) + lift)));
      setProp("s" + i, el, "--s", String(r1((1 + lift / 60) * 1000) / 1000));

      var ax = clamp(x, CARD.x - CARD.w / 2 + 16, CARD.x + CARD.w / 2 - 16);
      var ay = clamp(y, cardY - CARD.h / 2 + 10, cardY + CARD.h / 2 - 10);
      var cx = (ax + x) / 2, cy = (ay + y) / 2 + 14;
      var draw = c01((t - g.join - 300) / 500) * (1 - ret);
      setAttr("w" + i, wires[i], "d", "M" + r1(x) + " " + r1(y) + " Q" + r1(cx) + " " + r1(cy) + " " + r1(ax) + " " + r1(ay));
      setAttr("wo" + i, wires[i], "stroke-dashoffset", String(r1((1 - draw) * 100) / 100));
      setAttr("wv" + i, wires[i], "visibility", draw > 0 ? "visible" : "hidden");
      setAttr("dx" + i, dots[i], "cx", String(r1(ax)));
      setAttr("dy" + i, dots[i], "cy", String(r1(ay)));
      setAttr("dr" + i, dots[i], "r", draw > 0.95 ? "4.5" : "0");

      var active = !reduced && ((phase === 3 && i < 7) || (phase === 4 && i === 7 && !shipped && t > g.join + 800));
      pulses[i].forEach(function (p, n) {
        if (!active) { setAttr("pr" + i + n, p, "r", "0"); return; }
        var u = (clock * 0.0009 + i * 0.37 + n * 0.5) % 1;
        p.setAttribute("cx", r1((1 - u) * (1 - u) * x + 2 * (1 - u) * u * cx + u * u * ax));
        p.setAttribute("cy", r1((1 - u) * (1 - u) * y + 2 * (1 - u) * u * cy + u * u * ay));
        setAttr("pr" + i + n, p, "r", "5");
      });
    });

    // Stepper
    steps.forEach(function (b, i) {
      var end = i < 4 ? PH[i + 1] : TOTAL;
      var fill = t >= end ? 1 : t < PH[i] ? 0 : (t - PH[i]) / (end - PH[i]);
      if (reduced) fill = i <= phase ? 1 : 0;
      setProp("f" + i, b, "--fill", String(r1(fill * 1000) / 1000));
      if (last["c" + i] !== (i === phase)) {
        last["c" + i] = i === phase;
        if (i === phase) b.setAttribute("aria-current", "step");
        else b.removeAttribute("aria-current");
      }
    });
  }

  function frame(ts) {
    var dt = lastTs == null ? 0 : Math.min(64, ts - lastTs);
    lastTs = ts;
    lastFrame = Date.now();
    if (!paused) t = (t + dt * SPEED) % TOTAL;
    render(ts);
  }

  var raf = 0, watchdog = 0;
  function loop(ts) { frame(ts); raf = requestAnimationFrame(loop); }
  function running() { return visible && !document.hidden; }
  function start() {
    if (reduced || raf || !running()) return;
    lastTs = null;
    raf = requestAnimationFrame(loop);
    // If frames are throttled (some embedded or background views), keep time moving
    watchdog = setInterval(function () {
      if (Date.now() - lastFrame > 120) frame(performance.now());
    }, 120);
  }
  function stop() {
    cancelAnimationFrame(raf); raf = 0;
    clearInterval(watchdog); watchdog = 0;
  }

  controls.hidden = false;
  if (reduced) root.classList.add("is-still");

  steps.forEach(function (b, i) {
    b.addEventListener("click", function () {
      t = reduced ? SETTLED[i] : PH[i];
      render(performance.now());
    });
  });

  toggle.addEventListener("click", function () {
    paused = !paused;
    root.classList.toggle("is-paused", paused);
    toggle.setAttribute("aria-label", paused ? "Play animation" : "Pause animation");
  });

  desktop.addEventListener("change", function () { last = {}; render(performance.now()); });

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      if (visible) start(); else stop();
    }).observe(root);
  }
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) stop(); else start();
  });

  render(0);
  start();
})();

/* ==========================================================================
   6. Founder letter
   Port of founder-letter-a2.html (GSAP ScrollTrigger replaced).
   - Desktop (>= 1280, and the panel fits the screen): the section holds
     (.is-held, sticky panel) for 130% of a screen of scrolling. Over that
     scroll the portrait rises out of the dark (opacity 0.12 -> 1, zoom
     1.15 -> 1, drift 4% -> 0) and the quote's words light up one after
     another (0.14 -> 1). Progress is eased toward the scroll position
     (like GSAP scrub 0.6).
   - Tablet/phones: no hold; the words light up while the quote moves from
     80% to 40% of the screen, and the portrait reaches 0.55.
   - The signature rule draws in and the closing headline rises line by
     line the first time each is seen.
   - Reduced motion or no JavaScript: everything shows finished.
   ========================================================================== */
(function () {
  "use strict";

  var root = document.querySelector("[data-founder]");
  if (!root) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var quote = root.querySelector("[data-founder-quote] p");
  var portrait = root.querySelector(".founder__portrait");
  var panel = root.querySelector(".founder__panel");
  var inner = root.querySelector(".founder__inner");
  if (!quote || !portrait || !panel || !inner) return;

  /* Split the quote into words; screen readers get the sentence once */
  var text = quote.textContent.trim();
  quote.textContent = "";
  var spoken = document.createElement("span");
  spoken.className = "visually-hidden";
  spoken.textContent = text;
  quote.appendChild(spoken);
  var words = [];
  text.split(/(\s+)/).forEach(function (part) {
    if (/^\s+$/.test(part)) { quote.appendChild(document.createTextNode(part)); return; }
    var w = document.createElement("span");
    w.className = "founder__word";
    w.setAttribute("aria-hidden", "true");
    w.textContent = part;
    quote.appendChild(w);
    words.push(w);
  });

  var desktop = window.matchMedia("(min-width: 1280px)");
  var DUR = 3.3;                       // GSAP timeline length: tweens 0–3, words 0.2 + 2.6 stagger + 0.5
  var target = 0, shown = -1, held = false, raf = 0;
  var c01 = function (v) { return Math.max(0, Math.min(1, v)); };

  function setHeld() {
    // Hold only when the whole composition fits on the screen
    root.classList.remove("is-held");
    var fits = inner.scrollHeight <= window.innerHeight + 1;
    held = desktop.matches && window.innerHeight >= 520 && fits;
    root.classList.toggle("is-held", held);
  }

  function measure() {
    var vh = window.innerHeight;
    if (held) {
      var r = root.getBoundingClientRect();
      target = c01(-r.top / (r.height - vh));
    } else {
      var q = quote.getBoundingClientRect();
      // start: quote top at 80% of the screen; end: quote bottom at 40%
      target = c01((vh * 0.8 - q.top) / (q.height + vh * 0.4));
    }
  }

  function paint(p) {
    var t = p * DUR;
    var b = c01(t / 3);
    var top = held || desktop.matches ? 1 : 0.55;
    portrait.style.setProperty("--portrait-o", (0.12 + (top - 0.12) * b).toFixed(3));
    portrait.style.setProperty("--photo-s", (1.15 - 0.15 * b).toFixed(4));
    portrait.style.setProperty("--photo-y", (4 - 4 * b).toFixed(3));
    var n = words.length;
    words.forEach(function (w, i) {
      var start = 0.2 + (n > 1 ? i * 2.6 / (n - 1) : 0);
      w.style.opacity = (0.14 + 0.86 * c01((t - start) / 0.5)).toFixed(3);
    });
  }

  function tick() {
    raf = 0;
    if (shown < 0) shown = target;
    // ease toward the scroll position (~0.6 s catch-up)
    var d = target - shown;
    shown = Math.abs(d) < 0.0005 ? target : shown + d * 0.12;
    paint(shown);
    if (shown !== target) raf = requestAnimationFrame(tick);
  }

  function update() {
    measure();
    if (!raf) raf = requestAnimationFrame(tick);
    // If frames are throttled, still land on the right state
    clearTimeout(update.timer);
    update.timer = setTimeout(function () { shown = target; paint(shown); }, 700);
  }

  /* One-time reveals */
  root.classList.add("is-armed");
  function reveal(el, cls, margin) {
    if (!("IntersectionObserver" in window)) { root.classList.add(cls); return; }
    var io = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      io.disconnect();
      root.classList.add(cls);
    }, { rootMargin: "0px 0px " + margin + " 0px" });
    io.observe(el);
  }
  reveal(root.querySelector(".founder__sign"), "is-signed", "-12%");
  reveal(root.querySelector(".founder__close"), "is-closed", "-15%");

  setHeld();
  measure(); shown = target; paint(shown);
  window.addEventListener("scroll", update, { passive: true });
  var resizeTimer = 0;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { setHeld(); update(); }, 150);
  });
  window.addEventListener("load", function () { setHeld(); update(); });
})();

/* ==========================================================================
   7. Team portrait strip (auto-plays)
   - Entrance: the slices rise one after another the first time they show.
   - While the strip is on screen the next portrait opens every 3 s. It
     waits while the pointer or keyboard focus is on the strip or the
     details, for 6 s after a touch, and while paused with the button.
   Skipped with prefers-reduced-motion (the button stays hidden). Choosing a
   person is in main.js.
   ========================================================================== */
(function () {
  "use strict";

  var section = document.querySelector("[data-team].is-strip");
  if (!section || !("IntersectionObserver" in window)) return;
  var motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (motion.matches) return;

  var strip = section.querySelector(".team__strip");
  var meta = section.querySelector(".team__meta");
  var toggle = section.querySelector(".team__toggle");
  var EVERY = 3000, AFTER_TOUCH = 6000;
  var visible = false, hovering = false, paused = false, nextAt = 0;

  /* Entrance: only when the strip starts below the screen */
  if (strip.getBoundingClientRect().top > window.innerHeight) {
    strip.querySelectorAll(".team-row").forEach(function (row, i) {
      row.style.setProperty("--row-delay", i * 40 + "ms");
    });
    section.classList.add("is-waiting");
    var entrance = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      entrance.disconnect();
      section.classList.remove("is-waiting");
      section.classList.add("is-entering");
      setTimeout(function () { section.classList.remove("is-entering"); }, 1700);
    }, { rootMargin: "0px 0px -15% 0px" });
    entrance.observe(strip);
  }

  function wait(ms) { nextAt = performance.now() + ms; }

  new IntersectionObserver(function (entries) {
    visible = entries[0].isIntersecting;
    wait(EVERY);
  }, { threshold: 0.4 }).observe(strip);

  [strip, meta].forEach(function (area) {
    area.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") hovering = true; });
    area.addEventListener("pointerleave", function () { hovering = false; wait(EVERY); });
    area.addEventListener("pointerdown", function (e) { if (e.pointerType !== "mouse") wait(AFTER_TOUCH); });
  });
  section.addEventListener("figlab:team-change", function () {
    nextAt = Math.max(nextAt, performance.now() + EVERY);
  });

  toggle.hidden = false;
  toggle.addEventListener("click", function () {
    paused = !paused;
    section.classList.toggle("is-paused", paused);
    toggle.setAttribute("aria-label", paused ? "Play team slideshow" : "Pause team slideshow");
    wait(EVERY);
  });

  setInterval(function () {
    var focused = document.activeElement;
    var reading = focused && focused !== toggle && section.contains(focused) && focused.matches(":focus-visible");
    if (paused || hovering || reading || !visible || document.hidden || motion.matches) return;
    if (performance.now() < nextAt) return;
    section.dispatchEvent(new CustomEvent("figlab:team-next"));
  }, 250);
})();

/* ==========================================================================
   8. Process steps (auto-play)
   The active tab's line fills with a CSS animation (--process-step-time in
   main.css); when it is full the next step shows. It runs only while the
   section is on screen, and waits while the pointer is on the stage or
   keyboard focus is on a tab. Choosing a step, or the button, pauses it; the
   button starts it again. Skipped with prefers-reduced-motion (the button
   stays hidden). Choosing a step is in main.js.
   ========================================================================== */
(function () {
  "use strict";

  var section = document.querySelector("[data-process].is-enhanced");
  if (!section || !("IntersectionObserver" in window)) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var stage = section.querySelector(".process__stage");
  var tabs = section.querySelector(".process__tabs");
  var toggle = section.querySelector(".process__toggle");
  var visible = false, hovering = false, focused = false, paused = false;

  function update() {
    section.classList.toggle("is-paused", paused);
    section.classList.toggle("is-running", !paused && visible && !hovering && !focused);
    toggle.setAttribute("aria-label", paused ? "Play process steps" : "Pause process steps");
  }

  new IntersectionObserver(function (entries) {
    visible = entries[entries.length - 1].isIntersecting;
    update();
  }, { threshold: 0.3 }).observe(stage);

  stage.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") { hovering = true; update(); } });
  stage.addEventListener("pointerleave", function () { hovering = false; update(); });
  tabs.addEventListener("focusin", function (e) { focused = e.target.matches(":focus-visible"); update(); });
  tabs.addEventListener("focusout", function () { focused = false; update(); });

  tabs.addEventListener("animationend", function (e) {
    if (e.target.classList.contains("process-tab__fill")) section.dispatchEvent(new CustomEvent("figlab:process-next"));
  });

  /* A step the visitor chose stays, with its line full */
  section.addEventListener("figlab:process-change", function (e) {
    if (!e.detail.byUser) return;
    paused = true;
    section.classList.remove("is-playing");
    update();
  });

  toggle.addEventListener("click", function () {
    paused = !paused;
    if (!paused) section.classList.add("is-playing");
    update();
  });

  toggle.hidden = false;
  section.classList.add("is-playing");
  update();
})();

/* ==========================================================================
   9. Selected work (auto-play)
   Shows the next project every 5 seconds while the section is on screen. It
   waits while the pointer is on the pictures or keyboard focus is on them.
   Choosing a project, or the button, pauses it; the button starts it again.
   Skipped with prefers-reduced-motion (the button stays hidden). Choosing a
   project is in main.js.
   ========================================================================== */
(function () {
  "use strict";

  var EVERY = 5000;
  var section = document.querySelector("[data-work].is-enhanced");
  if (!section || !("IntersectionObserver" in window)) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var slides = section.querySelector(".work__slides");
  var thumbs = section.querySelector(".work__thumbs");
  var toggle = section.querySelector(".work__toggle");
  var visible = false, hovering = false, focused = false, paused = false;
  var timer = 0;

  function update() {
    clearTimeout(timer);
    section.classList.toggle("is-paused", paused);
    toggle.setAttribute("aria-label", paused ? "Play project slideshow" : "Pause project slideshow");
    if (paused || !visible || hovering || focused || document.hidden) return;
    timer = setTimeout(function () {
      section.dispatchEvent(new CustomEvent("figlab:work-next"));
    }, EVERY);
  }

  new IntersectionObserver(function (entries) {
    visible = entries[entries.length - 1].isIntersecting;
    update();
  }, { threshold: 0.4 }).observe(slides);

  [slides, thumbs].forEach(function (area) {
    area.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") { hovering = true; update(); } });
    area.addEventListener("pointerleave", function () { hovering = false; update(); });
  });
  thumbs.addEventListener("focusin", function (e) { focused = e.target.matches(":focus-visible"); update(); });
  thumbs.addEventListener("focusout", function () { focused = false; update(); });
  document.addEventListener("visibilitychange", update);

  section.addEventListener("figlab:work-change", function (e) {
    if (e.detail.byUser) paused = true;
    update();
  });

  toggle.addEventListener("click", function () { paused = !paused; update(); });
  toggle.hidden = false;
})();
