/* Automatic infinite loading on paginated feeds: when the pagination nav
   approaches the viewport, fetch the next page and append its cards.
   No-JS, crawlers, Save-Data users and fetch failures keep (or get back)
   the classic prev/next pagination. */
export function initInfiniteScroll(preparePhotos) {
  const nav = document.querySelector('.gh-pagination[data-loading]');
  const grid = document.querySelector('.gh-photo-grid');
  const feed = grid || document.querySelector('.gh-feed');
  if (!nav || !feed || !window.IntersectionObserver) return;
  const selector = grid ? '.gh-photo-title a' : '.gh-card-link';
  const restore = grid && history.state?.photoArchive;
  let pageCount = 1;
  if (grid) {
    window.addEventListener('pagehide', () => {
      history.replaceState(
        { ...history.state, photoArchive: { pageCount, y: window.scrollY } },
        '',
      );
    });
  }

  const link = nav.querySelector('a[rel="next"]');
  if (!link) return;

  // Auto-fetching pages against the user's wish to save data is rude
  if (navigator.connection?.saveData) return;

  const label = nav.querySelector('.gh-pagination-label');
  const loadingText = nav.dataset.loading;
  const errorText = nav.dataset.error;
  let nextUrl = link.href;
  let busy = false;

  // Links become a status row; classic pagination returns on fetch failure
  nav.classList.add('gh-pagination--infinite');

  const restoreClassic = () => {
    observer.disconnect();
    nav.classList.remove('gh-pagination--infinite');
  };

  const loadNext = async () => {
    if (busy || !nextUrl) return;
    busy = true;

    const idleText = label?.textContent;
    if (label && loadingText) label.textContent = loadingText;
    feed.setAttribute('aria-busy', 'true');

    try {
      const response = await fetch(nextUrl);
      if (!response.ok) throw new Error(String(response.status));
      const doc = new DOMParser().parseFromString(await response.text(), 'text/html');

      // Skip cards already on the page (e.g. featured posts shown in the slider)
      const seen = new Set([...feed.querySelectorAll(selector)].map((a) => a.href));
      const incoming = doc.querySelector(grid ? '.gh-photo-grid' : '.gh-feed');
      if (!incoming) throw new Error('Missing feed');
      if (grid) preparePhotos(incoming);
      for (const card of [...incoming.children]) {
        const url = card.querySelector(selector)?.href;
        if (url && seen.has(url)) continue;
        if (url) seen.add(url);
        feed.append(card);
      }

      if (label) {
        const nextLabel = doc.querySelector('.gh-pagination-label');
        label.textContent = nextLabel ? nextLabel.textContent : idleText;
      }

      const next = doc.querySelector('.gh-pagination a[rel="next"]');
      pageCount++;
      nextUrl = next ? next.href : null;
      link.href = nextUrl || link.href;

      if (!nextUrl) {
        observer.disconnect();
        if (grid) nav.hidden = true;
      } else if (pageCount < restore?.pageCount) {
        return;
      } else {
        // Re-observing always reports current state: chains another load
        // when a short page leaves the sentinel still inside the margin
        observer.unobserve(nav);
        if (grid) requestAnimationFrame(() => requestAnimationFrame(() => observer.observe(nav)));
        else observer.observe(nav);
      }
    } catch {
      // Stop auto-loading at once so a failing URL isn't retried on every
      // scroll, tell the reader why (the label is aria-live=polite, so it's
      // announced), then fall back to classic prev/next pagination.
      observer.disconnect();
      if (label) label.textContent = errorText || idleText || '';
      setTimeout(restoreClassic, 3000);
    } finally {
      feed.removeAttribute('aria-busy');
      busy = false;
    }
  };

  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) loadNext();
    },
    // 500px prefetches the next page just before it scrolls into view — close
    // enough to feel instant, far enough to avoid fetching pages a reader
    // never reaches on a long feed.
    { rootMargin: '500px 0px' },
  );

  if (restore) {
    const resume = async () => {
      while (nextUrl && pageCount < restore.pageCount) {
        const before = pageCount;
        await loadNext();
        if (pageCount === before) return;
      }
      await Promise.all(
        [...grid.querySelectorAll('img')].map((img) => {
          img.loading = 'eager';
          return img.decode().catch(() => {});
        }),
      );
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          window.scrollTo({ top: restore.y, behavior: 'instant' });
          if (nextUrl) observer.observe(nav);
        }),
      );
    };
    resume();
  } else observer.observe(nav);
}
