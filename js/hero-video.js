(() => {
  const frame = document.querySelector('.hero-video');
  if (!frame) return;
  const video = frame.querySelector('video');
  const button = frame.querySelector('button');
  const fallback = frame.querySelector('.hero-video-fallback');
  if (!video.canPlayType || !video.canPlayType('video/mp4')) {
    fallback.hidden = false;
    return;
  }
  const showControls = () => {
    button.hidden = true;
    video.controls = true;
  };
  video.addEventListener('error', () => {
    showControls();
    fallback.hidden = false;
  });
  video.addEventListener('play', showControls, { once: true });
  frame.parentElement.querySelector('a[href="#waitlist"]')?.addEventListener('click', () => video.pause());
  button.addEventListener('click', () => {
    showControls();
    video.focus({ preventScroll: true });
    // Keep play() inside the tap for mobile browsers. Native controls allow retry.
    video.play().catch(() => { fallback.hidden = false; });
  });
  if (video.paused && !video.error) {
    video.controls = false;
    button.hidden = false;
  }
})();
