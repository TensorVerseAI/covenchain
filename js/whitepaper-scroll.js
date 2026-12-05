/* Covenant White Paper motion.
   1) Neon flower bloom — exact algorithm from live kloudy.ai
      /botvision/bww/bww-surfaces.js (2026-10-18 v3), also at
      /workspace/kloudy-browser-landing/live/bww-surfaces.js.
      Wordmark changed from 'kloudy' to 'Covenant'. Selectors retargeted
      to .cv-bloom / .cv-bloom-stick. No Kloudy branding, no analytics.
   2) Horizontal devices carousel — exact scroll math from
      Gio300/botbar-site app.js (“devices carousel (scroll-driven horizontal)”),
      which matches live botbar.io/app.js. Captions rewritten for Covenchain.
      Layout/CSS from Gio300/botbar-site light.css, restyled black/white.
   3) Watch raise/wake on scroll — from kloudy.ai
      /botvision/bww/bww-surfaces.js (“surfaces: watch + glasses”) and
      .sf-watch rules in bww-surfaces.css. Kloudy voice line and orb image
      omitted; face says Covenant.
*/
(() => {
  const d = document;
  const $ = (s, r = d) => r.querySelector(s);
  const $$ = (s, r = d) => [...r.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

  // Accent color shifts as you scroll (cyan → violet → magenta → cyan).
  const root = d.documentElement;
  const accents = ["#00f9fd", "#2f8dfe", "#8537fd", "#fa01f6", "#00f9fd"];
  const mixHex = (a, b, t) => {
    const n = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const A = n(a), B = n(b);
    return "#" + A.map((x, i) => Math.round(x + (B[i] - x) * t).toString(16).padStart(2, "0")).join("");
  };
  const paintAccent = () => {
    const max = Math.max(1, d.documentElement.scrollHeight - innerHeight);
    const p = clamp(scrollY / max);
    const x = p * (accents.length - 1);
    const i = Math.floor(x);
    const t = x - i;
    const c = mixHex(accents[i], accents[Math.min(i + 1, accents.length - 1)], t);
    root.style.setProperty("--cv-accent", c);
  };

  // ---- neon flower bloom (kloudy.ai 2026-10-18 v3); wordmark = Covenant ----
  (() => {
    const jump = d.querySelector(".cv-bloom");
    const st = jump && jump.querySelector(".cv-bloom-stick");
    if (!st) return;
    const small = matchMedia("(max-width:820px),(pointer:coarse)").matches;
    const cv = d.createElement("canvas");
    cv.className = "sf-bloom2";
    cv.setAttribute("aria-hidden", "true");
    st.insertBefore(cv, st.querySelector(".sf-jline"));
    const ctx = cv.getContext("2d");
    let W = 0, H = 0, dpr = 1;
    const es = (t) => 1 - Math.pow(1 - t, 3);
    const TAU = Math.PI * 2;
    let seed = 11;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    // flowers: [x,y, size, rotation, hue, petals, start delay, kind]
    // hues kept in the Covenant cyan–violet–magenta range
    const ALL = [
      [0.5, 0.5, 0.42, 0, 186, 12, 0, "lotus"],
      [0.16, 0.28, 0.3, -0.5, 265, 9, 0.12, "lily"],
      [0.84, 0.3, 0.32, 0.45, 310, 10, 0.16, "lotus"],
      [0.2, 0.82, 0.3, 0.3, 200, 8, 0.22, "lily"],
      [0.82, 0.84, 0.34, -0.35, 285, 11, 0.26, "lotus"],
      [0.5, 0.08, 0.22, 3.1, 180, 7, 0.32, "lily"],
      [0.04, 0.56, 0.2, -1.2, 320, 7, 0.36, "lily"],
      [0.97, 0.6, 0.22, 1.3, 195, 8, 0.38, "lily"],
    ];
    const FL = small ? [ALL[0], ALL[1], ALL[2], ALL[3], ALL[4]] : ALL;
    const SPARK = Array.from({ length: small ? 70 : 160 }, () => ({
      x: rnd(), y: rnd(), s: 0.6 + rnd() * 1.8, ph: rnd() * TAU,
      h: [186, 210, 265, 310, 320][Math.floor(rnd() * 5)],
    }));
    function size() {
      const r = st.getBoundingClientRect();
      dpr = Math.min(2, devicePixelRatio || 1);
      W = r.width; H = r.height;
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    const view = () => {
      const vv = window.visualViewport;
      return {
        top: vv ? vv.offsetTop : 0,
        left: vv ? vv.offsetLeft : 0,
        h: vv ? vv.height : innerHeight,
        w: vv ? vv.width : innerWidth,
      };
    };
    const viewH = () => view().h;
    const stickH = () => view().h;
    const pinRange = () => Math.max(1, jump.offsetHeight - stickH());
    // Progress 0 when the bloom's center first meets the visual viewport's center.
    const startTop = () => {
      const v = view();
      return v.top + v.h / 2 - stickH() / 2;
    };
    const prog = () => {
      const r = jump.getBoundingClientRect();
      return clamp((startTop() - r.top) / pinRange());
    };
    // Pin the canvas in the visual viewport for the same scroll range as prog().
    // CSS sticky is the no-JS fallback. While the track is active, the stick is
    // moved onto document.body with position:fixed, sized from visualViewport so
    // it stays horizontally and vertically centered even if an ancestor breaks
    // sticky or the mobile chrome address bar resizes the view.
    let pinState = "idle";
    const clearPinStyle = () => {
      st.style.top = "";
      st.style.left = "";
      st.style.right = "";
      st.style.width = "";
      st.style.height = "";
      st.style.position = "";
      st.style.margin = "";
      st.style.transform = "";
      st.style.maxWidth = "";
    };
    const pinToView = () => {
      const v = view();
      if (st.parentElement !== d.body) d.body.appendChild(st);
      st.classList.add("is-pinned");
      st.classList.remove("is-exited");
      st.style.position = "fixed";
      st.style.top = v.top + "px";
      st.style.left = v.left + "px";
      st.style.right = "auto";
      st.style.width = v.w + "px";
      st.style.height = v.h + "px";
      st.style.maxWidth = "100%";
      st.style.margin = "0";
      st.style.transform = "none";
    };
    const place = () => {
      if (reduce) {
        if (st.parentElement !== jump) jump.appendChild(st);
        st.classList.remove("is-pinned", "is-exited");
        clearPinStyle();
        pinState = "idle";
        return;
      }
      const r = jump.getBoundingClientRect();
      const start = startTop();
      const end = start - pinRange();
      let next;
      if (r.top > start + 0.5) next = "idle";
      else if (r.top > end - 0.5) next = "pinned";
      else next = "exited";
      if (next === "pinned") {
        const prev = st.getBoundingClientRect();
        pinToView();
        const now = st.getBoundingClientRect();
        if (next !== pinState || Math.abs(now.width - prev.width) > 0.5 || Math.abs(now.height - prev.height) > 0.5) {
          size();
        }
      } else if (next !== pinState) {
        if (st.parentElement !== jump) jump.appendChild(st);
        st.classList.toggle("is-pinned", false);
        st.classList.toggle("is-exited", next === "exited");
        clearPinStyle();
        size();
      }
      pinState = next;
    };
    function petal(len, wid, curl) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(wid, -len * 0.25, wid * 0.9 * curl, -len * 0.75, 0, -len);
      ctx.bezierCurveTo(-wid * 0.9 * curl, -len * 0.75, -wid, -len * 0.25, 0, 0);
      ctx.closePath();
    }
    function drawFlower(f, g, e, t, fade) {
      const [fx, fy, fs, rot, hue, np, delay, kind] = f;
      const gr = es(seg(g, delay, delay + 0.55));
      if (gr <= 0) return;
      const m = Math.min(W, H), x = fx * W, y = fy * H, S = fs * m * (small ? 1.25 : 1) * (0.15 + 0.85 * gr);
      if (fx !== 0.5 || fy !== 0.5) {
        ctx.save();
        ctx.globalAlpha = fade * gr;
        ctx.lineCap = "round";
        const sx = x + Math.sin(rot) * S * 0.2, sy = y + S * 0.15;
        const ex = x + (fx < 0.5 ? -1 : 1) * S * 0.6, ey = y + S * 1.7;
        for (const [w, a] of [[7, 0.14], [2, 0.75]]) {
          ctx.strokeStyle = `hsla(${hue + 20},100%,65%,${a})`;
          ctx.lineWidth = w;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.quadraticCurveTo(x + (fx < 0.5 ? 1 : -1) * S * 0.4, y + S * 0.9, ex, ey);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(x + (fx < 0.5 ? 0.2 : -0.2) * S, y + S * 0.7);
          ctx.quadraticCurveTo(x + (fx < 0.5 ? 0.9 : -0.9) * S, y + S * 0.6, x + (fx < 0.5 ? 0.8 : -0.8) * S, y + S * 0.25 * (1 + 0.2 * Math.sin(t * 1.5)));
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot + Math.sin(t * 0.6 + fx * 5) * 0.03 * gr);
      const open = es(seg(gr, 0.05, 1));
      let head = null;
      for (const layer of [0, 1, 2]) {
        const n = layer === 2 ? Math.max(5, np - 4) : np;
        const len = S * (layer === 0 ? 1 : layer === 1 ? 0.82 : 0.55);
        const wid = len * (kind === "lily" ? 0.22 : 0.3) * (layer === 2 ? 0.8 : 1);
        const spread = (kind === "lily" ? 1.5 : 1.25) * (layer === 0 ? 1 : layer === 1 ? 0.75 : 0.45) * open + 0.08;
        for (let i = 0; i < n; i++) {
          const k = n > 1 ? i / (n - 1) - 0.5 : 0;
          const ang = k * spread * 2 + (layer === 1 ? spread / n : 0);
          if (kind === "lotus" && Math.abs(ang) > 2.4) continue;
          const h = (hue + k * 80 * (0.4 + e) + layer * 25 + e * Math.sin(t * 2 + i) * 25 + 360) % 360;
          const h2 = (h + 160 * e + 40) % 360;
          ctx.save();
          ctx.rotate(ang);
          const L = len * (1 - Math.abs(k) * 0.25) * (0.55 + 0.45 * open);
          petal(L, wid, 1.1);
          const lg = ctx.createLinearGradient(0, 0, 0, -L);
          lg.addColorStop(0, `hsla(${h2},100%,62%,${0.35 * fade})`);
          lg.addColorStop(0.6, `hsla(${h},100%,60%,${0.16 * fade})`);
          lg.addColorStop(1, `hsla(${h},100%,75%,${0.32 * fade})`);
          ctx.fillStyle = lg;
          ctx.fill();
          const fl = 1 - e * 0.35 * rnd();
          ctx.strokeStyle = `hsla(${h},100%,62%,${0.22 * fade * fl})`;
          ctx.lineWidth = small ? 5 : 7;
          ctx.stroke();
          ctx.strokeStyle = `hsla(${h},100%,${78 + 12 * e}%,${0.95 * fade * fl})`;
          ctx.lineWidth = small ? 1.3 : 1.6;
          ctx.stroke();
          ctx.restore();
        }
      }
      ctx.restore();
      return { x, y, S, gr };
    }
    function draw(now) {
      if (!reduce) place();
      if (!W) size();
      const p = reduce ? 1 : prog();
      const g = p;
      const e = p;
      const t = (now || 0) / 1000;
      const m = Math.min(W, H);
      const fade = 1;
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, W, H);
      // sparks
      for (const s of SPARK) {
        const a = 0.15 + 0.65 * p * (0.5 + 0.5 * Math.sin(t * 3 + s.ph));
        ctx.fillStyle = `hsla(${s.h},100%,70%,${a * fade})`;
        ctx.beginPath();
        ctx.arc(s.x * W, s.y * H, s.s * (small ? 0.8 : 1.1), 0, TAU);
        ctx.fill();
      }
      const heads = [];
      for (let i = FL.length - 1; i >= 0; i--) {
        const h = drawFlower(FL[i], g, e, t, fade);
        if (h) heads.push(h);
      }
      // electric arcs between neighbouring flower heads
      if (heads.length > 1) {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.lineCap = "round";
        for (let i = 0; i < heads.length; i++) {
          const a = heads[i], b = heads[(i + 1) % heads.length];
          const mid = 0.5 * (a.gr + b.gr);
          if (mid < 0.15) continue;
          ctx.strokeStyle = `hsla(${200 + i * 25},100%,70%,${0.18 * mid})`;
          ctx.lineWidth = small ? 1 : 1.6;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.quadraticCurveTo((a.x + b.x) / 2 + Math.sin(t + i) * 30, (a.y + b.y) / 2, b.x, b.y);
          ctx.stroke();
        }
        ctx.restore();
      }
      // centre light, then Covenant emerges
      const k = es(seg(g, 0.45, 0.92));
      const light = 0.4 + 0.6 * Math.max(0, Math.sin(t * 2) * 0.15 + k);
      const cx = 0.5 * W, cy = 0.5 * H;
      const pr = m * (0.006 + 0.05 * light + 0.08 * k) * (1 + 0.08 * Math.sin(t * 5) * e);
      const pg = ctx.createRadialGradient(cx, cy, 0, cx, cy, pr * 6);
      pg.addColorStop(0, `rgba(255,255,255,${0.6 + 0.4 * light})`);
      pg.addColorStop(0.18, `hsla(186,100%,75%,${0.55 * light + 0.2})`);
      pg.addColorStop(1, "hsla(300,100%,60%,0)");
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(cx, cy, pr * 6, 0, TAU);
      ctx.fill();
      if (k > 0) {
        const fs = Math.round(m * (0.07 + 0.11 * k));
        ctx.font = `800 ${fs}px Outfit, "Instrument Sans", system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const ty = cy + (1 - k) * m * 0.04;
        ctx.globalAlpha = k;
        ctx.lineJoin = "round";
        for (const [w, c] of [[fs * 0.16, "rgba(133,55,253,.35)"], [fs * 0.08, "rgba(0,249,253,.6)"]]) {
          ctx.strokeStyle = c;
          ctx.lineWidth = w;
          ctx.strokeText("Covenant", cx, ty);
        }
        ctx.fillStyle = "#ffffff";
        ctx.fillText("Covenant", cx, ty);
        ctx.globalAlpha = 1;
      }
    }
    let vis = false, raf = 0;
    const loop = (now) => { raf = 0; draw(now); if (vis && !reduce) raf = requestAnimationFrame(loop); };
    size();
    const onRelayout = () => { size(); draw(performance.now()); };
    addEventListener("resize", onRelayout);
    addEventListener("scroll", () => { if (!reduce) place(); if (reduce) draw(0); }, { passive: true });
    if (window.visualViewport) {
      visualViewport.addEventListener("resize", onRelayout);
      visualViewport.addEventListener("scroll", () => { if (!reduce) place(); }, { passive: true });
    }
    new IntersectionObserver((es) => {
      vis = es[0].isIntersecting;
      if (vis && !raf) raf = requestAnimationFrame(loop);
    }).observe(jump);
    d.fonts && d.fonts.ready.then(() => draw(performance.now()));
    draw(performance.now());
  })();

  // ---- devices carousel (scroll-driven horizontal) — Gio300/botbar-site app.js ----
  (() => {
    const sec = $("#devices");
    if (!sec) return;
    const tr = $("#dvTrack"), dv = $$("#dvTrack .dv"), dots = $("#dvDots");
    const T = [
      ["Phone.", "A coin page on the phone you already use."],
      ["Smart glasses.", "A glance at the stamp, hands free."],
      ["Watch.", "The score, on your wrist."],
      ["Laptop.", "The command center on a big screen."],
      ["Tablet.", "Room to review a deal and say OK."],
    ];
    dv.forEach(() => dots.appendChild(document.createElement("i")));
    let cur = -1;
    const tick = () => {
      if (reduce) {
        tr.style.transform = "none";
        dv.forEach((el) => el.classList.add("on"));
        [...dots.children].forEach((el) => el.classList.add("on"));
        return;
      }
      const r = sec.getBoundingClientRect(), p = Math.max(0, Math.min(1, -r.top / (r.height - innerHeight)));
      const x = p * (dv.length - 1);
      tr.style.transform = `translateX(${-x * 20}%)`;
      const i = Math.round(x);
      if (i !== cur) {
        cur = i;
        dv.forEach((el, k) => el.classList.toggle("on", k == i));
        [...dots.children].forEach((el, k) => el.classList.toggle("on", k == i));
        $("#dvTitle").textContent = T[i][0];
        $("#dvLine").textContent = T[i][1];
      }
    };
    addEventListener("scroll", tick, { passive: true });
    addEventListener("resize", tick);
    tick();
  })();

  // ---- watch raise / wake (kloudy.ai bww-surfaces.js surfFrame) ----
  (() => {
    const watchTrack = d.querySelector(".sf-watch-track");
    const watch = d.querySelector(".sf-watch");
    if (!watch || !watchTrack) return;
    const set = (el, k, v) => el && el.style.setProperty(k, String(v));
    const trackP = (el) => {
      const r = el.getBoundingClientRect();
      return clamp(-r.top / Math.max(1, r.height - innerHeight));
    };
    const frame = () => {
      if (reduce) {
        set(watch, "--raise", 1);
        set(watch, "--wake", 1);
        set(watch, "--rx", 0);
        set(watch, "--ry", 0);
        set(watch, "--rz", 0);
        return;
      }
      const p = trackP(watchTrack);
      const raise = ease(seg(p, 0, 0.35)), wake = seg(p, 0.3, 0.42);
      set(watch, "--raise", raise.toFixed(3));
      set(watch, "--wake", wake.toFixed(3));
      const sway = Math.sin(p * Math.PI * 3);
      set(watch, "--rx", ((1 - raise) * 58 + sway * 6).toFixed(2));
      set(watch, "--ry", (Math.sin(p * Math.PI * 2) * 18).toFixed(2));
      set(watch, "--rz", ((1 - raise) * -22 + sway * 3).toFixed(2));
    };
    let raf = 0;
    addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; frame(); }); }, { passive: true });
    addEventListener("resize", frame);
    frame();
    const screen = d.querySelector(".sf-screen");
    const cap = d.querySelector(".sf-caption");
    const LINE = "Sealed by quantum stamp.";
    if (screen) {
      screen.addEventListener("click", () => {
        watch.classList.add("speaking");
        if (cap) cap.textContent = LINE;
        setTimeout(() => watch.classList.remove("speaking"), 2400);
      });
    }
  })();

  // ---- Bell-score gauge ----
  (() => {
    const svg = $("#bellGauge");
    if (!svg) return;
    const arc = $("#bellArc");
    const needle = $("#bellNeedle");
    const S = 2.63, CLASSICAL = 2, MAX = 2 * Math.SQRT2; // Tsirelson bound ~2.828
    const polar = (val) => {
      const t = clamp(val / MAX);
      const ang = Math.PI * (1 - t); // left (0) to right (max)
      const cx = 160, cy = 150, r = 110;
      return [cx + r * Math.cos(ang), cy - r * Math.sin(ang), ang];
    };
    const setVal = (v) => {
      const [x, y, ang] = polar(v);
      if (needle) {
        needle.setAttribute("x2", x.toFixed(1));
        needle.setAttribute("y2", y.toFixed(1));
        needle.setAttribute("transform", `rotate(${((Math.PI - ang) * 180) / Math.PI} 160 150)`);
      }
      // stroke length as fraction of semicircle
      if (arc) {
        const len = Math.PI * 110;
        const t = clamp(v / MAX);
        arc.style.strokeDasharray = `${(len * t).toFixed(1)} ${len.toFixed(1)}`;
      }
    };
    const run = () => {
      const r = svg.getBoundingClientRect();
      const p = clamp((innerHeight * 0.8 - r.top) / (innerHeight * 0.5));
      setVal(reduce ? S : S * ease(p));
    };
    setVal(0);
    addEventListener("scroll", run, { passive: true });
    addEventListener("resize", run);
    run();
  })();

  // ---- interactive mocks ----
  const wallet = $("#walletMock");
  if (wallet) {
    wallet.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-wallet]");
      if (!btn) return;
      $$("[data-wallet]", wallet).forEach((b) => b.setAttribute("aria-pressed", "false"));
      btn.setAttribute("aria-pressed", "true");
      wallet.classList.add("is-on");
      const name = btn.getAttribute("data-wallet");
      const out = $("#walletHappy");
      if (out) out.innerHTML = `<strong>Your website now offers this.</strong> Visitors can connect ${name} on your own site and open the coin page from there. Covenchain doesn’t hold the keys or take the payment.`;
    });
  }

  const hashForm = $("#hashFlow");
  if (hashForm) {
    const input = $("#hashName");
    const tagEl = $("#hashTag");
    const boom = $("#hashBoom");
    const tagFor = (raw) => {
      if (window.CovenchainHashtags && window.CovenchainHashtags.coinHashtag) {
        return window.CovenchainHashtags.coinHashtag(raw);
      }
      const s = (raw || "").replace(/[^A-Za-z0-9]+/g, "");
      if (!s) return "";
      const slug = s.replace(/COV$/i, "");
      return slug ? "#" + slug[0].toUpperCase() + slug.slice(1) + "COV" : "";
    };
    const refresh = () => { tagEl.textContent = tagFor(input.value) || "#…"; };
    input.addEventListener("input", refresh);
    refresh();
    $("#hashCopy")?.addEventListener("click", async () => {
      const t = tagFor(input.value);
      if (!t) return;
      try { await navigator.clipboard.writeText(t); } catch {}
      boom.textContent = "Boom. " + t + " is ready to paste.";
      boom.classList.remove("pop");
      void boom.offsetWidth;
      boom.classList.add("pop");
    });
  }

  $("#npxCopy")?.addEventListener("click", async () => {
    const t = "npx covenchain";
    try { await navigator.clipboard.writeText(t); } catch {}
    const n = $("#npxBoom");
    if (n) { n.textContent = "Copied. Run it in your own project."; n.classList.add("pop"); }
  });

  // two-click re-agree mock
  const ra = $("#reagreeMock");
  if (ra) {
    const show = (id) => {
      $$(".reagree-step", ra).forEach((s) => s.classList.toggle("on", s.id === id));
    };
    ra.addEventListener("click", (e) => {
      const go = e.target.closest("[data-reagree]");
      if (!go) return;
      show(go.getAttribute("data-reagree"));
    });
  }


  // ---- opening explainer mocks ----
  (() => {
    const stamp = $("#stampMock");
    if (stamp) {
      let step = 0;
      const happy = $("#stampHappy");
      const paint = () => {
        $$("[data-stamp-step]", stamp).forEach((el) => {
          el.classList.toggle("on", Number(el.getAttribute("data-stamp-step")) <= step);
        });
        if (step === 0) {
          stamp.classList.remove("is-on");
          if (happy) happy.innerHTML = "";
        } else if (step === 1) {
          stamp.classList.add("is-on");
          if (happy) happy.innerHTML = "<strong>Quantum stamp.</strong> Your device’s fingerprint went into the batch. Job dc3th2lhdvas73boi770 on ibm_kingston witnessed it. CHSH S = 2.630, above the classical limit of 2. PASS.";
        } else {
          stamp.classList.add("is-on");
          if (happy) happy.innerHTML = "<strong>The record is sealed.</strong> A quantum computer sat between the agreement and the record, and the copy goes out to every mirror. Faking it is not an option. See <a href=\"#proof\">Proof it ran</a>.";
        }
      };
      $("#stampGo")?.addEventListener("click", () => {
        step = step >= 2 ? 0 : step + 1;
        paint();
      });
    }

    const phys = $("#physicsMock");
    if (phys) {
      phys.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-physics]");
        if (!btn) return;
        const which = btn.getAttribute("data-physics");
        $$("[data-physics]", phys).forEach((b) => b.setAttribute("aria-pressed", b === btn ? "true" : "false"));
        $$("[data-physics-pane]", phys).forEach((p) => p.classList.toggle("on", p.getAttribute("data-physics-pane") === which));
      });
    }

    const kbBtn = $("#kbJoin");
    if (kbBtn) {
      kbBtn.addEventListener("click", () => {
        const phone = d.querySelector(".kb-phone");
        const size = $("#kbSize");
        const sub = $("#kbSub");
        const happy = $("#kbHappy");
        phone?.classList.add("is-on");
        if (size) size.textContent = "1.8 KB";
        if (sub) sub.textContent = "You’re part of the verification.";
        $("#kbMock")?.classList.add("is-on");
        if (happy) happy.innerHTML = "<strong>You’re on the network.</strong> Every person carries less than two kilobytes and becomes part of the verification itself.";
      });
    }

    const halfBtn = $("#halfGo");
    if (halfBtn) {
      halfBtn.addEventListener("click", () => {
        ["halfTrade", "halfIn", "halfOut"].forEach((id, i) => {
          const el = $("#" + id);
          if (!el) return;
          el.classList.remove("on");
          setTimeout(() => el.classList.add("on"), 180 * (i + 1));
        });
        $$(".verifier", $("#halfVerifiers") || d).forEach((el, i) => {
          el.classList.remove("on");
          setTimeout(() => el.classList.add("on"), 700 + 140 * i);
        });
        const mock = $("#halfMock");
        const happy = $("#halfHappy");
        mock?.classList.add("is-on");
        if (happy) happy.innerHTML = "<strong>Split across whoever verified.</strong> The platform fee is 1.5% when you buy and 1.5% when you sell. The pay for checking work is split across whoever verified. Your phone earns for staying connected and handling small validations as a low-level verifier.";
      });
    }

    const launch = $("#launchMock");
    if (launch) {
      const ranks = $("#launchRanks");
      launch.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-place]");
        if (!btn || !ranks) return;
        $$("[data-place]", launch).forEach((b) => b.setAttribute("aria-pressed", b === btn ? "true" : "false"));
        const mine = $("#launchMine");
        if (mine && ranks.firstElementChild !== mine) ranks.insertBefore(mine, ranks.firstElementChild);
        $$("#launchRanks li").forEach((li) => li.classList.toggle("up", li.id === "launchMine"));
        if (mine) {
          mine.querySelector(".rank-meta").textContent = "traffic rising";
        }
        // renumber labels visually via CSS? update names prefix
        [...ranks.children].forEach((li, i) => {
          const name = li.querySelector(".rank-name");
          if (!name) return;
          const ticker = name.textContent.replace(/^\d+\.\s*/, "");
          name.textContent = (i + 1) + ". " + ticker.replace(/^\d+\.\s*/, "");
        });
        launch.classList.add("is-on");
        const place = btn.getAttribute("data-place");
        const happy = $("#launchHappy");
        if (happy) happy.innerHTML = `<strong>#LANTR is at the top.</strong> You attached it to ${place}. Traffic to your page is traffic to your coin, and what’s getting attention rises in the rankings.`;
      });
    }

    $("#buildCopy")?.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText("npx covenchain"); } catch {}
      const mock = $("#buildMock");
      const happy = $("#buildHappy");
      mock?.classList.add("is-on");
      if (happy) happy.innerHTML = "<strong>Copied.</strong> One line — npx covenchain — and your IDE already knows how to build it.";
    });
    const tools = $("#buildTools");
    if (tools) {
      tools.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-tool]");
        if (!btn) return;
        $$("[data-tool]", tools).forEach((b) => b.setAttribute("aria-pressed", b === btn ? "true" : "false"));
        const mock = $("#buildMock");
        const happy = $("#buildHappy");
        mock?.classList.add("is-on");
        const tool = btn.getAttribute("data-tool");
        if (happy) happy.innerHTML = `<strong>${tool} can build it.</strong> You select what you want. No API keys to hunt down, nothing to configure. Add your own costs on top. Set your own percentage rates. It’s yours.`;
      });
    }

    const compare = $("#compareMock");
    if (compare) {
      const setCompare = (which) => {
        $$("[data-compare]", compare).forEach((b) => b.setAttribute("aria-pressed", b.getAttribute("data-compare") === which ? "true" : "false"));
        const happy = $("#compareHappy");
        compare.classList.add("is-on");
        if (!happy) return;
        if (which === "agree") {
          happy.innerHTML = "<strong>People agree.</strong> Every deal waits for a 100% verifier match. Until they all agree, the batch stays open.";
        } else {
          happy.innerHTML = "<strong>Physics seals it.</strong> A Bell test on IBM quantum hardware stamps the batch. No key or code is ever created. Software can lie about what it did; physics can’t.";
        }
      };
      compare.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-compare]");
        if (!btn) return;
        setCompare(btn.getAttribute("data-compare"));
      });
      setCompare("seal");
    }

    const houseBtn = $("#houseGo");
    if (houseBtn) {
      houseBtn.addEventListener("click", () => {
        const mock = $("#houseMock");
        const happy = $("#houseHappy");
        mock?.classList.add("is-on");
        if (happy) happy.innerHTML = "<strong>The house won.</strong> On Covenchain, 1% of the platform fee goes to Covenant and 0.5% goes to the people on the network who made the trade possible. The platform fee is 1.5% when you buy and 1.5% when you sell.";
      });
    }
  })();

  // toc current

  const hashId = (href) => {
    const i = (href || "").indexOf("#");
    return i >= 0 ? href.slice(i + 1) : "";
  };

  // Section links in the hamburger: close is handled in site.js.
  // Scroll the page after the menu has closed.
  $$("#site-nav .nav-drop-list a").forEach((link) => {
    link.addEventListener("click", (e) => {
      const id = hashId(link.getAttribute("href"));
      const el = document.getElementById(id);
      if (!el) return;
      e.preventDefault();
      history.pushState(null, "", "#" + id);
      const go = () => {
        const header = d.querySelector(".site-header");
        const band = header ? header.getBoundingClientRect().height : 0;
        const y = el.getBoundingClientRect().top + scrollY - band - 8;
        scrollTo({ top: Math.max(0, y), behavior: reduce ? "auto" : "smooth" });
      };
      setTimeout(go, 60);
    });
  });

  const jumpHash = () => {
    const id = hashId(location.hash);
    const el = id && document.getElementById(id);
    if (!el) return;
    const header = d.querySelector(".site-header");
    const band = header ? header.getBoundingClientRect().height : 0;
    const y = el.getBoundingClientRect().top + scrollY - band - 8;
    scrollTo({ top: Math.max(0, y), behavior: "auto" });
  };
  addEventListener("load", () => { setTimeout(jumpHash, 50); setTimeout(jumpHash, 300); });
  if (d.readyState === "complete") { setTimeout(jumpHash, 50); setTimeout(jumpHash, 300); }

  const tocLinks = $$("#site-nav .nav-drop-list a");
  const targets = tocLinks.map((a) => document.getElementById(hashId(a.getAttribute("href")))).filter(Boolean);
  const tocTick = () => {
    let cur = targets[0];
    for (const el of targets) {
      if (el.getBoundingClientRect().top < innerHeight * 0.35) cur = el;
    }
    if (!cur) return;
    tocLinks.forEach((a) => a.setAttribute("aria-current", hashId(a.getAttribute("href")) === cur.id ? "true" : "false"));
  };

  const onScroll = () => { paintAccent(); tocTick(); };
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();
})();
