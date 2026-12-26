/* Covenchain Web App · Creator & Groups Edition */
(function () {
  "use strict";

  var FEED_URL = "https://swxjtkbp04.execute-api.us-east-1.amazonaws.com/feed";
  var MOONBOTZ_URL = "https://qppr2ubmzl.execute-api.us-east-1.amazonaws.com/moonbotz";
  var APP_LINK = "https://covenchain.xyz/web-app/";
  var IDEAS_KEY = "covenchain-web-app-ideas";
  var BANNER_KEY = "covenchain-web-app-install-hidden";

  var $ = function (id) { return document.getElementById(id); };
  var toastTimer = null;
  function toast(text) {
    var t = $("toast");
    t.textContent = text;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); }, 1800);
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      ok ? resolve() : reject(new Error("copy failed"));
    });
  }

  /* ---------- Tabs ---------- */
  var TABS = ["groups", "explore", "moonbotz", "install"];
  var feedLoaded = false;
  function showTab(name, updateHash) {
    if (TABS.indexOf(name) === -1) name = "groups";
    TABS.forEach(function (t) {
      var panel = $("tab-" + t);
      var btn = $("nav-" + t);
      var on = t === name;
      panel.classList.toggle("active", on);
      panel.hidden = !on;
      btn.setAttribute("aria-selected", on ? "true" : "false");
    });
    if (updateHash) {
      try { history.replaceState(null, "", "#" + name); } catch (e) {}
    }
    window.scrollTo(0, 0);
    if (name === "explore" && !feedLoaded) loadFeed();
  }
  document.querySelectorAll(".bottom-nav [data-tab]").forEach(function (btn) {
    btn.addEventListener("click", function () { showTab(btn.getAttribute("data-tab"), true); });
  });
  document.querySelectorAll("[data-goto]").forEach(function (btn) {
    btn.addEventListener("click", function () { showTab(btn.getAttribute("data-goto"), true); });
  });

  /* ---------- Install ---------- */
  var deferredPrompt = null;
  var standalone = (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true;
  var banner = $("installBanner");
  try { if (standalone || localStorage.getItem(BANNER_KEY) === "1") banner.hidden = true; } catch (e) { if (standalone) banner.hidden = true; }
  if (standalone) $("installMini").hidden = true;

  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    deferredPrompt = e;
    $("installBtn").hidden = false;
    $("installBtnInfo").hidden = false;
  });
  window.addEventListener("appinstalled", function () {
    deferredPrompt = null;
    $("installBtn").hidden = true;
    $("installBtnInfo").hidden = true;
    banner.hidden = true;
    $("installMini").hidden = true;
    toast("Covenchain installed");
  });
  function runInstall() {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then(function () { deferredPrompt = null; $("installBtn").hidden = true; $("installBtnInfo").hidden = true; });
      return;
    }
    banner.hidden = false;
    banner.open = true;
    showTab("install", true);
  }
  $("installBtn").addEventListener("click", runInstall);
  $("installBtnInfo").addEventListener("click", runInstall);
  $("installMini").addEventListener("click", function () {
    if (deferredPrompt) { runInstall(); return; }
    banner.hidden = false;
    banner.open = true;
    banner.scrollIntoView({ behavior: "smooth", block: "start" });
  });
  $("dismissBanner").addEventListener("click", function () {
    banner.hidden = true;
    try { localStorage.setItem(BANNER_KEY, "1"); } catch (e) {}
  });

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("/web-app/sw.js", { scope: "/web-app/" }).catch(function () {});
    });
  }

  /* ---------- Groups & UGC ---------- */
  var GROUPS = [
    { name: "Dance Crew Hype", tag: "Dance", vibe: "Choreo drops, duets, and weekly group challenges.", campaign: "Friday Drop Challenge" },
    { name: "Comedy Clip Squad", tag: "Comedy", vibe: "Skits, reaction stitches, and punchline swaps.", campaign: "Best Punchline of the Week" },
    { name: "Music & Beats Circle", tag: "Music", vibe: "Original sounds, covers, and producer collabs.", campaign: "New Sound Spotlight" },
    { name: "Art & Design Lab", tag: "Art", vibe: "Speed draws, process videos, and style swaps.", campaign: "One-Minute Masterpiece" },
    { name: "Gaming Highlights Guild", tag: "Gaming", vibe: "Clutch clips, squad moments, and highlight reels.", campaign: "Clip of the Day" },
    { name: "Lifestyle & Vlog House", tag: "Lifestyle", vibe: "Day-in-the-life vlogs, tips, and group shoutouts.", campaign: "Creator Shoutout Sunday" }
  ];
  var TEMPLATES = [
    { title: "Group challenge kickoff", text: "🚨 NEW GROUP CHALLENGE 🚨\nOur crew is dropping [challenge name] this week!\nShow us your best take, tag the squad, and let's see who brings the most hype.\nJoin us 👉 " + APP_LINK + "\n#Covenchain #UGC #CreatorGroup" },
    { title: "Creator shoutout", text: "Big shoutout to @[creator] for bringing the energy to our group this week! 🔥\nGo show them some love and drop your own version.\n#Covenchain #CreatorShoutout #Community" },
    { title: "Collab call", text: "Looking for creators to collab with! 🤝\nIf you make [dance / comedy / music / art] content and want a crew that hypes each other up, come join our group.\n" + APP_LINK + "\n#Collab #UGCCreator #Covenchain" },
    { title: "Behind the scenes", text: "Behind the scenes with the crew 🎬\nHere's how we made today's group video. Which part was your favorite?\n#BehindTheScenes #ContentCreator #Covenchain" },
    { title: "Hype countdown", text: "3… 2… 1… ⏳\nOur group's new video drops tomorrow! Turn on notifications and be there when it lands.\n#Countdown #GroupDrop #Covenchain" }
  ];

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function copyButton(label, getText) {
    var b = el("button", "btn small primary", label);
    b.type = "button";
    b.addEventListener("click", function () {
      copyText(getText()).then(function () { toast("Copied"); }, function () { toast("Press and hold to copy"); });
    });
    return b;
  }

  var groupList = $("groupList");
  GROUPS.forEach(function (g) {
    var card = el("article", "card");
    card.appendChild(el("h4", "", g.name));
    var meta = el("div", "meta");
    meta.appendChild(el("span", "chip", g.tag));
    meta.appendChild(el("span", "chip live", g.campaign));
    card.appendChild(meta);
    card.appendChild(el("p", "", g.vibe));
    var actions = el("div", "row-actions");
    var intro = "Hey " + g.name + "! I'm a UGC creator and I'd love to join your group and help with " + g.campaign + ". Let's hype each other up! " + APP_LINK;
    actions.appendChild(copyButton("Copy join message", function () { return intro; }));
    actions.appendChild(copyButton("Copy group link", function () { return APP_LINK + "#groups"; }));
    var ask = el("button", "btn small", "Ask Moonbotz for a post");
    ask.type = "button";
    ask.addEventListener("click", function () {
      showTab("moonbotz", true);
      $("chatInput").value = "Write a short hype post for the " + g.name + " group about " + g.campaign + ".";
      $("chatInput").focus();
    });
    actions.appendChild(ask);
    card.appendChild(actions);
    groupList.appendChild(card);
  });

  var templateList = $("templateList");
  TEMPLATES.forEach(function (t) {
    var card = el("article", "card");
    card.appendChild(el("h4", "", t.title));
    card.appendChild(el("div", "template-text", t.text));
    var actions = el("div", "row-actions");
    actions.appendChild(copyButton("Copy template", function () { return t.text; }));
    templateList.appendChild(card);
    card.appendChild(actions);
  });

  document.querySelectorAll("[data-copy-target]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var target = $(btn.getAttribute("data-copy-target"));
      copyText(target.textContent).then(function () { toast("Copied"); }, function () { toast("Press and hold to copy"); });
    });
  });
  $("shareInvite").addEventListener("click", function () {
    if (navigator.share) {
      navigator.share({ title: "Covenchain Web App", text: "Join my group on the Covenchain Web App", url: APP_LINK }).catch(function () {});
    } else {
      copyText(APP_LINK).then(function () { toast("Link copied"); }, function () { toast("Press and hold to copy"); });
    }
  });

  /* Campaign ideas (saved only on this device) */
  function readIdeas() {
    try {
      var raw = localStorage.getItem(IDEAS_KEY);
      var list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (e) { return []; }
  }
  function writeIdeas(list) {
    try { localStorage.setItem(IDEAS_KEY, JSON.stringify(list)); } catch (e) {}
  }
  function renderIdeas() {
    var list = readIdeas();
    var box = $("ideaList");
    box.textContent = "";
    if (!list.length) {
      box.appendChild(el("p", "empty", "No ideas yet. Save your first group campaign idea above."));
      return;
    }
    list.forEach(function (idea) {
      var card = el("article", "card idea");
      var grow = el("div", "grow");
      grow.appendChild(el("strong", "", idea.title));
      if (idea.body) grow.appendChild(el("span", "", idea.body));
      var time = el("time", "", new Date(idea.at).toLocaleString());
      grow.appendChild(time);
      card.appendChild(grow);
      var del = el("button", "btn small", "Delete");
      del.type = "button";
      del.setAttribute("aria-label", "Delete idea " + idea.title);
      del.addEventListener("click", function () {
        writeIdeas(readIdeas().filter(function (x) { return x.id !== idea.id; }));
        renderIdeas();
      });
      card.appendChild(del);
      box.appendChild(card);
    });
  }
  $("ideaForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var title = $("ideaTitle").value.trim();
    if (!title) return;
    var list = readIdeas();
    list.unshift({ id: String(Date.now()) + Math.random().toString(16).slice(2), title: title, body: $("ideaBody").value.trim(), at: Date.now() });
    writeIdeas(list.slice(0, 50));
    $("ideaTitle").value = "";
    $("ideaBody").value = "";
    renderIdeas();
    toast("Idea saved");
  });
  renderIdeas();

  /* ---------- Explore (read-only) ---------- */
  var FALLBACK = [
    { title: "Dance Crew Hype", text: "Weekly group challenge clips and duets from the dance crew.", tag: "Dance" },
    { title: "Comedy Clip Squad", text: "Fresh skits and reaction stitches from community creators.", tag: "Comedy" },
    { title: "Music & Beats Circle", text: "New sounds and producer collabs from the music circle.", tag: "Music" },
    { title: "Art & Design Lab", text: "Speed draws and process videos from community artists.", tag: "Art" }
  ];

  function pickText(obj, keys) {
    for (var i = 0; i < keys.length; i++) {
      var v = obj && obj[keys[i]];
      if (typeof v === "string" && v.trim()) return v.trim();
    }
    return "";
  }
  function safeImage(url) {
    return typeof url === "string" && /^https:\/\//i.test(url) ? url : "";
  }
  function extractItems(data) {
    var items = [];
    if (!data || typeof data !== "object") return items;
    if (data.by_category && typeof data.by_category === "object") {
      Object.keys(data.by_category).forEach(function (k) {
        var arr = data.by_category[k];
        if (Array.isArray(arr)) items = items.concat(arr);
      });
    }
    ["items", "posts", "feed", "coins", "projects"].forEach(function (k) {
      if (Array.isArray(data[k])) items = items.concat(data[k]);
    });
    if (Array.isArray(data)) items = data;
    return items.filter(function (x) { return x && typeof x === "object"; });
  }
  function renderFeed(items, live) {
    var box = $("feedList");
    box.textContent = "";
    items.slice(0, 30).forEach(function (it) {
      var title = pickText(it, ["title", "name", "headline", "coin_name", "project"]) || "Community project";
      var text = pickText(it, ["summary", "description", "text", "caption", "body"]);
      var tag = pickText(it, ["category", "tag", "type", "label"]);
      var img = safeImage(it.image_url || it.image || it.thumbnail || it.thumbnail_url);
      var card = el("article", "card feed-item");
      if (img) {
        var im = el("img", "thumb");
        im.src = img;
        im.alt = "";
        im.loading = "lazy";
        im.referrerPolicy = "no-referrer";
        im.addEventListener("error", function () { im.remove(); });
        card.appendChild(im);
      }
      var grow = el("div", "grow");
      grow.appendChild(el("h4", "", title));
      if (text) grow.appendChild(el("p", "", text.length > 220 ? text.slice(0, 217) + "…" : text));
      if (tag) {
        var meta = el("div", "meta");
        meta.appendChild(el("span", "chip", tag));
        grow.appendChild(meta);
      }
      card.appendChild(grow);
      box.appendChild(card);
    });
    $("feedStatus").textContent = live
      ? "Live community feed · updated " + new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
      : "Showing community highlights while the live feed is quiet.";
  }
  function loadFeed() {
    feedLoaded = true;
    $("feedStatus").textContent = "Loading the live feed…";
    var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 9000);
    fetch(FEED_URL, { signal: ctrl ? ctrl.signal : undefined, headers: { Accept: "application/json" } })
      .then(function (res) {
        if (!res.ok) throw new Error("feed " + res.status);
        return res.json();
      })
      .then(function (data) {
        clearTimeout(timer);
        var items = extractItems(data);
        if (items.length) renderFeed(items, true);
        else renderFeed(FALLBACK, false);
      })
      .catch(function () {
        clearTimeout(timer);
        renderFeed(FALLBACK, false);
      });
  }
  $("refreshFeed").addEventListener("click", loadFeed);

  /* ---------- Moonbotz ---------- */
  var chatHistory = [];
  var busy = false;
  var audioEl = null;
  var CREATOR_CONTEXT = "You are Moonbotz, the Covenchain mascot and creator helper inside the Covenchain Web App (Creator & Groups Edition). Help UGC creators and community groups write hooks, hype posts, captions, and short UGC video scripts for their groups. Keep replies friendly, upbeat, and short. Creator request: ";

  function addMessage(role, text) {
    var m = el("div", "msg " + role, text);
    $("messages").appendChild(m);
    $("messages").scrollTop = $("messages").scrollHeight;
    return m;
  }
  function playAudio(b64, node) {
    try {
      if (audioEl) { audioEl.pause(); audioEl = null; }
      audioEl = new Audio("data:audio/mpeg;base64," + b64);
      var btn = el("button", "btn small speak", "▶ Play voice");
      btn.type = "button";
      btn.addEventListener("click", function () { audioEl.currentTime = 0; audioEl.play().catch(function () {}); });
      node.appendChild(btn);
      audioEl.play().catch(function () {});
    } catch (e) {}
  }
  function offlineReply(q) {
    return "Moonbotz can't reach the creator helper right now, so here's a starter you can remix:\n\n" +
      "Hook: \"Wait for it… our group just did THIS.\"\n" +
      "Middle: Show your crew's best moment in 3 quick cuts.\n" +
      "Call to action: \"Tag your squad and drop your version!\"\n\n" +
      "Try again in a moment for a custom answer to: \"" + q + "\"";
  }
  function askMoonbotz(q) {
    q = String(q || "").trim();
    if (!q || busy) return;
    busy = true;
    $("sendBtn").disabled = true;
    addMessage("user", q);
    $("chatInput").value = "";
    var thinking = addMessage("bot", "Moonbotz is writing…");
    var voice = $("voiceToggle").checked;
    var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, 30000);
    fetch(MOONBOTZ_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: CREATOR_CONTEXT + q, history: chatHistory.slice(-4), voice: voice }),
      signal: ctrl ? ctrl.signal : undefined
    })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          if (!res.ok && !(data && typeof data.answer === "string")) throw new Error("moonbotz " + res.status);
          return data || {};
        });
      })
      .then(function (data) {
        clearTimeout(timer);
        var answer = typeof data.answer === "string" && data.answer.trim() ? data.answer.trim() : "";
        if (!answer) throw new Error("empty");
        thinking.textContent = answer;
        chatHistory.push({ role: "user", text: q }, { role: "assistant", text: answer });
        if (chatHistory.length > 8) chatHistory = chatHistory.slice(-8);
        var actions = el("div", "row-actions");
        actions.appendChild(copyButton("Copy", function () { return answer; }));
        thinking.appendChild(actions);
        if (voice && typeof data.audioBase64 === "string" && data.audioBase64.length > 0) playAudio(data.audioBase64, thinking);
      })
      .catch(function () {
        clearTimeout(timer);
        thinking.textContent = offlineReply(q);
      })
      .then(function () {
        busy = false;
        $("sendBtn").disabled = false;
        $("messages").scrollTop = $("messages").scrollHeight;
      });
  }
  addMessage("bot", "Hey! I'm Moonbotz 🌙 Tell me about your group and I'll write hooks, hype posts, and UGC scripts for you.");
  $("chatForm").addEventListener("submit", function (e) {
    e.preventDefault();
    askMoonbotz($("chatInput").value);
  });
  $("quickPrompts").addEventListener("click", function (e) {
    var b = e.target.closest("[data-prompt]");
    if (b) askMoonbotz(b.getAttribute("data-prompt"));
  });

  /* ---------- Start ---------- */
  var start = (location.hash || "").replace("#", "");
  showTab(TABS.indexOf(start) !== -1 ? start : "groups", false);
})();
