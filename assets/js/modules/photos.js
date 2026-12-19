/*
 * Photos: slider for photo cards (grid index) and the photo post page.
 *
 * The server renders the feature image as the first slide. The images of the
 * post body are read from the already access-checked content (a <template> on
 * the grid, the article body on the post page), so nothing reserved is ever
 * added here. On the post page the images moved into the slider are removed
 * from the body. Controls appear only with two or more slides. Touch and
 * wheel scrolling are native (scroll-snap); the buttons and arrow keys scroll
 * the same track.
 */
import { setupControls } from './photo-controls.js';

const IMAGE_SELECTOR = '.kg-image-card img, .kg-gallery-image img';

// Ghost serves one upload at several sizes (/content/images/size/w600/...):
// the same origin and path apart from that segment is one image. The origin
// and the query always count, so two different photos are never merged, even
// when their paths match on different hosts.
export function imageKey(src) {
  if (!src) return '';
  let url;
  try {
    url = new URL(src, globalThis.location?.href || 'http://localhost/');
  } catch {
    return src;
  }
  const path = url.pathname.replace(
    /^\/content\/images\/size\/w\d+(h\d+)?(\/format\/[a-z]+)?\//,
    '/content/images/',
  );
  return url.origin + path + url.search;
}

function captionOf(img) {
  const figure = img.closest('figure.kg-image-card');
  const caption = figure && figure.querySelector(':scope > figcaption');
  return caption ? caption.innerHTML : '';
}

