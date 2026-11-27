(function () {
  const steps = [
    {
      kicker: "01  ·  The fingerprint",
      title: "A sealed, signed fingerprint arrives.",
      body: "Each party sends a fingerprint of their agreement, sealed and signed. The raw deal stays with them. Covenant starts at this moment — when that fingerprint reaches the chain."
    },
    {
      kicker: "02  ·  Agreement",
      title: "When the fingerprints agree, the deal can join a batch.",
      body: "Covenant records that the parties agreed. Matching agreements can wait together. One stamp can cover many agreements at once."
    },
    {
      kicker: "03  ·  The stamp",
      title: "A real Bell test makes the batch official.",
      body: "The quantum stamp is a Bell test. A run passes when the score is above the classical limit. One short run can cover the whole batch. The stamp has been validated on real quantum hardware."
    },
    {
      kicker: "04  ·  The official record",
      title: "An official witness record is written.",
      body: "The classical chain is the ledger. After a passing stamp, the batch is marked official. Covenant keeps a notary-style record of that moment. Covenant is not a commissioned notary."
    },
    {
      kicker: "05  ·  A later change of record",
      title: "Official records can be updated later.",
      body: "After a batch is marked official, a later change of record — for example an assignment — can be written. That is a ledger update, not a trade executed by Covenant."
    },
    {
      kicker: "06  ·  Optional automation",
      title: "Builders can create automation for their own use.",
      body: "Any trading is done through the builder’s own account at a firm or venue the builder chooses. Covenant does not place trades, does not custody funds, and is not a broker, exchange, or investment adviser. Bot tools are optional and are separate from the notary stamp."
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
