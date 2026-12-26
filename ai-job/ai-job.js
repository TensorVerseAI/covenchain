/* "What AI Job Would You Be Best At?" — bright social quiz.
   Everything runs in the browser. A photo the player picks never leaves the device:
   it is drawn onto a <canvas> here and only saved or shared when the player chooses.
   A profile picture can be passed in by link (?avatar=<https image url>&name=<name>),
   for example from a connected social profile; if it can't be loaded, a happy
   illustrated avatar is used instead. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var SITE = "https://covenchain.xyz";
  var GAME_URL = SITE + "/ai-job";
  var SHORT_URL = "covenchain.xyz/ai-job";

  var LANES = ["creator", "builder", "architect", "community", "host"];
  var JOBS = {
    creator: {
      title: "AI Content Creator", emoji: "🎬", tint: "#ffe3ec", accent: "#ec4899", accent2: "#fb923c",
      read: "{who} {have} a natural spark for stories, color, and good vibes. You notice what makes people smile and know how to share it, which is exactly what great content creators do with AI tools by their side.",
      read2: "Brands would love your warm, upbeat voice.",
      brand: "quantcap", ctaUrl: "https://quantcapapp.com/", ctaLabel: "Create with QuantCap",
      nextTitle: "Turn your creativity into paid brand work",
      nextText: "QuantCap is a content creator marketplace that connects creators with U.S.-listed companies. Bring your ideas, make content, and get connected.",
      captionBrand: "QuantCap"
    },
    builder: {
      title: "AI Brand & Business Builder", emoji: "🏪", tint: "#fff7cc", accent: "#f59e0b", accent2: "#f97316",
      read: "{who} {see} the big picture and love turning an idea into something real. Your energy, care for customers, and can-do spirit would make you a standout AI Brand & Business Builder.",
      read2: "Give you a dream and a little help from AI, and you'll build a brand people remember.",
      brand: "covenchain", ctaUrl: SITE + "/", ctaLabel: "Build on Covenchain",
      nextTitle: "Build your brand and your community",
      nextText: "Start your own community on Covenchain, invite your people, and grow your brand together.",
      captionBrand: "Covenchain"
    },
    architect: {
      title: "AI Software & App Architect", emoji: "💻", tint: "#e0f2fe", accent: "#0ea5e9", accent2: "#8b5cf6",
      read: "{who} {love} figuring out how things work and making them better. Your curiosity, logic, and creative problem-solving would make you a brilliant AI Software & App Architect.",
      read2: "You'd design apps and tools that make everyday life easier and more fun.",
      brand: "covenchain", ctaUrl: SITE + "/builders.html", ctaLabel: "See the builder tools",
      nextTitle: "Build the next bright idea",
      nextText: "Explore the builder tools from TensorVerse and Covenchain and start making apps people love.",
      captionBrand: "Covenchain"
    },
    community: {
      title: "AI Community Strategist", emoji: "🤝", tint: "#dcfce7", accent: "#10b981", accent2: "#0ea5e9",
      read: "{who} {bring} people together like sunshine brings out a smile. Your kindness, listening ear, and gift for making everyone feel welcome would make you an amazing AI Community Strategist.",
      read2: "With AI helping behind the scenes, you'd grow circles of friends into thriving communities.",
      brand: "covenchain", ctaUrl: SITE + "/", ctaLabel: "Grow with Covenchain Collab",
      nextTitle: "Grow your community with Collab",
      nextText: "Collab with Covenchain to get featured, reach more people, and earn bonus ranking for your community.",
      captionBrand: "Covenchain"
    },
    host: {
      title: "AI Launch Host", emoji: "🎉", tint: "#f3e8ff", accent: "#8b5cf6", accent2: "#ec4899",
      read: "{who} {know} how to make a moment feel special. Your enthusiasm, confidence, and gift for getting people excited would make you a fantastic AI Launch Host.",
      read2: "From the first hello to the big reveal, you'd make every launch feel like a celebration.",
      brand: "covenchain", ctaUrl: SITE + "/", ctaLabel: "Host your launch on Covenchain",
      nextTitle: "Throw the launch everyone's invited to",
      nextText: "Bring your crowd to Covenchain, share your card, and celebrate your next big launch together.",
      captionBrand: "Covenchain"
    }
  };

  var QUESTIONS = [
    { q: "Your perfect sunny Saturday looks like…", a: [
      ["creator", "🎬", "Filming a fun day out and sharing the best parts"],
      ["builder", "🏪", "Planning a cheerful pop-up for friends and neighbors"],
      ["architect", "💻", "Making a tiny app that makes someone's day easier"],
      ["community", "🤝", "Hosting a picnic where everyone gets a turn to shine"],
      ["host", "🎉", "Counting down to a big reveal with a happy crowd"]] },
    { q: "Friends come to you when…", a: [
      ["creator", "📸", "They need a story told with heart and style"],
      ["builder", "💡", "They want to turn a dream into a real brand"],
      ["architect", "🧩", "Something needs to be figured out and built"],
      ["community", "🫶", "The group needs someone to bring people together"],
      ["host", "📣", "A launch needs hype and a warm welcome"]] },
    { q: "Pick the thing that makes you light up:", a: [
      ["creator", "🌈", "A camera, a caption, and a big smile"],
      ["builder", "🛍️", "A bright shop sign and a happy customer"],
      ["architect", "⚙️", "A clean screen and a clever new feature"],
      ["community", "🤗", "A collab where two crews become one"],
      ["host", "🎊", "Confetti, music, and a crowd cheering"]] },
    { q: "Choose your superpower:", a: [
      ["creator", "✨", "Making people feel seen and celebrated"],
      ["builder", "🌱", "Growing a small idea into a neighborhood favorite"],
      ["architect", "🛠️", "Designing tools people love to use"],
      ["community", "🔗", "Connecting people who should totally meet"],
      ["host", "🌟", "Getting a whole crowd excited together"]] },
    { q: "On a dream team, you'd be the one who…", a: [
      ["creator", "🎤", "Is the voice and the face of the story"],
      ["builder", "🧭", "Sets the vision and keeps everyone moving"],
      ["architect", "🧱", "Builds it and makes sure it works"],
      ["community", "💬", "Keeps everyone talking, sharing, and coming back"],
      ["host", "🎈", "Welcomes everyone in and hypes the big day"]] },
    { q: "If AI could help you make one thing first, you'd make…", a: [
      ["creator", "🎥", "A bright, feel-good video series"],
      ["builder", "🏷️", "A brand people remember and love"],
      ["architect", "📱", "An app that saves people time"],
      ["community", "🏆", "A fun community challenge everyone can join"],
      ["host", "🚀", "A launch party for a brand-new idea"]] }
  ];

  var state = { i: 0, answers: [], name: "", order: [] };
  var photo = null, socialPhoto = null, current = null;

  function cleanName(s) { return String(s || "").replace(/[^\p{L}\p{M}' .-]/gu, "").trim().slice(0, 18); }
  function show(name) {
    document.querySelectorAll(".aj-screen").forEach(function (el) {
      var on = el.getAttribute("data-screen") === name;
      el.hidden = !on; el.classList.toggle("is-on", on);
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function shuffle(arr) { var a = arr.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  function start() {
    state.name = cleanName($("ajName").value);
    state.i = 0; state.answers = [];
    renderRound(); show("round");
  }
  function renderRound() {
    var Q = QUESTIONS[state.i];
    $("ajRoundLabel").textContent = "Question " + (state.i + 1) + " of " + QUESTIONS.length;
    $("ajQuestion").textContent = Q.q;
    document.querySelectorAll(".aj-progress span").forEach(function (s, k) { s.classList.toggle("is-done", k <= state.i); });
    var box = $("ajOptions"); box.innerHTML = "";
    shuffle(Q.a).forEach(function (opt) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "aj-option"; b.setAttribute("data-lane", opt[0]);
      var e = document.createElement("span"); e.className = "aj-emoji"; e.setAttribute("aria-hidden", "true"); e.textContent = opt[1];
      e.style.setProperty("--tint", JOBS[opt[0]].tint);
      var t = document.createElement("span"); t.textContent = opt[2];
      b.appendChild(e); b.appendChild(t);
      b.addEventListener("click", function () { answer(opt[0]); });
      box.appendChild(b);
    });
    $("ajBack").style.visibility = state.i ? "visible" : "hidden";
  }
  function answer(lane) {
    state.answers[state.i] = lane;
    state.i++;
    if (state.i < QUESTIONS.length) { renderRound(); window.scrollTo({ top: 0, behavior: "smooth" }); }
    else goPhoto();
  }
  function back() {
    if (!state.i) return;
    state.i--; state.answers.length = state.i; renderRound();
  }
  function score(answers) {
    var pts = {}; LANES.forEach(function (l) { pts[l] = 0; });
    answers.forEach(function (l) { pts[l] += 1; });
    var best = LANES[0];
    // Ties go to the lane the player picked most recently, so the result feels personal.
    LANES.forEach(function (l) { if (pts[l] > pts[best]) best = l; });
    var tied = LANES.filter(function (l) { return pts[l] === pts[best]; });
    if (tied.length > 1) { for (var k = answers.length - 1; k >= 0; k--) { if (tied.indexOf(answers[k]) >= 0) { best = answers[k]; break; } } }
    return best;
  }

  // ---------- photo step ----------
  function goPhoto() {
    $("ajName2").value = state.name;
    drawPreview(photo || socialPhoto);
    show("photo");
  }
  function drawPreview(img) {
    var c = $("ajPreview"), ctx = c.getContext("2d");
    ctx.clearRect(0, 0, 240, 240);
    ctx.save(); ctx.beginPath(); ctx.arc(120, 120, 120, 0, Math.PI * 2); ctx.clip();
    if (img && img.naturalWidth) drawCover(ctx, img, 0, 0, 240, 240);
    else drawIllustratedAvatar(ctx, 120, 120, 120, "host");
    ctx.restore();
  }
  function onFile(e) {
    var f = e.target.files && e.target.files[0]; if (!f) return;
    var url = URL.createObjectURL(f), im = new Image();
    im.onload = function () { photo = im; drawPreview(im); toast("Photo added! Tap “Make my card”."); };
    im.onerror = function () { toast("That photo didn’t open. Try another one."); };
    im.src = url;
  }
  function makeCard() {
    state.name = cleanName($("ajName2").value);
    finish(photo || socialPhoto);
  }

  // Social avatar from the link: ?avatar= / ?picture= / ?photo= (https only) and ?name=
  function readSocialParams() {
    var p = new URLSearchParams(location.search);
    var n = cleanName(p.get("name") || "");
    if (n) { $("ajName").value = n; state.name = n; }
    var src = p.get("avatar") || p.get("picture") || p.get("photo") || "";
    if (!/^https:\/\//i.test(src)) return;
    var im = new Image();
    im.crossOrigin = "anonymous";
    im.onload = function () {
      // Make sure the canvas stays exportable (no cross-origin taint).
      try { var t = document.createElement("canvas"); t.width = t.height = 4; var x = t.getContext("2d"); x.drawImage(im, 0, 0, 4, 4); t.toDataURL(); }
      catch (e) { return; }
      socialPhoto = im;
      $("ajUseSocial").hidden = false; $("ajSocialNote").hidden = false;
      $("ajPickLabel").classList.remove("aj-btn-primary"); $("ajPickLabel").classList.add("aj-btn-soft");
      if (!photo) drawPreview(im);
    };
    im.src = src;
  }

  // ---------- card painter (1200 x 630) ----------
  var logoImg = new Image(); logoImg.src = "quiz/brand/covenant-full-transparent-ink.png";
  function imgReady(im) { return im.complete && im.naturalWidth ? Promise.resolve() : new Promise(function (res) { im.onload = res; im.onerror = res; }); }
  function fontsReady() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    return Promise.all([
      document.fonts.load('600 80px "Fraunces"'), document.fonts.load('700 60px "Fraunces"'),
      document.fonts.load('500 40px "Instrument Sans"'), document.fonts.load('700 40px "Instrument Sans"')
    ]).catch(function () {});
  }
  function drawCover(ctx, img, x, y, w, h) {
    var iw = img.naturalWidth, ih = img.naturalHeight, s = Math.max(w / iw, h / ih), dw = iw * s, dh = ih * s;
    var oy = ih > iw ? Math.min(0, (h - dh) * 0.25) : (h - dh) / 2;
    ctx.drawImage(img, x + (w - dw) / 2, y + oy, dw, dh);
  }
  function wrap(ctx, text, maxW) {
    var words = text.split(" "), lines = [], line = "";
    words.forEach(function (w) { var t = line ? line + " " + w : w; if (ctx.measureText(t).width > maxW && line) { lines.push(line); line = w; } else line = t; });
    if (line) lines.push(line); return lines;
  }
  function fitFont(ctx, text, weight, family, size, maxW) {
    do { ctx.font = weight + " " + size + "px " + family; if (ctx.measureText(text).width <= maxW) break; size -= 2; } while (size > 18);
    return size;
  }
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function star(ctx, x, y, r, color) {
    ctx.save(); ctx.translate(x, y); ctx.beginPath();
    for (var i = 0; i < 10; i++) { var rr2 = i % 2 ? r * 0.45 : r, a = -Math.PI / 2 + i * Math.PI / 5; ctx.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); }
    ctx.closePath(); ctx.fillStyle = color; ctx.fill(); ctx.restore();
  }
  function sunnyBackground(ctx, W, H, accent) {
    var g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, "#fff4cf"); g.addColorStop(0.45, "#ffe3ec"); g.addColorStop(1, "#d9f1ff");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // sun with soft rays, top right
    var sx = W - 120, sy = 40;
    ctx.save(); ctx.translate(sx, sy);
    for (var i = 0; i < 18; i++) { ctx.rotate(Math.PI * 2 / 18); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(900, -70); ctx.lineTo(900, 70); ctx.closePath(); ctx.fillStyle = "rgba(255,255,255,0.22)"; ctx.fill(); }
    ctx.restore();
    var sg = ctx.createRadialGradient(sx, sy, 10, sx, sy, 260); sg.addColorStop(0, "rgba(255,214,102,0.95)"); sg.addColorStop(0.5, "rgba(255,214,102,0.35)"); sg.addColorStop(1, "rgba(255,214,102,0)");
    ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H);
    var b1 = ctx.createRadialGradient(60, H - 20, 0, 60, H - 20, 420); b1.addColorStop(0, "rgba(255,143,177,0.35)"); b1.addColorStop(1, "rgba(255,143,177,0)");
    ctx.fillStyle = b1; ctx.fillRect(0, 0, W, H);
    // confetti
    var conf = [["#fb923c", 70, 70, 0.4], ["#f472b6", 330, 40, -0.3], ["#38bdf8", 520, 590, 0.8], ["#facc15", 1120, 560, 0.2], ["#34d399", 640, 30, 1.1], ["#a78bfa", 1150, 300, -0.6], ["#fb7185", 30, 330, 0.9], ["#fbbf24", 470, 600, 0.1]];
    conf.forEach(function (c) { ctx.save(); ctx.translate(c[1], c[2]); ctx.rotate(c[3]); ctx.fillStyle = c[0]; rr(ctx, -9, -5, 18, 10, 4); ctx.fill(); ctx.restore(); });
    star(ctx, 560, 70, 12, "rgba(251,191,36,0.9)"); star(ctx, 40, 560, 10, "rgba(244,114,182,0.8)"); star(ctx, 1160, 470, 9, "rgba(56,189,248,0.8)");
    // soft white panel
    ctx.save(); rr(ctx, 26, 26, W - 52, H - 52, 34); ctx.fillStyle = "rgba(255,255,255,0.62)"; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = "rgba(255,255,255,0.95)"; ctx.stroke(); ctx.restore();
    if (accent) { ctx.save(); rr(ctx, 26, 26, W - 52, 10, 5); ctx.fillStyle = accent; ctx.globalAlpha = 0.0; ctx.fill(); ctx.restore(); }
  }
  // Happy illustrated fallback avatar: sunny sky, smiling face.
  function drawIllustratedAvatar(ctx, cx, cy, r, lane) {
    var job = JOBS[lane] || JOBS.host;
    var g = ctx.createLinearGradient(cx, cy - r, cx, cy + r); g.addColorStop(0, "#bfe9ff"); g.addColorStop(1, "#fff1b8");
    ctx.fillStyle = g; ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.arc(cx + r * 0.55, cy - r * 0.55, r * 0.26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff"; [[-0.5, -0.45, 0.2], [0.35, 0.62, 0.16]].forEach(function (c) { ctx.beginPath(); ctx.arc(cx + c[0] * r, cy + c[1] * r, c[2] * r, 0, Math.PI * 2); ctx.fill(); });
    // shoulders
    ctx.fillStyle = job.accent; ctx.beginPath(); ctx.ellipse(cx, cy + r * 1.02, r * 0.78, r * 0.5, 0, Math.PI, 0); ctx.fill();
    // hair back
    ctx.fillStyle = "#5b3a29"; ctx.beginPath(); ctx.arc(cx, cy - r * 0.02, r * 0.56, 0, Math.PI * 2); ctx.fill();
    // face
    ctx.fillStyle = "#f6c7a1"; ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.02, r * 0.42, r * 0.48, 0, 0, Math.PI * 2); ctx.fill();
    // hair front
    ctx.fillStyle = "#5b3a29"; ctx.beginPath(); ctx.arc(cx, cy - r * 0.12, r * 0.45, Math.PI * 1.02, Math.PI * 1.98); ctx.fill();
    // cheeks
    ctx.fillStyle = "rgba(244,114,182,0.45)"; ctx.beginPath(); ctx.arc(cx - r * 0.24, cy + r * 0.12, r * 0.08, 0, Math.PI * 2); ctx.arc(cx + r * 0.24, cy + r * 0.12, r * 0.08, 0, Math.PI * 2); ctx.fill();
    // eyes
    ctx.fillStyle = "#2b2140"; ctx.beginPath(); ctx.arc(cx - r * 0.15, cy - r * 0.02, r * 0.045, 0, Math.PI * 2); ctx.arc(cx + r * 0.15, cy - r * 0.02, r * 0.045, 0, Math.PI * 2); ctx.fill();
    // smile
    ctx.strokeStyle = "#2b2140"; ctx.lineWidth = Math.max(3, r * 0.04); ctx.lineCap = "round";
    ctx.beginPath(); ctx.arc(cx, cy + r * 0.1, r * 0.2, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke();
  }

  function drawLaneIcon(ctx, lane, x, y, color) {
    ctx.save(); ctx.translate(x, y); ctx.fillStyle = color; ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.lineCap = "round"; ctx.lineJoin = "round";
    if (lane === "creator") { // camera
      rr(ctx, -22, -12, 44, 30, 6); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-10, -12); ctx.lineTo(-5, -20); ctx.lineTo(7, -20); ctx.lineTo(12, -12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(0, 3, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(0, 3, 4.5, 0, Math.PI * 2); ctx.fill();
    } else if (lane === "builder") { // shop with awning
      rr(ctx, -18, -2, 36, 22, 3); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-24, -4); ctx.lineTo(-18, -20); ctx.lineTo(18, -20); ctx.lineTo(24, -4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#ffffff";
      for (var i = -24; i < 24; i += 12) { ctx.fillRect(i + 6, -20, 5, 16); }
      ctx.fillRect(-6, 6, 12, 14);
    } else if (lane === "architect") { // laptop
      rr(ctx, -18, -18, 36, 26, 4); ctx.fill();
      ctx.fillStyle = "#ffffff"; rr(ctx, -14, -14, 28, 18, 2); ctx.fill();
      ctx.fillStyle = color; rr(ctx, -26, 10, 52, 7, 3); ctx.fill();
    } else if (lane === "community") { // heart
      ctx.beginPath(); ctx.moveTo(0, 20); ctx.bezierCurveTo(-30, 0, -22, -22, 0, -8); ctx.bezierCurveTo(22, -22, 30, 0, 0, 20); ctx.fill();
    } else { // party popper
      ctx.beginPath(); ctx.moveTo(-20, 22); ctx.lineTo(-6, -12); ctx.lineTo(12, 6); ctx.closePath(); ctx.fill();
      [[8, -18, 6], [20, -6, 5], [16, -24, 4], [-2, -24, 4.5]].forEach(function (c) { star(ctx, c[0], c[1], c[2], "#fbbf24"); });
      ctx.strokeStyle = "#f472b6"; ctx.beginPath(); ctx.moveTo(2, -8); ctx.quadraticCurveTo(14, -14, 22, -20); ctx.stroke();
    }
    ctx.restore();
  }

  function readText(job, name) {
    var who = name ? name + "," : "You", have;
    var t = job.read;
    if (name) t = t.replace("{who} {have}", name + ", you have").replace("{who} {see}", name + ", you see").replace("{who} {love}", name + ", you love").replace("{who} {bring}", name + ", you bring").replace("{who} {know}", name + ", you know");
    else t = t.replace("{who} {have}", "You have").replace("{who} {see}", "You see").replace("{who} {love}", "You love").replace("{who} {bring}", "You bring").replace("{who} {know}", "You know");
    return t + " " + job.read2;
  }

  function drawCard(canvas, res, img) {
    var ctx = canvas.getContext("2d"), W = 1200, H = 630;
    var job = JOBS[res.lane], name = res.name;
    canvas.width = W; canvas.height = H;
    sunnyBackground(ctx, W, H, job.accent);
    ctx.textBaseline = "alphabetic";

    // left: photo in bright circular frame
    var cx = 250, cy = 262, pr = 150;
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, pr + 22, 0, Math.PI * 2); ctx.fillStyle = "rgba(255,255,255,0.9)"; ctx.fill(); ctx.restore();
    var ring = ctx.createLinearGradient(cx - pr, cy - pr, cx + pr, cy + pr); ring.addColorStop(0, "#facc15"); ring.addColorStop(0.5, "#fb923c"); ring.addColorStop(1, "#f472b6");
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, pr + 13, 0, Math.PI * 2); ctx.fillStyle = ring; ctx.fill(); ctx.restore();
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, pr, 0, Math.PI * 2); ctx.closePath(); ctx.clip();
    if (img && img.naturalWidth) drawCover(ctx, img, cx - pr, cy - pr, pr * 2, pr * 2);
    else drawIllustratedAvatar(ctx, cx, cy, pr, res.lane);
    ctx.restore();
    // celebratory badge on the frame (drawn shapes, no emoji font needed)
    var bx = cx + pr * 0.74, byy = cy + pr * 0.74;
    ctx.save(); ctx.beginPath(); ctx.arc(bx, byy, 44, 0, Math.PI * 2); ctx.fillStyle = "#ffffff"; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = job.accent; ctx.stroke(); ctx.restore();
    drawLaneIcon(ctx, res.lane, bx, byy, job.accent);
    star(ctx, cx - pr - 18, cy - pr + 10, 16, "#fbbf24"); star(ctx, cx + pr + 22, cy - pr - 6, 12, "#f472b6");

    // name pill under photo
    var nameText = name || "That’s you!";
    ctx.font = '700 34px "Instrument Sans", sans-serif';
    var nw = Math.min(380, ctx.measureText(nameText).width + 64);
    fitFont(ctx, nameText, "700", '"Instrument Sans", sans-serif', 34, 320);
    nw = ctx.measureText(nameText).width + 64;
    rr(ctx, cx - nw / 2, 462, nw, 58, 29); ctx.fillStyle = "#ffffff"; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = "#fbbf24"; ctx.stroke();
    ctx.fillStyle = "#2b2140"; ctx.fillText(nameText, cx, 502);

    // right side
    var L = 470, R = 1130, maxW = R - L;
    ctx.textAlign = "left";
    // kicker badge
    var kick = "YOUR AI JOB MATCH";
    ctx.font = '700 22px "Instrument Sans", sans-serif';
    var kw = ctx.measureText(kick).width + 40;
    rr(ctx, L, 70, kw, 42, 21); ctx.fillStyle = job.accent; ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.fillText(kick, L + 20, 99);

    var head = (name ? name + ", you’d be a" : "You’d be a");
    ctx.fillStyle = "#6b4a1b"; ctx.font = '600 32px "Fraunces", Georgia, serif';
    ctx.fillText(head, L, 160);

    var ts = fitFont(ctx, job.title, "700", '"Fraunces", Georgia, serif', 64, maxW);
    var tg = ctx.createLinearGradient(L, 0, L + ctx.measureText(job.title).width, 0); tg.addColorStop(0, job.accent2); tg.addColorStop(1, job.accent);
    ctx.fillStyle = tg; ctx.fillText(job.title, L, 160 + ts + 6);

    var y = 160 + ts + 52;
    ctx.fillStyle = "#3b3054"; ctx.font = '500 27px "Instrument Sans", sans-serif';
    var lines = wrap(ctx, readText(job, name), maxW).slice(0, 5);
    lines.forEach(function (l, k) { ctx.fillText(l, L, y + k * 37); });
    y = y + lines.length * 37 + 14;

    // CTA pill
    var cta = job.ctaLabel + "  →  " + job.ctaUrl.replace("https://", "");
    ctx.font = '700 25px "Instrument Sans", sans-serif';
    var pw = Math.min(maxW, ctx.measureText(cta).width + 52);
    var py = Math.min(y, 520);
    rr(ctx, L, py, pw, 54, 27); var cg = ctx.createLinearGradient(L, 0, L + pw, 0); cg.addColorStop(0, job.accent2); cg.addColorStop(1, job.accent); ctx.fillStyle = cg; ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.fillText(cta, L + 26, py + 36);

    // footer
    ctx.font = '600 22px "Instrument Sans", sans-serif'; ctx.fillStyle = "#6b5f85";
    if (job.brand === "quantcap") {
      ctx.fillText("Play “What AI Job Would You Be Best At?” · QuantCap", 70, 580);
    } else {
      ctx.fillText("Play “What AI Job Would You Be Best At?” · " + SHORT_URL, 70, 580);
      if (logoImg.naturalWidth) { var lw = 150, lh = lw * logoImg.naturalHeight / logoImg.naturalWidth; ctx.drawImage(logoImg, W - 70 - lw, 580 - lh + 8, lw, lh); }
    }
    ctx.textAlign = "center";
  }

  function shareText(res) {
    var job = JOBS[res.lane], n = res.name;
    var lead = (n ? n + " is" : "I’m") + " a" + (/^[AEIOU]/.test(job.title) ? "n " : " ") + job.title + "! " + job.emoji;
    if (job.brand === "quantcap") {
      return lead + " Bright ideas, warm stories, and a gift for making people smile. What AI job would you be best at? Take the free quiz and make your own happy card! ☀️";
    }
    return lead + " What AI job would you be best at? Take the free quiz and make your own happy card: " + GAME_URL + " ☀️ #AIJobMatch #Covenchain";
  }

  function finish(img) {
    var lane = score(state.answers);
    current = { lane: lane, name: state.name, hasPhoto: !!(img && img.naturalWidth) };
    Promise.all([fontsReady(), imgReady(logoImg)]).then(function () {
      var job = JOBS[lane];
      drawCard($("ajCanvas"), current, img);
      var cap = shareText(current);
      $("ajCaption").value = cap;
      $("ajCardText").textContent = cap;
      $("ajResultTitle").textContent = (state.name ? state.name + ", you’d be a" + (/^[AEIOU]/.test(job.title) ? "n " : " ") : "You’d be a" + (/^[AEIOU]/.test(job.title) ? "n " : " ")) + job.title;
      var shareUrl = GAME_URL + "?utm_source=facebook&utm_medium=social&utm_campaign=ai_job" + (job.brand === "quantcap" ? "&lane=creator" : "");
      $("ajFb").href = "https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(shareUrl);
      $("ajCta").href = job.ctaUrl; $("ajCta").textContent = job.ctaLabel;
      $("ajNextTitle").textContent = job.nextTitle; $("ajNextText").textContent = job.nextText;
      $("ajNative").hidden = !navigator.share;
      toast("");
      show("result");
    });
  }

  function fileName() { return "ai-job-" + (current ? current.lane : "card") + ".png"; }
  function toBlob() { return new Promise(function (res) { $("ajCanvas").toBlob(res, "image/png"); }); }
  function toast(t) { var el = $("ajToast"); if (!el) return; el.textContent = t; clearTimeout(toast._t); toast._t = setTimeout(function () { el.textContent = ""; }, 3500); }
  function download() {
    toBlob().then(function (b) {
      var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = fileName();
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      toast("Saved! Add it to your Facebook or Instagram post.");
    });
  }
  function copy() {
    var t = $("ajCaption").value;
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { toast("Caption copied. Paste it into your post!"); })
      .catch(function () { $("ajCaption").select(); try { document.execCommand("copy"); toast("Caption copied."); } catch (e) { window.prompt("Copy this:", t); } });
  }
  function nativeShare() {
    toBlob().then(function (b) {
      var file = new File([b], fileName(), { type: "image/png" });
      var payload = { title: "What AI Job Would You Be Best At?", text: $("ajCaption").value };
      if (navigator.canShare && navigator.canShare({ files: [file] })) payload.files = [file];
      return navigator.share(payload);
    }).catch(function () {});
  }
  function again() {
    photo = null; $("ajPhoto").value = ""; $("ajCam").value = "";
    show("start");
  }

  function init() {
    if (!$("aijob")) return;
    readSocialParams();
    $("ajStart").addEventListener("click", start);
    $("ajName").addEventListener("keydown", function (e) { if (e.key === "Enter") start(); });
    $("ajBack").addEventListener("click", back);
    $("ajPhoto").addEventListener("change", onFile);
    $("ajCam").addEventListener("change", onFile);
    $("ajUseSocial").addEventListener("click", function () { photo = null; drawPreview(socialPhoto); toast("Using your profile picture."); });
    $("ajMake").addEventListener("click", makeCard);
    $("ajNoPhoto").addEventListener("click", function () { photo = null; socialPhoto = null; state.name = cleanName($("ajName2").value); finish(null); });
    $("ajDownload").addEventListener("click", download);
    $("ajCopy").addEventListener("click", copy);
    $("ajNative").addEventListener("click", nativeShare);
    $("ajAgain").addEventListener("click", again);
    $("ajCaption").addEventListener("focus", function () { $("ajCaption").select(); });
  }
  window.__aiJob = { score: score, drawCard: drawCard, jobs: JOBS, readText: readText, shareText: shareText, ready: function () { return Promise.all([fontsReady(), imgReady(logoImg)]); } };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
