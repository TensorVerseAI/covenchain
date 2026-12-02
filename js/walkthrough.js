(function () {
  const steps = [
  {
    "kicker": "01  ·  Create a coin",
    "title": "Start with a coin.",
    "body": "Create a coin in the app or from the MCP. You give it a name and a ticker. COV covers the launch fee."
  },
  {
    "kicker": "02  ·  Hashtag and share",
    "title": "It gets a hashtag and a share string.",
    "body": "Every coin gets a signature hashtag from its name, in one tight word, with COV on the end — Thundr becomes #ThundrCOV. One tap builds share text and a team invite that lead with that tag, then #covenchain #covenant #crypto #web3 #blockchain #quantum."
  },
  {
    "kicker": "03  ·  Promote anywhere",
    "title": "The coin can live anywhere.",
    "body": "Paste links from a video, a post or your own site, and the coin page shows them. The real creator can flag a link that isn’t yours, and it comes down while it’s reviewed."
  },
  {
    "kicker": "04  ·  You sign",
    "title": "You sign. Your keys stay with you.",
    "body": "Covenchain does not offer a wallet and never holds your keys. Coins you create or buy are recorded on your account until you connect a wallet. You sign, and Covenchain records the deal. People can favorite and watch coins without signing anything."
  },
  {
    "kicker": "05  ·  Deal inception",
    "title": "A deal starts, and so does Covenchain.",
    "body": "When a deal is signed, its sealed fingerprints arrive. Covenchain recomputes them itself, and this is where the Covenant notary begins."
  },
  {
    "kicker": "06  ·  Matchers verify",
    "title": "Matchers check the deal.",
    "body": "Matchers check the deal. Each signs its verdict with a one-time key."
  },
  {
    "kicker": "07  ·  Batch logged",
    "title": "The deal joins the batch.",
    "body": "The verified deal is written to the hash-chained ledger, and every app and MCP client keeps its own copy. Change one entry and the chain shows the break."
  },
  {
    "kicker": "08  ·  Quantum stamp seals",
    "title": "Physics seals it.",
    "body": "A Bell test on IBM quantum hardware seals the batch. The Covenant notary writes a tamper-evident witness: Bell score, job ID, circuit, and participant context."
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
