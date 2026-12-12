/* A short camera move over real text. All links, forms and the scroll container stay in place. */
(() => {
  const face = document.querySelector('.depth-title');
  if (!face || !window.matchMedia || !window.requestAnimationFrame) return;
  const stage = face.closest('.app-hero, .page-hero, .contest-hero');
  if (!stage) return;
  const coin = stage.querySelector('.coin-relief');
  const reduce = matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)');
  const clamp = x => Math.max(-1, Math.min(1, x));
  let frame = 0, visible = true, aimX = 0, aimY = 0, x = 0, y = 0;

  function queue() {
    if (!frame && visible && !reduce.matches) frame = requestAnimationFrame(draw);
  }
  function draw() {
    frame = 0;
    if (!visible || reduce.matches) return;
    const box = stage.getBoundingClientRect();
    const scroll = Math.max(0, clamp(-box.top / Math.max(box.height * .82, 1)));
    x += (aimX - x) * .16;
    y += (aimY - y) * .16;
    const angle = n => n.toFixed(2) + 'deg';
    face.style.setProperty('--yaw', angle((coin ? -8 : -5) + 5 * x + scroll * 9));
    face.style.setProperty('--pitch', angle(3 - 4 * y - scroll * 15));
    if (coin) {
      coin.style.setProperty('--coin-yaw', angle(-19 - 10 * x + scroll * 32));
      coin.style.setProperty('--coin-pitch', angle(10 + 7 * y - scroll * 19));
    }
    if (Math.abs(x - aimX) + Math.abs(y - aimY) > .003) queue();
  }
  function rest() {
    aimX = aimY = 0;
    queue();
  }
  stage.addEventListener('pointermove', event => {
    if (reduce.matches || event.pointerType !== 'mouse') return;
    aimX = clamp(2 * event.clientX / Math.max(innerWidth, 1) - 1);
    aimY = clamp(2 * event.clientY / Math.max(innerHeight, 1) - 1);
    queue();
  }, {passive:true});
  stage.addEventListener('pointerleave', rest);
  window.addEventListener('scroll', queue, {passive:true});
  window.addEventListener('resize', rest, {passive:true});
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) queue();
    }).observe(stage);
  }
  if (reduce.addEventListener) reduce.addEventListener('change', () => {
    for (const node of [face, coin]) {
      if (node) for (const name of ['--yaw','--pitch','--coin-yaw','--coin-pitch']) node.style.removeProperty(name);
    }
    x = y = 0;
    rest();
  });
  queue();
})();
