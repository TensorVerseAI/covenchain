/* One camera for the visible headings. All letters stay selectable, inside their own heading. */
(() => {
  if (!window.matchMedia || !window.requestAnimationFrame || !window.IntersectionObserver) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
  const clamp = x => Math.max(-1, Math.min(1, x));
  const active = new Set();
  const scenes = new Map();
  const member = document.querySelector('#contest-member');
  let frame = 0, aimX = 0, aimY = 0, x = 0, y = 0;

  // Keep the original spaces, explicit line breaks, links and gradient phrases.
  function letterpress(face) {
    for (const node of [...face.childNodes]) {
      if (node.nodeType !== Node.TEXT_NODE || !node.textContent.trim()) continue;
      const pieces = node.textContent.split(/(\s+)/).map(text => {
        if (!text.trim()) return document.createTextNode(text);
        const word = document.createElement('span');
        word.className = 'depth-word';
        word.textContent = text;
        return word;
      });
      node.replaceWith(...pieces);
    }
    const words = face.querySelectorAll(':scope > .depth-word, :scope > .grad');
    words.forEach((word, i) => {
      word.style.setProperty('--arrival', Math.min(6, i) * 68 + 'ms');
      word.style.setProperty('--plane', word.classList.contains('grad') ? 1 : i % 2 ? .64 : .3);
    });
  }
  function queue() {
    if (!frame && active.size && !reduce.matches && !document.hidden) frame = requestAnimationFrame(draw);
  }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const face = entry.target;
      if (!scenes.has(face)) continue;
      if (entry.isIntersecting) {
        active.add(face);
        face.classList.add('in-depth');
      } else active.delete(face);
    }
    queue();
  });
  function scan() {
    // The authenticated hub is inserted after login and cleared on sign-out.
    for (const face of scenes.keys()) {
      if (face.isConnected) continue;
      observer.unobserve(face);
      active.delete(face);
      scenes.delete(face);
    }
    const headings = '.home .sec-head h2, .home .support-grid h2, #contest-member h2';
    for (const heading of document.querySelectorAll(headings)) {
      if (heading.children.length || !heading.textContent.trim()) continue;
      const span = document.createElement('span');
      span.className = 'depth-title depth-section';
      span.append(...heading.childNodes);
      heading.append(span);
    }
    for (const face of document.querySelectorAll('.depth-title')) {
      if (scenes.has(face)) continue;
      const section = face.classList.contains('depth-section');
      const stage = section ? face.parentElement : face.closest('.app-hero, .page-hero, .contest-hero');
      if (!stage) continue;
      letterpress(face);
      scenes.set(face, {stage, section, coin: stage.querySelector('.coin-relief')});
      observer.observe(face);
    }
  }
  const angle = n => n.toFixed(2) + 'deg';
  function draw() {
    frame = 0;
    if (reduce.matches || document.hidden || !active.size) return;
    x += (aimX - x) * .16;
    y += (aimY - y) * .16;
    const views = Array.from(active, face => {
      const scene = scenes.get(face);
      return {face, ...scene, box: scene.stage.getBoundingClientRect()};
    });
    for (const {face, section, coin, box} of views) {
      const scroll = section ? clamp(1 - 2 * (box.top + box.height / 2) / innerHeight)
        : Math.max(0, clamp(-box.top / Math.max(box.height * .82, 1)));
      const strength = section ? .58 : 1;
      face.style.setProperty('--yaw', angle(strength * ((coin ? -8 : -5) + 7 * x + scroll * 12)));
      face.style.setProperty('--pitch', angle(strength * (3 - 6 * y - scroll * 19)));
      face.style.setProperty('--travel-x', (-.095 * x * strength).toFixed(3) + 'em');
      face.style.setProperty('--travel-y', ((-.075 * y + .16 * scroll) * strength).toFixed(3) + 'em');
      face.style.setProperty('--lift', (strength * (9 + scroll * 25 + 5 * x)).toFixed(2) + 'px');
      if (coin) {
        coin.style.setProperty('--coin-yaw', angle(-19 - 10 * x + scroll * 32));
        coin.style.setProperty('--coin-pitch', angle(10 + 7 * y - scroll * 19));
      }
    }
    if (Math.abs(x - aimX) + Math.abs(y - aimY) > .003) queue();
  }
  function rest() {
    aimX = aimY = 0;
    queue();
  }
  window.addEventListener('pointermove', event => {
    if (reduce.matches || event.pointerType !== 'mouse') return;
    aimX = clamp(2 * event.clientX / Math.max(innerWidth, 1) - 1);
    aimY = clamp(2 * event.clientY / Math.max(innerHeight, 1) - 1);
    queue();
  }, {passive:true});
  document.documentElement.addEventListener('pointerleave', rest);
  window.addEventListener('scroll', queue, {passive:true});
  window.addEventListener('resize', rest, {passive:true});
  document.addEventListener('visibilitychange', rest);
  if (reduce.addEventListener) reduce.addEventListener('change', () => {
    for (const [face, {coin}] of scenes) {
      for (const prop of ['--yaw','--pitch','--travel-x','--travel-y','--lift']) face.style.removeProperty(prop);
      if (coin) for (const prop of ['--coin-yaw','--coin-pitch']) coin.style.removeProperty(prop);
    }
    x = y = 0;
    rest();
  });
  if (member) new MutationObserver(scan).observe(member, {childList:true});
  scan();
})();
