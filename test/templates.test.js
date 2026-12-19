import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import Handlebars from 'handlebars';

/*
 * Regression guard for v0.2.2, which shipped a broken default.hbs: a helper
 * call written inside a CSS comment in the <style> block. Handlebars parses
 * .hbs files in full and knows nothing about CSS comments, so `{{asset}}` was
 * evaluated with no argument and Ghost threw "assetPath.match is not a
 * function" on every page. gscan compiles templates but never invokes helpers,
 * so nothing in the quality gate caught it.
 */

const IGNORED_DIRS = /^(node_modules|\.git|dist|demo|docs)$/;

function findTemplates(dir = '.', out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (IGNORED_DIRS.test(entry.name)) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) findTemplates(full, out);
    else if (entry.name.endsWith('.hbs')) out.push(full);
  }
  return out;
}

const templates = findTemplates();

describe('Pulse collection template', () => {
  const pulse = readFileSync('custom-pulse.hbs', 'utf8');
  const pulseCss = readFileSync('assets/css/theme/components/pulse.css', 'utf8');

  it('features the newest post and reuses the existing card partial for the rest', () => {
    expect(pulse).toContain('{{#foreach posts}}');
    expect(pulse).toContain('{{#match @index 0}}');
    expect(pulse).toContain('{{> "post-card"}}');
    expect(pulse).toContain('{{pagination}}');
  });

  it('keeps feature images responsive and provides a text-only fallback', () => {
    expect(pulse).toContain('fetchpriority="high"');
    expect(pulse).toContain('sizes="(min-width: 1200px) 54vw, 100vw"');
    expect(pulse).toContain('gh-pulse-featured-link--no-image');
    expect(pulseCss).toContain('@media (--to-mobile)');
  });
});

function makeHandlebars() {
  const hbs = Handlebars.create();
  // Mirrors Ghost's asset helper, which calls assetPath.match(...) and so
  // throws exactly like production when handed a non-string.
  hbs.registerHelper('asset', (assetPath) => {
    if (typeof assetPath !== 'string') {
      throw new TypeError('assetPath.match is not a function');
    }
    return new hbs.SafeString(`/assets/${assetPath}?v=test`);
  });

  hbs.registerHelper('is', function (context, options) {
    return options.data.root._context === context ? options.fn(this) : options.inverse(this);
  });

  const contextBlockHelper = function (name) {
    return function (options) {
      const value = this[name];
      return value ? options.fn(value) : options.inverse(this);
    };
  };

  hbs.registerHelper('primary_tag', contextBlockHelper('primary_tag'));
  hbs.registerHelper('primary_author', contextBlockHelper('primary_author'));
  hbs.registerHelper('author', contextBlockHelper('author'));
  hbs.registerHelper('post', contextBlockHelper('post'));
  hbs.registerHelper('page', contextBlockHelper('page'));
  hbs.registerHelper('navigation_item', contextBlockHelper('navigation_item'));

  const passthroughBlockHelper = function (...args) {
    const options = args[args.length - 1];
    return options && typeof options.fn === 'function' ? options.fn(this) : '';
  };
  for (const name of ['match', 'has', 'foreach', 'get', 'tags']) {
    hbs.registerHelper(name, passthroughBlockHelper);
  }

  hbs.registerHelper('t', (value) => value);
  hbs.registerHelper('url', function (options) {
    const siteUrl = options.data.root['@site'].url;
    if (options.hash.absolute && this.url?.startsWith('/')) return `${siteUrl}${this.url}`;
    return this.url || siteUrl;
  });

  for (const name of [
    'meta_title',
    'meta_description',
    'body_class',
    'ghost_head',
    'ghost_foot',
    'img_url',
    'date',
    'reading_time',
    'excerpt',
    'content',
    'pagination',
    'navigation',
    'recommendations',
    'readable_url',
    'post_class',
    'lang',
    'price',
    'tiers',
  ]) {
    hbs.registerHelper(name, () => '');
  }
  // Partials are exercised on their own; stub them so each file is isolated.
  for (const file of templates) {
    const name = file.replace(/^partials\//, '').replace(/\.hbs$/, '');
    hbs.registerPartial(name, '');
  }
  return hbs;
}

function readCssTree(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) readCssTree(full, out);
    else if (entry.name.endsWith('.css')) out.push(readFileSync(full, 'utf8'));
  }
  return out;
}

