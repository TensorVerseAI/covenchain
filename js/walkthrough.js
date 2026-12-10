(function () {
  const steps = [
  {
    "kicker": "01  ·  Create a coin",
    "title": "Start with a coin.",
    "body": "Sign in on the website to create a prelaunch listing with a name, ticker and planned number of coins. The creation fee for each prelaunch listing is $1.00 plus $0.34 processing and applicable sales tax. The fee covers saving the listing. Funding and trading are closed for prelaunch listings."
  },
  {
    "kicker": "02  ·  Hashtag and share",
    "title": "It gets a hashtag and a share string.",
    "body": "Every coin gets a signature hashtag from its name, in one tight word, with COV on the end — Thundr becomes #ThundrCOV. One tap builds share text and a team invite that lead with that tag, then #covenchain #covenant #crypto #web3 #blockchain #quantum."
  },
  {
    "kicker": "03  ·  Promote anywhere",
    "title": "The coin can live anywhere.",
    "body": "Planned app flow: attach links from a video, a post or your own site. Founder coin details remain private before app launch; there is no public coin page at this stage."
  },
  {
    "kicker": "04  ·  You sign",
    "title": "You sign. Your keys stay with you.",
    "body": "Planned app flow: a supported wallet handles your approval. The website does not connect to wallets or request private keys. Existing founder records remain on your account."
  },
  {
    "kicker": "05  ·  Deal inception",
    "title": "A deal starts, and so does Covenchain.",
    "body": "Planned chain flow: when a deal is signed, its fingerprints arrive for recomputation. This walkthrough describes the intended sequence, not a completed customer transaction."
  },
  {
    "kicker": "06  ·  Matchers verify",
    "title": "Matchers check the deal.",
    "body": "In the chain design, matchers check the deal and sign their verdicts. The existing matcher implementation still needs acceptance together with the released app flow."
  },
  {
    "kicker": "07  ·  Batch logged",
    "title": "The deal joins the batch.",
    "body": "The chain design writes verified records to a hash-chained ledger. Distribution and verification through installed apps require their own release checks."
  },
  {
    "kicker": "08  ·  Quantum stamp seals",
    "title": "Physics seals it.",
    "body": "The design associates a batch with a Bell-test witness from IBM quantum hardware. Historical witness evidence is documented separately; it does not certify a newly created founder record or a completed app funding flow."
  }
];

  const stage = document.querySelector("[data-walk]");
  if (!stage) return;

  const kicker = stage.querySelector("[data-kicker]");
  const title = stage.querySelector("[data-title]");
  const body = stage.querySelector("[data-body]");
  const count = stage.querySelector("[data-count]");
  const prev = stage.querySelector("[data-prev]");
  const next = stage.querySelector("[data-next]");
  const dotsWrap = stage.querySelector("[data-dots]");
  const scenes = Array.prototype.slice.call(stage.querySelectorAll("[data-scene]"));

  let i = 0;

  steps.forEach(function (_, idx) {
    const b = document.createElement("button");
    b.className = "walk-dot";
    b.type = "button";
    b.setAttribute("aria-label", "Go to step " + (idx + 1));
    b.addEventListener("click", function () { go(idx); });
    dotsWrap.appendChild(b);
  });
  const dots = Array.prototype.slice.call(dotsWrap.querySelectorAll(".walk-dot"));

  function go(n) {
    i = Math.max(0, Math.min(steps.length - 1, n));
    const step = steps[i];
    kicker.textContent = step.kicker;
    title.textContent = step.title;
    body.textContent = step.body;
    count.textContent = i + 1 + " / " + steps.length;
    prev.disabled = i === 0;
    next.textContent = i === steps.length - 1 ? "Replay" : "Next";
    dots.forEach(function (d, idx) {
      d.classList.toggle("is-active", idx === i);
      d.classList.toggle("is-done", idx < i);
    });
    scenes.forEach(function (scene) {
      const on = Number(scene.getAttribute("data-scene")) === i;
      scene.classList.toggle("is-on", on);
      scene.hidden = !on;
    });
  }

  prev.addEventListener("click", function () { go(i - 1); });
  next.addEventListener("click", function () {
    if (i === steps.length - 1) go(0);
    else go(i + 1);
  });

  document.addEventListener("keydown", function (e) {
    if (e.target && /input|textarea|select/i.test(e.target.tagName)) return;
    if (e.key === "ArrowRight" || e.key === " ") {
      e.preventDefault();
      if (i === steps.length - 1) go(0);
      else go(i + 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(i - 1);
    }
  });

  go(0);
})();
