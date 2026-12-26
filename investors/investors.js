(() => {
  const API_ENDPOINT = "https://qppr2ubmzl.execute-api.us-east-1.amazonaws.com/chat";
  let deck = [];
  let currentIndex = 0;
  let voiceEnabled = true;
  let autoJump = true;
  let chatHistory = [];
  let activeAudio = null;
  let recognition = null;
  let isListening = false;

  const els = {
    img: document.getElementById("inv-slide-img"),
    appendix: document.getElementById("inv-appendix-view"),
    progress: document.getElementById("inv-progress-fill"),
    counter: document.getElementById("inv-counter"),
    caption: document.getElementById("inv-slide-caption"),
    thumbs: document.getElementById("inv-thumbs"),
    sections: document.getElementById("inv-sections"),
    transcriptBox: document.getElementById("inv-transcript"),
    transcriptBody: document.getElementById("inv-transcript-body"),
    transcriptBtn: document.getElementById("inv-transcript-btn"),
    prevBtn: document.getElementById("inv-prev"),
    nextBtn: document.getElementById("inv-next"),
    fsBtn: document.getElementById("inv-fullscreen-btn"),
    stageCard: document.getElementById("inv-stage-card"),
    viewport: document.getElementById("inv-viewport"),
    searchInput: document.getElementById("inv-search-input"),
    searchClear: document.getElementById("inv-search-clear"),
    searchResults: document.getElementById("inv-search-results"),
    messages: document.getElementById("inv-messages"),
    chatInput: document.getElementById("inv-chat-input"),
    sendBtn: document.getElementById("inv-send-btn"),
    micBtn: document.getElementById("inv-mic-btn"),
    voiceToggle: document.getElementById("inv-voice-toggle"),
    autoJumpChk: document.getElementById("inv-autojump"),
    mascotRing: document.getElementById("inv-mascot-ring"),
    chatStatus: document.getElementById("inv-chat-status-text"),
    prompts: document.getElementById("inv-prompts"),
    lightbox: document.getElementById("inv-lightbox"),
    lightboxImg: document.getElementById("inv-lightbox-img"),
    lightboxTitle: document.getElementById("inv-lightbox-title"),
    lightboxSub: document.getElementById("inv-lightbox-sub"),
    lightboxJump: document.getElementById("inv-lightbox-jump"),
    lightboxClose: document.getElementById("inv-lightbox-close"),
  };

  function esc(str) {
    return String(str || "").replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[c]));
  }

  function escapeRegExp(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function setStatus(text, mode) {
    els.chatStatus.textContent = text;
    els.mascotRing.classList.remove("speaking", "listening");
    if (mode) els.mascotRing.classList.add(mode);
  }

  function stopAudio() {
    if (activeAudio) {
      activeAudio.pause();
      activeAudio.currentTime = 0;
      activeAudio = null;
    }
    if (window.speechSynthesis) {
      try { window.speechSynthesis.cancel(); } catch (_) {}
    }
    if (!isListening) setStatus("Ready to pitch · Voice & Text", "");
  }

  function playBase64Audio(b64, fallbackText) {
    stopAudio();
    if (!voiceEnabled) return;
    if (b64) {
      const audio = new Audio("data:audio/mpeg;base64," + b64);
      activeAudio = audio;
      setStatus("Speaking...", "speaking");
      audio.onended = () => {
        if (activeAudio === audio) activeAudio = null;
        if (!isListening) setStatus("Ready to pitch · Voice & Text", "");
      };
      audio.onerror = () => {
        if (activeAudio === audio) activeAudio = null;
        if (!isListening) setStatus("Ready to pitch · Voice & Text", "");
      };
      audio.play().catch(() => {
        setStatus("Tap Replay to hear voice", "");
      });
    } else if (fallbackText && window.speechSynthesis) {
      try {
        const u = new SpeechSynthesisUtterance(fallbackText);
        u.rate = 1.02;
        u.onstart = () => setStatus("Speaking...", "speaking");
        u.onend = () => { if (!isListening) setStatus("Ready to pitch · Voice & Text", ""); };
        window.speechSynthesis.speak(u);
      } catch (_) {}
    }
  }

  function renderAppendix(slide) {
    const cardsHtml = (slide.cards || []).map((c) =>
      '<article class="inv-app-card">' +
        '<div class="inv-app-card-label">' + esc(c.label) + '</div>' +
        '<h4>' + esc(c.heading) + '</h4>' +
        '<p>' + esc(c.body) + '</p>' +
      '</article>'
    ).join("");
    els.appendix.innerHTML =
      '<div>' +
        '<div class="inv-appendix-kicker">' + esc(slide.kicker) + '</div>' +
        '<h2 class="inv-appendix-title">' + esc(slide.title) + '</h2>' +
        '<p class="inv-appendix-sub">' + esc(slide.summary) + '</p>' +
        '<div class="inv-appendix-cards">' + cardsHtml + '</div>' +
      '</div>' +
      '<div class="inv-appendix-foot">' +
        '<span>Discussion material · TensorVerse / Covenchain</span>' +
        '<div><a href="mailto:Gio@tensorverse.ai">Gio@tensorverse.ai</a> · <a href="/whitepaper.html">White Paper</a> · <a href="/ai-job">Live Social Game</a></div>' +
      '</div>';
  }

  function goToSlide(idxZero, updateHash = true) {
    if (!deck.length) return;
    currentIndex = Math.max(0, Math.min(deck.length - 1, idxZero));
    const slide = deck[currentIndex];
    const pct = ((currentIndex + 1) / deck.length) * 100;
    els.progress.style.width = pct.toFixed(2) + "%";
    els.counter.textContent = "Slide " + slide.index + " / " + deck.length;
    els.caption.textContent = slide.section + " · " + slide.title;
    els.transcriptBody.textContent = slide.text;

    if (slide.type === "appendix") {
      els.img.style.display = "none";
      renderAppendix(slide);
      els.appendix.classList.add("active");
    } else {
      els.appendix.classList.remove("active");
      els.img.style.display = "block";
      els.img.src = slide.image;
      els.img.alt = "Slide " + slide.index + ": " + slide.title;
      const nextSlide = deck[currentIndex + 1];
      if (nextSlide && nextSlide.image) {
        const pre = new Image();
        pre.src = nextSlide.image;
      }
    }

    document.querySelectorAll(".inv-sec-pill").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.section === slide.section);
    });
    document.querySelectorAll(".inv-thumb").forEach((btn, i) => {
      const isAct = i === currentIndex;
      btn.classList.toggle("active", isAct);
      if (isAct) { const target = btn.offsetLeft - (els.thumbs.clientWidth / 2) + (btn.clientWidth / 2); els.thumbs.scrollTo({ left: Math.max(0, target), behavior: "smooth" }); }
    });

    if (updateHash) history.replaceState(null, "", "#slide-" + slide.index);
  }

  function buildSectionsAndThumbs() {
    const seen = [];
    deck.forEach((s) => {
      if (!seen.find((x) => x.section === s.section)) {
        seen.push({ section: s.section, firstIndex: s.index - 1 });
      }
    });
    els.sections.innerHTML = seen.map((sec) =>
      '<button type="button" class="inv-sec-pill" data-section="' + esc(sec.section) + '" data-idx="' + sec.firstIndex + '">' + esc(sec.section) + '</button>'
    ).join("");
    els.sections.addEventListener("click", (e) => {
      const btn = e.target.closest(".inv-sec-pill");
      if (btn) goToSlide(Number(btn.dataset.idx));
    });

    els.thumbs.innerHTML = deck.map((s, i) => {
      const media = s.type === "appendix"
        ? '<div class="inv-thumb-app">Appendix<br>#' + s.index + '</div>'
        : '<img src="' + s.image + '" alt="" loading="lazy" decoding="async">';
      return '<button type="button" class="inv-thumb" data-idx="' + i + '" aria-label="Jump to Slide ' + s.index + ': ' + esc(s.title) + '">' +
        '<div class="inv-thumb-media">' + media + '</div>' +
        '<div class="inv-thumb-label">' + s.index + '. ' + esc(s.title) + '</div></button>';
    }).join("");
    els.thumbs.addEventListener("click", (e) => {
      const btn = e.target.closest(".inv-thumb");
      if (btn) goToSlide(Number(btn.dataset.idx));
    });
  }

  function runSearch(query) {
    const q = query.trim();
    els.searchClear.classList.toggle("visible", q.length > 0);
    if (!q) {
      els.searchResults.classList.remove("open");
      els.searchResults.innerHTML = "";
      return;
    }
    const low = q.toLowerCase();
    const rx = new RegExp("(" + escapeRegExp(q) + ")", "ig");
    const matches = [];
    for (const s of deck) {
      const hay = (s.title + " " + s.section + " " + s.text).toLowerCase();
      if (hay.indexOf(low) !== -1 || String(s.index) === low) {
        const rawText = s.text.replace(/\s+/g, " ");
        const tPos = rawText.toLowerCase().indexOf(low);
        let snip = rawText.slice(0, 120);
        if (tPos !== -1) {
          const start = Math.max(0, tPos - 36);
          snip = (start > 0 ? "…" : "") + rawText.slice(start, start + 125) + "…";
        }
        matches.push({ slide: s, snip: esc(snip).replace(rx, "<mark>$1</mark>") });
      }
    }
    if (!matches.length) {
      els.searchResults.innerHTML = '<div class="inv-search-item"><div class="inv-search-snippet">No direct slide match for "' + esc(q) + '". Ask the Panda Pitch Assistant!</div></div>';
    } else {
      els.searchResults.innerHTML = matches.slice(0, 12).map((m) =>
        '<button type="button" class="inv-search-item" data-idx="' + (m.slide.index - 1) + '">' +
          '<div class="inv-search-item-head"><span>' + esc(m.slide.title) + '</span><span class="inv-search-badge">Slide ' + m.slide.index + '</span></div>' +
          '<div class="inv-search-snippet">' + m.snip + '</div></button>'
      ).join("");
    }
    els.searchResults.classList.add("open");
  }

  let lightboxSlideIdx = null;
  function openLightbox(vis) {
    els.lightboxImg.src = vis.url;
    els.lightboxImg.alt = vis.title || "Visual explainer";
    els.lightboxTitle.textContent = vis.title || "";
    els.lightboxSub.textContent = vis.caption || "";
    if (vis.slideIndex && vis.slideIndex >= 1 && vis.slideIndex <= deck.length) {
      lightboxSlideIdx = vis.slideIndex;
      els.lightboxJump.style.display = "inline-flex";
      els.lightboxJump.textContent = "Open Slide " + vis.slideIndex;
    } else {
      lightboxSlideIdx = null;
      els.lightboxJump.style.display = "none";
    }
    els.lightbox.classList.add("open");
  }
  function closeLightbox() { els.lightbox.classList.remove("open"); }
  els.lightboxClose.addEventListener("click", closeLightbox);
  els.lightbox.addEventListener("click", (e) => { if (e.target === els.lightbox) closeLightbox(); });
  els.lightboxJump.addEventListener("click", () => {
    if (lightboxSlideIdx) goToSlide(lightboxSlideIdx - 1);
    closeLightbox();
  });

  function appendMessage(role, text, opts = {}) {
    const div = document.createElement("div");
    div.className = "inv-msg " + role;
    const p = document.createElement("div");
    p.textContent = text;
    div.appendChild(p);
    if (role === "bot" && Array.isArray(opts.visuals) && opts.visuals.length) {
      const vWrap = document.createElement("div");
      vWrap.className = "inv-msg-visuals";
      opts.visuals.forEach((vis) => {
        if (!vis || !vis.url) return;
        const card = document.createElement("button");
        card.type = "button";
        card.className = "inv-visual-card";
        card.innerHTML =
          '<img class="inv-visual-thumb" src="' + esc(vis.url) + '" alt="' + esc(vis.title || "") + '" loading="lazy">' +
          '<div class="inv-visual-meta">' +
            '<div class="inv-visual-title">' + esc(vis.title || "") + '</div>' +
            (vis.caption ? '<div class="inv-visual-cap">' + esc(vis.caption) + '</div>' : "") +
          '</div>';
        card.addEventListener("click", () => openLightbox(vis));
        vWrap.appendChild(card);
      });
      div.appendChild(vWrap);
    }
    if (role === "bot" && (opts.relatedSlides?.length || opts.audioBase64)) {
      const act = document.createElement("div");
      act.className = "inv-msg-actions";
      (opts.relatedSlides || []).forEach((sNum) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "inv-jump-pill";
        btn.textContent = "Jump to Slide " + sNum;
        btn.addEventListener("click", () => goToSlide(sNum - 1));
        act.appendChild(btn);
      });
      if (opts.audioBase64 || voiceEnabled) {
        const rep = document.createElement("button");
        rep.type = "button";
        rep.className = "inv-replay-btn";
        rep.textContent = "Replay Voice";
        rep.addEventListener("click", () => playBase64Audio(opts.audioBase64, text));
        act.appendChild(rep);
      }
      div.appendChild(act);
    }
    els.messages.appendChild(div);
    els.messages.scrollTop = els.messages.scrollHeight;
    return div;
  }

  async function sendQuestion(questionText) {
    const q = questionText.trim();
    if (!q) return;
    stopAudio();
    appendMessage("user", q);
    els.chatInput.value = "";
    els.sendBtn.disabled = true;
    setStatus("Thinking...", "");
    const thinkingNode = appendMessage("bot", "Pulling verified details from the deck…");
    try {
      const res = await fetch(API_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: q,
          currentSlide: deck[currentIndex]?.index || 1,
          voice: voiceEnabled,
          history: chatHistory.slice(-4),
        }),
      });
      const data = await res.json();
      thinkingNode.remove();
      const answer = data.answer || data.error || "Please try asking again in a moment.";
      chatHistory.push({ role: "user", text: q }, { role: "assistant", text: answer });
      appendMessage("bot", answer, {
        relatedSlides: data.relatedSlides || (data.suggestedSlide ? [data.suggestedSlide] : []),
        visuals: Array.isArray(data.visuals) ? data.visuals : [],
        audioBase64: data.audioBase64 || null,
      });
      if (autoJump && data.suggestedSlide && data.suggestedSlide >= 1 && data.suggestedSlide <= deck.length) {
        goToSlide(data.suggestedSlide - 1);
      }
      if (voiceEnabled) playBase64Audio(data.audioBase64, answer);
      else setStatus("Ready to pitch · Voice & Text", "");
    } catch (_) {
      thinkingNode.remove();
      appendMessage("bot", "Connection hiccup reaching the AI pitch server. Browse all 46 slides above or email Gio@tensorverse.ai.");
      setStatus("Ready to pitch · Voice & Text", "");
    } finally {
      els.sendBtn.disabled = false;
    }
  }

  function setupSpeechInput() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      els.micBtn.title = "Voice input works in Chrome, Edge, or Safari — type below anytime";
      els.micBtn.addEventListener("click", () => {
        appendMessage("bot", "Live microphone dictation works in Chrome, Edge, or Safari — type your question below and I will still answer aloud!");
      });
      return;
    }
    recognition = new SR();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onstart = () => {
      isListening = true;
      els.micBtn.classList.add("listening");
      setStatus("Listening… speak your question", "listening");
    };
    recognition.onend = () => {
      isListening = false;
      els.micBtn.classList.remove("listening");
      if (!activeAudio) setStatus("Ready to pitch · Voice & Text", "");
    };
    recognition.onerror = () => {
      isListening = false;
      els.micBtn.classList.remove("listening");
      setStatus("Mic paused · tap to try again", "");
    };
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || "";
      if (transcript.trim()) sendQuestion(transcript.trim());
    };
    els.micBtn.addEventListener("click", () => {
      stopAudio();
      if (isListening) recognition.stop();
      else { try { recognition.start(); } catch (_) {} }
    });
  }

  let touchStartX = 0;
  els.viewport.addEventListener("touchstart", (e) => { touchStartX = e.changedTouches[0].screenX; }, { passive: true });
  els.viewport.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].screenX - touchStartX;
    if (Math.abs(dx) > 45) goToSlide(currentIndex + (dx < 0 ? 1 : -1));
  }, { passive: true });

  els.prevBtn.addEventListener("click", () => goToSlide(currentIndex - 1));
  els.nextBtn.addEventListener("click", () => goToSlide(currentIndex + 1));
  els.transcriptBtn.addEventListener("click", () => els.transcriptBox.classList.toggle("open"));
  els.fsBtn.addEventListener("click", () => {
    if (!document.fullscreenElement) els.stageCard.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  });
  document.addEventListener("keydown", (e) => {
    const tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA") return;
    if (e.key === "ArrowRight") goToSlide(currentIndex + 1);
    else if (e.key === "ArrowLeft") goToSlide(currentIndex - 1);
    else if (e.key === "f" || e.key === "F") els.fsBtn.click();
  });
  els.searchInput.addEventListener("input", (e) => runSearch(e.target.value));
  els.searchInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      const first = els.searchResults.querySelector(".inv-search-item[data-idx]");
      if (first) { goToSlide(Number(first.dataset.idx)); els.searchResults.classList.remove("open"); }
    } else if (e.key === "Escape") els.searchResults.classList.remove("open");
  });
  els.searchClear.addEventListener("click", () => { els.searchInput.value = ""; runSearch(""); els.searchInput.focus(); });
  els.searchResults.addEventListener("click", (e) => {
    const item = e.target.closest(".inv-search-item[data-idx]");
    if (item) { goToSlide(Number(item.dataset.idx)); els.searchResults.classList.remove("open"); }
  });
  document.addEventListener("click", (e) => {
    if (!e.target.closest(".inv-search-wrap")) els.searchResults.classList.remove("open");
  });
  els.sendBtn.addEventListener("click", () => sendQuestion(els.chatInput.value));
  els.chatInput.addEventListener("keydown", (e) => { if (e.key === "Enter") sendQuestion(els.chatInput.value); });
  els.prompts.addEventListener("click", (e) => {
    const chip = e.target.closest(".inv-prompt-chip");
    if (chip) sendQuestion(chip.dataset.q || chip.textContent);
  });
  els.voiceToggle.addEventListener("click", () => {
    voiceEnabled = !voiceEnabled;
    if (!voiceEnabled) stopAudio();
    els.voiceToggle.classList.toggle("on", voiceEnabled);
    els.voiceToggle.textContent = voiceEnabled ? "Voice: ON" : "Voice: OFF";
  });
  els.autoJumpChk.addEventListener("change", (e) => { autoJump = e.target.checked; });

  setupSpeechInput();
  fetch("/investors/deck.json")
    .then((r) => r.json())
    .then((data) => {
      deck = data;
      buildSectionsAndThumbs();
      const hashMatch = location.hash.match(/^#slide-(\d+)$/);
      const startIdx = hashMatch ? Math.max(0, Math.min(deck.length - 1, Number(hashMatch[1]) - 1)) : 0;
      goToSlide(startIdx, false);
    })
    .catch(() => { els.caption.textContent = "Unable to load slide deck data."; });
})();