describe('Handlebars expressions in CSS/JS comments', () => {
  // Handlebars comments ({{!-- --}}) are stripped before rendering, so a helper
  // call inside one is inert. A CSS or JS comment is not — it still renders.
  const stripHandlebarsComments = (src) =>
    src
      .replace(/\{\{!--[\s\S]*?--\}\}/g, (m) => m.replace(/[^\n]/g, ' '))
      .replace(/\{\{![\s\S]*?\}\}/g, (m) => m.replace(/[^\n]/g, ' '));

  it.each(templates)('%s has no helper call inside a CSS/JS comment', (file) => {
    const stripped = stripHandlebarsComments(readFileSync(file, 'utf8'));
    const offenders = [];
    for (const comment of stripped.matchAll(/\/\*[\s\S]*?\*\//g)) {
      for (const expr of comment[0].matchAll(/\{\{[^}]*\}\}/g)) offenders.push(expr[0]);
    }
    expect(offenders).toEqual([]);
  });
});

describe('head-preload mirrors the rendered image candidate', () => {
  // partials/head-preload.hbs hand-copies the srcset/sizes of every LCP image
  // across the post / page / author / tag / home render paths. If a preload
  // and the <source> it mirrors drift apart, the browser downloads the image
  // twice instead of saving a round trip — invisible to gscan and to the
  // render tests, and it has already cost a release (v0.2.4 "correct the LCP
  // preload"). This asserts every preload has an exactly matching AVIF
  // <source> somewhere in the render templates.
  //
  // "Shape" = the ordered list of `<size>:<width>` pairs, ignoring which image
  // variable is passed; "sizes" = the media-query list, whitespace-collapsed.
  const norm = (s) => s.replace(/\s+/g, ' ').trim();
  const shapeOf = (srcset) =>
    [...srcset.matchAll(/img_url\s+[\w@.]+\s+size="(\w+)"\s+format="avif"\s*\}\}\s+(\d+w)/g)]
      .map((m) => `${m[1]}:${m[2]}`)
      .join(',');

  const preload = readFileSync('partials/head-preload.hbs', 'utf8');
  const preloads = [...preload.matchAll(/imagesrcset="([\s\S]*?)"\s+imagesizes="([\s\S]*?)"/g)].map(
    (m) => ({ shape: shapeOf(m[1]), sizes: norm(m[2]) }),
  );

  // srcset/sizes values contain nested double-quotes ({{img_url x size="m"}}),
  // so anchor each closing quote on what follows it rather than the first ".
  const attrPair = /srcset="([\s\S]*?)"\s+sizes="([\s\S]*?)"\s*>/;

  const rendered = new Set();
  for (const file of templates) {
    if (file.includes('head-preload')) continue;
    for (const tag of readFileSync(file, 'utf8').matchAll(/<source\b[\s\S]*?>/g)) {
      if (!/type="image\/avif"/.test(tag[0])) continue;
      const m = tag[0].match(attrPair);
      if (m) rendered.add(`${shapeOf(m[1])}|${norm(m[2])}`);
    }
  }

  it('every head-preload link has candidates to mirror', () => {
    expect(preloads.length).toBeGreaterThan(0);
  });

  it.each(preloads)('preload %o matches a rendered <source>', ({ shape, sizes }) => {
    expect(shape).not.toBe('');
    expect([...rendered]).toContain(`${shape}|${sizes}`);
  });
});

describe('data-astryx-* attributes are all styled', () => {
  // Every data-astryx-* hook a template emits must be selected by at least one
  // rule in assets/css/ (theme or vendored Astryx). An attribute nothing
  // styles is dead weight on every page and misleads a reader into thinking
  // an Astryx component sits behind it — the theme only consumes the tokens.
  const css = readCssTree('assets/css').join('\n');
  const used = new Set();
  for (const file of templates) {
    for (const m of readFileSync(file, 'utf8').matchAll(/data-astryx-([a-z-]+)/g)) {
      used.add(m[1]);
    }
  }

  it.each([...used])('data-astryx-%s has a CSS selector', (name) => {
    expect(css).toMatch(new RegExp(`\\[data-astryx-${name}[\\]=~*|^$]`));
  });
});