// Ordered, de-duplicated image data. `seen` holds keys already in the slider.
// `key` lets a duplicate be matched to the slide that already shows it.
export function extractImages(root, seen = new Set()) {
  const found = [];
  for (const img of root.querySelectorAll(IMAGE_SELECTOR)) {
    const key = imageKey(img.getAttribute('src'));
    if (/^https?:\/\/[\w.-]+\.wikipedia\.org\/static\/apple-touch\//i.test(key)) continue;
    const duplicate = !key || seen.has(key);
    if (!duplicate) seen.add(key);
    found.push({
      key,
      node: img,
      duplicate,
      src: img.getAttribute('src'),
      srcset: img.getAttribute('srcset') || '',
      alt: img.getAttribute('alt') || '',
      width: img.getAttribute('width'),
      height: img.getAttribute('height'),
      caption: captionOf(img),
    });
  }
  return found.filter((item) => item.src);
}

function buildSlide(item, root) {
  const slide = document.createElement('div');
  slide.className = 'gh-photo-slide';
  slide.dataset.photoSlide = '';

  const img = document.createElement('img');
  img.src = item.src;
  if (item.srcset) img.srcset = item.srcset;
  img.sizes = root.hasAttribute('data-photo-detail')
    ? '(max-width: 1200px) 100vw, 1200px'
    : '(max-width: 640px) 100vw, 50vw';
  img.alt = item.alt;
  if (item.width) img.width = item.width;
  if (item.height) img.height = item.height;
  img.loading = 'lazy';
  img.decoding = 'async';

  const href = root.dataset.href;
  if (href) {
    const link = document.createElement('a');
    link.className = 'gh-photo-slide-link';
    link.href = href;
    if (!item.alt) link.setAttribute('aria-label', root.dataset.title || '');
    link.append(img);
    slide.append(link);
  } else {
    slide.append(img);
  }

  if (item.caption) {
    const caption = document.createElement('span');
    caption.className = 'gh-photo-caption';
    caption.innerHTML = item.caption;
    slide.append(caption);
  }
  return slide;
}

// Take the moved images out of the post body, with their emptied card
function removeFromBody(item) {
  const card = item.node.closest('.kg-gallery-card, .kg-image-card');
  const target = item.node.closest('.kg-gallery-image') || card;
  if (target) target.remove();
  if (card && card.matches('.kg-gallery-card')) {
    const hasCaption = card.querySelector(':scope > figcaption');
    if (!card.querySelector('img') && !hasCaption) card.remove();
  }
}

function countLabel(root, total) {
  return total === 1 ? root.dataset.countOne : root.dataset.countOther.replace('%', total);
}

// Fold the editorial alt/caption of a body copy into the slide that already
// shows the image. Returns false when both sides differ, so the copy must stay.
function mergeIntoSlide(item, slide) {
  if (!slide) return false;
  const img = slide.querySelector('img');
  let caption = slide.querySelector('.gh-photo-caption');
  const altOk = !item.alt || !img.alt || item.alt === img.alt;
  const captionOk = !item.caption || !caption || item.caption === caption.innerHTML;
  if (!altOk || !captionOk) return false;
  if (item.alt && !img.alt) {
    img.alt = item.alt;
    slide.querySelector('.gh-photo-slide-link')?.removeAttribute('aria-label');
  }
  if (item.caption && !caption) {
    caption = document.createElement('span');
    caption.className = 'gh-photo-caption';
    caption.innerHTML = item.caption;
    slide.append(caption);
  }
  return true;
}

function initSlider(root) {
  const track = root.querySelector('[data-photo-track]');
  if (!track) return;

  const detail = root.hasAttribute('data-photo-detail');
  const source = detail
    ? document.getElementById('gh-content')
    : root.querySelector('template[data-photo-source]')?.content;

  const seen = new Set();
  const slideByKey = new Map();
  for (const img of track.querySelectorAll('[data-photo-key]')) {
    const key = imageKey(img.dataset.photoKey);
    seen.add(key);
    slideByKey.set(key, img.closest('[data-photo-slide]'));
  }

  const items = source ? extractImages(source, seen) : [];
  const fresh = items.filter((item) => !item.duplicate);
  if (root.closest('[data-photo-cover]')) {
    const cover = track.querySelector('[data-photo-slide]');
    if (!cover && fresh.length) track.replaceChildren(buildSlide(fresh[0], root));
    const count = root.parentElement.querySelector('[data-photo-count]');
    const total = Number(Boolean(cover)) + fresh.length;
    if (count && total) {
      count.textContent = countLabel(root, total);
      count.hidden = false;
    }
    return;
  }
  if (fresh.length) {
    track.querySelector('[data-photo-fallback]')?.remove();
    for (const item of fresh) {
      const slide = buildSlide(item, root);
      slideByKey.set(item.key, slide);
      track.append(slide);
    }
  }
  // Body copies of images now in the slider go, once the slider holds their
  // alt and caption; a copy with different editorial text stays in the body
  if (detail) {
    for (const item of items) {
      if (!item.duplicate || mergeIntoSlide(item, slideByKey.get(item.key))) removeFromBody(item);
    }
  }

  const slides = [...track.querySelectorAll('[data-photo-slide]')];
  const count = (root.closest('.gh-photo-detail') || root.parentElement).querySelector(
    '[data-photo-count]',
  );
  if (count && slides.length) {
    count.textContent = countLabel(root, slides.length);
    count.hidden = false;
  }
  if (slides.length > 1) setupControls(root, track, slides);
}

export function initPhotos(scope = document) {
  const back = scope.querySelector('.gh-photo-back');
  if (back && document.referrer === back.href && history.length > 1) {
    back.addEventListener('click', (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      history.back();
    });
  }
  scope.querySelectorAll('[data-photo-slider]').forEach(initSlider);
  const grid = document.querySelector('.gh-photo-grid');
  if (!grid || !window.ResizeObserver) return;
  grid.dataset.columns = '';
  const observer = new ResizeObserver((entries) => {
    const unit = parseFloat(getComputedStyle(grid).gridAutoRows);
    for (const { target } of entries) {
      target.style.gridRowEnd = 'span ' + Math.ceil(target.getBoundingClientRect().height / unit);
    }
  });
  scope.querySelectorAll('[data-photo-cover]').forEach((card) => observer.observe(card));
}
