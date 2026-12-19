/*
 * Photo slider controls: previous/next buttons, status, arrow keys and, on
 * the photo post page, a filmstrip. All of them drive the same native
 * scroll-snap track, so the selected slide is always the one in view.
 */
export function setupControls(root, track, slides) {
  const controls = root.querySelector('[data-photo-controls]');
  const prev = root.querySelector('[data-photo-prev]');
  const next = root.querySelector('[data-photo-next]');
  const status = root.querySelector('[data-photo-status]');
  if (!controls || !prev || !next) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const current = () => Math.round(track.scrollLeft / (track.clientWidth || 1));
  const label = (index) =>
    root.dataset.statusLabel.replace('{current}', index + 1).replace('{total}', slides.length);
  let strip;
  if (root.hasAttribute('data-photo-detail')) {
    strip = document.createElement('nav');
    strip.className = 'gh-filmstrip';
    strip.setAttribute('aria-label', root.dataset.label || root.dataset.title);
    slides.forEach((slide, index) => {
      const source = slide.querySelector('img');
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', label(index));
      const thumb = new Image();
      thumb.alt = '';
      thumb.loading = 'lazy';
      thumb.decoding = 'async';
      thumb.sizes = '80px';
      if (source.srcset) thumb.srcset = source.srcset;
      thumb.src = source.src;
      button.append(thumb);
      button.addEventListener('click', () => select(index));
      button.addEventListener('keydown', (event) => {
        const keys = {
          ArrowRight: index + 1,
          ArrowLeft: index - 1,
          Home: 0,
          End: slides.length - 1,
        };
        if (!Object.hasOwn(keys, event.key)) return;
        event.preventDefault();
        const target = strip.children[keys[event.key]];
        if (!target) return;
        target.focus({ preventScroll: true });
        select(keys[event.key]);
      });
      strip.append(button);
    });
    root.after(strip);
  }

  function update() {
    const index = Math.min(Math.max(current(), 0), slides.length - 1);
    prev.disabled = index === 0;
    next.disabled = index === slides.length - 1;
    status.textContent = label(index);
    if (strip) {
      const active = strip.children[index];
      strip.querySelector('[aria-current]')?.removeAttribute('aria-current');
      active.setAttribute('aria-current', 'true');
      for (const button of strip.children) button.tabIndex = button === active ? 0 : -1;
      const left = active.offsetLeft - (strip.clientWidth - active.offsetWidth) / 2;
      strip.scrollTo({ left, behavior: reduced.matches ? 'instant' : 'smooth' });
    }
  }

  function select(index) {
    track.scrollTo({ left: index * track.clientWidth, behavior: 'instant' });
    update();
  }

  function go(delta) {
    const index = Math.min(Math.max(current() + delta, 0), slides.length - 1);
    track.scrollTo({
      left: index * track.clientWidth,
      behavior: reduced.matches ? 'auto' : 'smooth',
    });
  }

  let frame = 0;
  track.addEventListener(
    'scroll',
    () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    },
    { passive: true },
  );
  window.addEventListener('resize', update);
  prev.addEventListener('click', () => go(-1));
  next.addEventListener('click', () => go(1));
  track.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    go(event.key === 'ArrowRight' ? 1 : -1);
  });

  track.tabIndex = 0;
  track.setAttribute('role', 'group');
  track.setAttribute('aria-roledescription', 'carousel');
  track.setAttribute('aria-label', root.dataset.label || '');
  controls.hidden = false;
  update();
}