describe('breadcrumbs SEO coverage', () => {
  const breadcrumbs = readFileSync('partials/breadcrumbs.hbs', 'utf8');
  const postTemplate = readFileSync('post.hbs', 'utf8');
  const specialTitle = `Mario's "blog" & Back\\slash`;

  const decodeHtml = (value) =>
    value
      .replace(/&quot;/g, '"')
      .replace(/&#x27;/g, "'")
      .replace(/&#39;/g, "'")
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>');

  function renderBreadcrumbs(context, data = {}) {
    const hbs = makeHandlebars();
    return hbs.compile(breadcrumbs)({
      _context: context,
      '@site': { url: 'https://example.com', title: 'Test' },
      url: `/${context}/special/`,
      ...data,
    });
  }

  function microdataNames(html) {
    return [...html.matchAll(/<span itemprop="name">([\s\S]*?)<\/span>/g)].map((m) =>
      decodeHtml(m[1]),
    );
  }

  it('post template includes the breadcrumbs partial', () => {
    expect(postTemplate).toContain('{{> "breadcrumbs"}}');
  });

  it.each(['post', 'page', 'tag', 'author'])(
    '%s context emits BreadcrumbList microdata',
    (context) => {
      expect(breadcrumbs).toContain(`{{#is "${context}"}}`);
      expect(breadcrumbs).toContain('itemscope itemtype="https://schema.org/BreadcrumbList"');
    },
  );

  it.each([
    {
      label: 'post with primary tag',
      context: 'post',
      data: {
        title: specialTitle,
        primary_tag: { name: specialTitle, url: '/tag/special/' },
      },
      expected: ['Home', specialTitle, specialTitle],
    },
    {
      label: 'post without primary tag',
      context: 'post',
      data: { title: specialTitle },
      expected: ['Home', specialTitle],
    },
    {
      label: 'page',
      context: 'page',
      data: { title: specialTitle },
      expected: ['Home', specialTitle],
    },
    {
      label: 'tag',
      context: 'tag',
      data: { name: specialTitle },
      expected: ['Home', specialTitle],
    },
    {
      label: 'author',
      context: 'author',
      data: { name: specialTitle },
      expected: ['Home', specialTitle],
    },
  ])(
    '$label preserves special characters in rendered microdata names',
    ({ context, data, expected }) => {
      const html = renderBreadcrumbs(context, data);
      expect(microdataNames(html)).toEqual(expected);
      expect(html).not.toContain('<script type="application/ld+json">');
    },
  );
});

describe('templates render without invoking helpers incorrectly', () => {
  // Stubbing Ghost's full data shape is out of scope, so a template may still
  // fail on missing fixture data ("Cannot read properties of undefined"). That
  // is noise. What must never happen is a helper being *invoked wrongly* — the
  // v0.2.2 failure mode — which surfaces as a TypeError of the "x is not a
  // function" kind. Only that class fails the test.
  it.each(templates)('%s never invokes a helper with a bad argument', (file) => {
    const hbs = makeHandlebars();
    const render = hbs.compile(readFileSync(file, 'utf8'));
    let helperMisuse = null;
    try {
      render({ '@site': { url: 'https://example.com', title: 'Test' } });
    } catch (err) {
      if (/is not a function/.test(err.message)) helperMisuse = err.message;
    }
    expect(helperMisuse).toBeNull();
  });
});

describe('site footer credits', () => {
  function renderFooter() {
    const hbs = makeHandlebars();
    return hbs.compile(readFileSync('partials/site-footer.hbs', 'utf8'))({
      '@site': {
        url: 'https://example.com',
        title: 'Astrix Test',
      },
    });
  }

  it('separates credit link text from the visually hidden new-tab warning', () => {
    const html = renderFooter();

    expect(html).toMatch(
      /<a href="https:\/\/adrianoamalfi\.com\/astrix\/" target="_blank" rel="noopener noreferrer">Astrix <span class="u-visually-hidden">Opens in a new tab<\/span><\/a>/,
    );
    expect(html).toMatch(
      /<a href="https:\/\/ghost\.org" target="_blank" rel="noopener noreferrer">Ghost <span class="u-visually-hidden">Opens in a new tab<\/span><\/a>/,
    );
  });
});

describe('footer recommendations partial', () => {
  function recommendationsHandlebars() {
    const hbs = Handlebars.create();
    hbs.registerHelper('t', (key) => key);
    hbs.registerHelper('readable_url', (url) => new URL(url).hostname);
    hbs.registerHelper('foreach', hbs.helpers.each);
    // Ghost's url helper resolves a recommendation (neither post nor tag nor
    // author) to the publication root. Register that behaviour so {{url}}
    // really collides with the property, unlike the old helper-free fixture.
    hbs.registerHelper('url', () => new hbs.SafeString('/'));
    return hbs;
  }

  function renderRecommendations(recommendations) {
    const hbs = recommendationsHandlebars();
    return hbs.compile(readFileSync('partials/recommendations.hbs', 'utf8'))({ recommendations });
  }

  it('reproduces the helper collision that sent external links to the homepage', () => {
    const hbs = recommendationsHandlebars();
    const html = hbs.compile(
      '{{#foreach recommendations}}<a href="{{url}}">{{readable_url url}}</a>{{/foreach}}',
    )({
      recommendations: [{ url: 'https://diariodiunanalista.it/' }],
    });

    expect(html).toBe('<a href="/">diariodiunanalista.it</a>');
  });

  it('uses each recommendation URL including paths, query strings and fragments', () => {
    const html = renderRecommendations([
      { id: 'rec-1', title: 'Analista', url: 'https://diariodiunanalista.it/' },
      { id: 'rec-2', title: 'Pomaro', url: 'https://alessiopomaro.it/articles/?a=1&b=two#section' },
    ]);

    expect(html).toContain('href="https://diariodiunanalista.it/" data-recommendation="rec-1"');
    expect(html).toContain(
      'href="https://alessiopomaro.it/articles/?a&#x3D;1&amp;b&#x3D;two#section" data-recommendation="rec-2"',
    );
    expect(html).not.toContain('href="/"');
    expect(html).toContain('>diariodiunanalista.it</span>');
    expect(html).toContain('>alessiopomaro.it</span>');
    expect(readFileSync('partials/site-footer.hbs', 'utf8')).toContain(
      '{{recommendations limit="4"}}',
    );
  });

  it('escapes recommendation attributes and text', () => {
    const html = renderRecommendations([
      {
        id: 'rec-"quoted"',
        url: 'https://example.com/?q="quoted"&page=2',
        title: '<script>alert("title")</script>',
        description: '<img src=x onerror="alert(1)">',
        favicon: 'https://example.com/icon.png?q="quoted"',
      },
    ]);

    expect(html).toContain('href="https://example.com/?q&#x3D;&quot;quoted&quot;&amp;page&#x3D;2"');
    expect(html).toContain('data-recommendation="rec-&quot;quoted&quot;"');
    expect(html).toContain('src="https://example.com/icon.png?q&#x3D;&quot;quoted&quot;"');
    expect(html).toContain('&lt;script&gt;alert(&quot;title&quot;)&lt;/script&gt;');
    expect(html).toContain('&lt;img src&#x3D;x onerror&#x3D;&quot;alert(1)&quot;&gt;');
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('<img src=x');
  });

  it('renders nothing when Ghost returns no recommendations', () => {
    const html = renderRecommendations([]);

    expect(html.trim()).toBe('');
    expect(html).not.toContain('gh-footer-recommendations');
    expect(html).not.toContain('Recommended sites');
  });

  it('renders the section and list when recommendations exist', () => {
    const html = renderRecommendations([
      {
        id: 'rec-1',
        title: 'Example Journal',
        url: 'https://example.com/',
        favicon: 'https://example.com/favicon.ico',
        description: 'Independent notes from the web.',
      },
      {
        id: 'rec-2',
        title: 'No Icon Weekly',
        url: 'https://weekly.example/',
      },
    ]);

    expect(html).toContain('class="gh-footer-recommendations"');
    expect(html).toContain('Recommended sites');
    expect(html).toContain('class="recommendations gh-recommendations-list"');
    expect(html).toContain('Example Journal');
    expect(html).toContain('No Icon Weekly');
    expect(html).toContain('https://example.com/favicon.ico');
  });

  it('includes a visually hidden new-tab warning inside each recommendation link', () => {
    const html = renderRecommendations([
      {
        id: 'rec-1',
        title: 'Example Journal',
        url: 'https://example.com/',
      },
    ]);

    expect(html).toMatch(
      /<a class="gh-recommendation-link" href="https:\/\/example\.com\/" data-recommendation="rec-1" target="_blank" rel="noopener">[\s\S]*<span class="u-visually-hidden">Opens in a new tab<\/span>[\s\S]*<\/a>/,
    );
  });
});

describe('v0.4.0 reader conveniences', () => {
  const site = { '@site': { url: 'https://example.com', title: 'Astrix Test' } };

  it('share row ships a native Web Share button, hidden until JS reveals it', () => {
    const hbs = makeHandlebars();
    const html = hbs.compile(readFileSync('partials/share.hbs', 'utf8'))({
      ...site,
      url: '/my-post/',
    });

    // The native button is present in the markup but hidden by default so the
    // row is identical without JavaScript; share.js unhides it where
    // navigator.share exists.
    expect(html).toContain('data-web-share');
    expect(html).toMatch(/class="gh-icon-button gh-share-native"[\s\S]*?hidden/);
    expect(html).toContain('aria-label="Share"');

    // Progressive enhancement: the native button precedes the plain-anchor
    // social links, so a supporting browser shows it first.
    expect(html.indexOf('data-web-share')).toBeLessThan(html.indexOf('twitter.com/intent'));
  });

  it('header renders the search shortcut hint next to the search button', () => {
    const hbs = makeHandlebars();
    const html = hbs.compile(readFileSync('partials/site-header.hbs', 'utf8'))(site);

    expect(html).toContain('data-ghost-search');
    // The kbd hint is decorative (the button already carries the label), so it
    // is hidden from assistive tech; search-shortcut.js rewrites ⌘K → CtrlK.
    expect(html).toMatch(/<kbd class="gh-search-kbd" aria-hidden="true">⌘K<\/kbd>/);
    expect(html.indexOf('data-ghost-search')).toBeLessThan(html.indexOf('gh-search-kbd'));
  });

  it('code blocks carry a language badge hook in the prose styles', () => {
    const prose = readFileSync('assets/css/theme/prose.css', 'utf8');
    expect(prose).toContain('.gh-code-lang');
    // The badge is added by code-copy.js from the code element's language-*
    // class; the CSS reserves room by pushing the code text down.
    expect(prose).toMatch(/\.gh-content pre:has\(\.gh-code-lang\) code/);
  });
});

describe('v0.4.0 page & post templates', () => {
  // The {{#post}} block helper reads `this.post`, so the context must carry a
  // post object for the block body to render at all.
  const context = {
    '@site': { url: 'https://example.com', title: 'Astrix Test' },
    post: { title: 'Page Title', url: '/page/', content: '<p>Body copy.</p>' },
  };

  it('Portfolio renders the page and binds a uniform grid to #portfolio/#project', () => {
    // The project grid is data-driven ({{#get}}); stub it out so the page
    // header renders in isolation, and assert the grid's binding on the source.
    const hbs = makeHandlebars();
    hbs.registerHelper('get', () => '');
    const html = hbs.compile(readFileSync('custom-portfolio.hbs', 'utf8'))(context);

    expect(html).toContain('gh-portfolio-page');
    expect(html).toContain('Page Title');

    const src = readFileSync('custom-portfolio.hbs', 'utf8');
    expect(src).toContain('gh-feed--portfolio');
    expect(src).toContain('tag:[portfolio,project]');
    expect(src).toContain('order="published_at desc"');
  });

  it('Landing renders page content with no title, breadcrumbs, or article chrome', () => {
    const html = makeHandlebars().compile(readFileSync('custom-landing.hbs', 'utf8'))(context);

    expect(html).toContain('gh-landing');
    expect(html).not.toContain('gh-article-title');
    expect(html).not.toContain('breadcrumbs');
  });

  it('Note keeps the title but drops the table-of-contents rail', () => {
    const html = makeHandlebars().compile(readFileSync('custom-note.hbs', 'utf8'))(context);

    expect(html).toContain('gh-article--note');
    expect(html).toContain('gh-article-title');
    // The TOC rail (present in post.hbs) is absent from the Note template.
    expect(html).not.toContain('gh-toc-column');
    expect(html).not.toContain('has-toc');
  });
});

describe('v0.4.1 reader & a11y refinements', () => {
  const site = { '@site': { url: 'https://example.com', title: 'Astrix Test' } };

  it('lightbox is a native <dialog> (modal focus trap, focus restore for free)', () => {
    const js = readFileSync('assets/js/modules/lightbox.js', 'utf8');
    expect(js).toContain("document.createElement('dialog')");
    expect(js).toContain('overlay.showModal()');
    // The manual role/aria-modal and the hand-rolled Tab focus trap are gone —
    // the dialog element owns the modal focus trap now.
    expect(js).not.toContain("overlay.setAttribute('role', 'dialog')");
    expect(js).not.toContain("e.key === 'Tab'");
    // Escape closes via an explicit branch (the native <dialog> also handles
    // it, but the branch keeps the behaviour identical in every environment).
    expect(js).toMatch(/e\.key === 'Escape'[\s\S]*?close\(\)/);
    // Focus returns to the trigger on the dialog's close event.
    expect(js).toMatch(/addEventListener\('close'[\s\S]*?trigger\.focus\(\)/);
  });

  it('closed lightbox dialog is display:none (no stray full-viewport box)', () => {
    // A closed <dialog> is display:none in the UA stylesheet. The flex layout
    // must only apply when :open, or a dismissed lightbox leaves a dark box at
    // the end of the page.
    const css = readFileSync('assets/css/theme/components/lightbox.css', 'utf8');
    expect(css).toMatch(/\.gh-lightbox:open\s*{[^}]*display:\s*flex/);
    // The base .gh-lightbox rule must not set display:flex itself.
    const baseRule = css.match(/\.gh-lightbox\s*{[^}]*}/)?.[0] ?? '';
    expect(baseRule).not.toMatch(/display:\s*flex/);
  });

  it('mobile drawer makes the rest of the page inert while open', () => {
    const js = readFileSync('assets/js/modules/nav.js', 'utf8');
    expect(js).toMatch(/el\.inert = inert/);
    // setPageInert is wired into the open/close path.
    expect(js).toContain('setPageInert(open)');
  });

  it('search hint no longer reads the deprecated navigator.platform', () => {
    const js = readFileSync('assets/js/modules/search-shortcut.js', 'utf8');
    expect(js).not.toContain('navigator.platform');
    expect(js).toContain('navigator.userAgent');
  });

  it('infinite scroll prefetches 500px ahead, not 900px', () => {
    const js = readFileSync('assets/js/modules/infinite-scroll.js', 'utf8');
    expect(js).toContain("rootMargin: '500px 0px'");
    expect(js).not.toContain("rootMargin: '900px 0px'");
  });

  it('header drops the backdrop blur on mobile', () => {
    const css = readFileSync('assets/css/theme/components/header.css', 'utf8');
    expect(css).toMatch(/@media \(--to-mobile\)[\s\S]*?backdrop-filter: none/);
  });

  it('color-scheme toggle shows a distinct icon for the system mode', () => {
    const header = readFileSync('partials/site-header.hbs', 'utf8');
    expect(header).toContain('{{> "icons/system"}}');
    const css = readFileSync('assets/css/theme/components/header.css', 'utf8');
    expect(css).toContain("html[data-scheme-choice='system'] #gh-scheme-toggle .gh-icon-system");
    const js = readFileSync('assets/js/modules/color-scheme.js', 'utf8');
    expect(js).toContain('html.dataset.schemeChoice = scheme;');
  });

  it('empty state names the tag or author when their archive is empty', () => {
    const hbs = Handlebars.create();
    // A t helper that substitutes {name} so the render proves the value flows
    // through, not just that the right key was chosen.
    hbs.registerHelper('t', (key, options) => {
      const name = options && options.hash ? options.hash.name : undefined;
      return String(key).replace('{name}', name != null ? name : '');
    });
    hbs.registerPartial('icons/search', '<svg></svg>');
    const render = hbs.compile(readFileSync('partials/empty-state.hbs', 'utf8'));

    const withName = render({ ...site, name: 'Design' });
    expect(withName).toContain('There are no posts for Design right now. Check back soon.');
    expect(withName).not.toContain('There are no posts to show right now');

    const generic = render(site);
    expect(generic).toContain('There are no posts to show right now. Check back soon.');
  });

  it('tag and author archives pass their name to the empty state', () => {
    expect(readFileSync('tag.hbs', 'utf8')).toContain(
      '{{#tag}}{{> "empty-state" name=name}}{{/tag}}',
    );
    expect(readFileSync('author.hbs', 'utf8')).toMatch(
      /{{#author}}\s*{{#get "posts"[^]*?{{else}}\s*{{> "empty-state" name=name}}\s*{{\/if}}/,
    );
  });
});
