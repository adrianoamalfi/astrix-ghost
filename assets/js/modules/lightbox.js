/*
 * Lightweight image lightbox for content images and Koenig galleries.
 * No dependencies. Images in the same gallery card form a group with
 * prev/next; standalone images open on their own. Keyboard: Esc closes,
 * arrows navigate; focus returns to the trigger on close.
 */
const CLOSE_ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';
const PREV_ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>';
const NEXT_ICON =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>';

export function initLightbox() {
  const contents = Array.from(document.querySelectorAll('.gh-content'));
  if (!contents.length) return;

  const detail = document.querySelector('[data-photo-detail]');
  const images = Array.from(detail?.querySelectorAll('[data-photo-slide] img') || []);
  contents.forEach((content) => {
    content
      .querySelectorAll('.kg-image-card img, .kg-gallery-image img, figure.kg-card img')
      .forEach((img) => {
        if (img.closest('a')) return; // already links somewhere
        images.push(img);
      });
  });
  if (!images.length) return;

  const labels = contents[0].dataset;
  const zoomLabel = labels.zoomLabel || 'Zoom image';
  const closeLabel = labels.closeLabel || 'Close';
  const prevLabel = labels.prevLabel || 'Previous';
  const nextLabel = labels.nextLabel || 'Next';

  // Group by nearest gallery card; standalone images are their own group.
  const groups = new Map();
  images.forEach((img) => {
    const gallery = img.closest('.kg-gallery-card, [data-photo-detail]') || img;
    if (!groups.has(gallery)) groups.set(gallery, []);
    img.dataset.lbGroup = groups.size;
    groups.get(gallery).push(img);
  });

  images.forEach((img) => {
    img.classList.add('gh-zoomable');
    img.setAttribute('role', 'button');
    img.setAttribute('tabindex', '0');
    img.setAttribute('aria-label', zoomLabel);
    img.addEventListener('click', () => open(img));
    img.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        open(img);
      }
    });
  });

  // Overlay, built once. A native <dialog> provides the modal focus trap,
  // Escape-to-close, and focus restoration for free; the markup and the
  // click / arrow / swipe behaviour below are unchanged.
  const overlay = document.createElement('dialog');
  overlay.className = 'gh-lightbox';
  overlay.innerHTML = `
    <button type="button" class="gh-lightbox-close" aria-label="${closeLabel}">${CLOSE_ICON}</button>
    <button type="button" class="gh-lightbox-nav gh-lightbox-prev" aria-label="${prevLabel}">${PREV_ICON}</button>
    <figure class="gh-lightbox-figure"><img alt=""><figcaption></figcaption></figure>
    <button type="button" class="gh-lightbox-nav gh-lightbox-next" aria-label="${nextLabel}">${NEXT_ICON}</button>`;
  document.body.appendChild(overlay);

  const bigImg = overlay.querySelector('img');
  const caption = overlay.querySelector('figcaption');
  const closeBtn = overlay.querySelector('.gh-lightbox-close');
  const prevBtn = overlay.querySelector('.gh-lightbox-prev');
  const nextBtn = overlay.querySelector('.gh-lightbox-next');
  const figure = bigImg.parentElement;
  const zoom = document.createElement('button');
  zoom.type = 'button';
  zoom.className = 'gh-lightbox-zoom';
  zoom.setAttribute('aria-label', zoomLabel);
  const position = document.createElement('span');
  position.className = 'gh-lightbox-position';
  position.setAttribute('aria-live', 'polite');
  overlay.append(position, zoom);
  overlay.setAttribute('aria-label', detail?.dataset.title || zoomLabel);
  bigImg.draggable = false;

  let group = [];
  let index = 0;
  let trigger = null;
  let photo = false;
  let enlarged = false;
  function sizeZoom(x = 0.5, y = 0.5) {
    if (!enlarged || !bigImg.naturalWidth) return;
    const w = figure.clientWidth;
    const h = figure.clientHeight;
    const scale = 2 * Math.min(w / bigImg.naturalWidth, h / bigImg.naturalHeight);
    const width = bigImg.naturalWidth * scale;
    const height = bigImg.naturalHeight * scale;
    bigImg.style.width = Math.max(w, width) + 'px';
    bigImg.style.height = Math.max(h, height) + 'px';
    figure.scrollLeft = (width - w) / 2 + (x - 0.5) * w;
    figure.scrollTop = (height - h) / 2 + (y - 0.5) * h;
  }
  bigImg.addEventListener('load', () => sizeZoom());
  window.addEventListener('resize', () => sizeZoom());
  function setZoom(on, x = 0.5, y = 0.5) {
    enlarged = on;
    overlay.classList.toggle('is-enlarged', on);
    zoom.textContent = on ? '1×' : '2×';
    zoom.setAttribute('aria-pressed', String(on));
    bigImg.style.width = bigImg.style.height = '';
    if (on) sizeZoom(x, y);
    else figure.scrollTo(0, 0);
  }
  zoom.addEventListener('click', () => setZoom(!enlarged));
  let drag;
  let moved = false;
  bigImg.addEventListener('pointerdown', (event) => {
    moved = false;
    if (!enlarged || event.pointerType === 'touch') return;
    drag = { x: event.clientX, y: event.clientY, left: figure.scrollLeft, top: figure.scrollTop };
    bigImg.setPointerCapture(event.pointerId);
  });
  bigImg.addEventListener('pointermove', (event) => {
    if (!drag) return;
    const dx = drag.x - event.clientX;
    const dy = drag.y - event.clientY;
    if (Math.abs(dx) + Math.abs(dy) > 4) moved = true;
    figure.scrollTo(drag.left + dx, drag.top + dy);
  });
  bigImg.addEventListener('lostpointercapture', () => {
    drag = null;
  });
  bigImg.addEventListener('click', (event) => {
    if (photo && !moved)
      setZoom(!enlarged, event.offsetX / bigImg.width, event.offsetY / bigImg.height);
  });

  function render() {
    const img = group[index];
    photo = Boolean(detail?.contains(img));
    overlay.classList.toggle('is-photo', photo);
    zoom.hidden = position.hidden = !photo;
    position.textContent = photo ? `${index + 1} / ${group.length}` : '';
    setZoom(false);
    bigImg.src = photo ? img.dataset.photoKey || img.src : img.currentSrc || img.src;
    bigImg.alt = img.alt;
    const cap = photo
      ? img.closest('[data-photo-slide]').querySelector('.gh-photo-caption')?.textContent || ''
      : img.alt;
    caption.textContent = cap;
    caption.hidden = !cap;
    const many = group.length > 1;
    prevBtn.hidden = !many;
    nextBtn.hidden = !many;
  }

  function open(img) {
    const groupId = img.dataset.lbGroup;
    group = images.filter((i) => i.dataset.lbGroup === groupId);
    index = group.indexOf(img);
    trigger = img;
    render();
    document.body.classList.add('has-lightbox-open');
    overlay.showModal();
    closeBtn.focus();
  }

  function close() {
    overlay.close();
  }

  function step(delta) {
    if (group.length < 2) return;
    index = (index + delta + group.length) % group.length;
    render();
  }

  closeBtn.addEventListener('click', close);
  prevBtn.addEventListener('click', () => step(-1));
  nextBtn.addEventListener('click', () => step(1));
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) close();
  });

  // Horizontal swipe navigates the gallery on touch devices.
  let touchStartX = 0;
  let touchStartY = 0;
  overlay.addEventListener(
    'touchstart',
    (e) => {
      touchStartX = e.changedTouches[0].screenX;
      touchStartY = e.changedTouches[0].screenY;
    },
    { passive: true },
  );
  overlay.addEventListener(
    'touchend',
    (e) => {
      const dx = e.changedTouches[0].screenX - touchStartX;
      const dy = e.changedTouches[0].screenY - touchStartY;
      // Only treat mostly-horizontal moves past a threshold as swipes, so
      // vertical scrolls and taps (which close via the click handler) are left alone.
      if (!enlarged && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1);
    },
    { passive: true },
  );

  // Arrow keys navigate the gallery. Escape closes — the native <dialog> also
  // handles it, but the explicit branch keeps the behaviour identical in every
  // environment (and testable). The focus trap is native; focus returns to the
  // trigger on close.
  document.addEventListener('keydown', (e) => {
    if (!overlay.open) return;
    if (photo && !e.ctrlKey && !e.metaKey && ['+', '=', '-', '0'].includes(e.key)) {
      e.preventDefault();
      setZoom(e.key === '+' || e.key === '=');
      return;
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') e.preventDefault();
    if (e.key === 'ArrowLeft') step(-1);
    else if (e.key === 'ArrowRight') step(1);
    else if (e.key === 'Escape') close();
  });

  // Every close path (close button, backdrop click, Escape) fires `close`:
  // release the scroll lock and return focus to the trigger image.
  overlay.addEventListener('close', () => {
    document.body.classList.remove('has-lightbox-open');
    if (photo) {
      const track = detail.querySelector('[data-photo-track]');
      track.scrollTo({ left: index * track.clientWidth, behavior: 'instant' });
      group[index].focus({ preventScroll: true });
    } else if (trigger) trigger.focus();
  });
}
