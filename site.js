(() => {
  'use strict';
  // Keep bookmarks to the guide from the former single-page site working.
  if (document.querySelector('.screenshot-list')) {
    const guideFragments = new Set([
      '#guide', '#connect', '#jsonpath', '#dashboard', '#widgets', '#apple-shortcuts',
      '#tls', '#publish', '#topics', '#payloads', '#icloud', '#menu-bar',
      '#troubleshoot', '#message-table', '#value-analysis'
    ]);
    function forwardGuideBookmark() {
      if (guideFragments.has(location.hash)) {
        location.replace('guide.html' + (location.hash === '#guide' ? '' : location.hash));
      }
    }
    forwardGuideBookmark();
    window.addEventListener('hashchange', forwardGuideBookmark);
  }
  const config = window.MQTT_SITE || {};
  const publicURL = value => {
    try { const url = new URL(value); return url.protocol === 'https:' ? url.href : null; }
    catch { return null; }
  };
  const storeURL = publicURL(config.appStoreURL);
  if (storeURL) {
    const url = new URL(storeURL);
    const ua = navigator.userAgent;
    const isIPhone = /iPhone|iPod/.test(ua);
    // iPadOS can identify as a Mac when requesting desktop sites.
    const isIPad = /iPad/.test(ua) || (!isIPhone && /Macintosh/.test(ua) && navigator.maxTouchPoints > 1);

    let platform = 'mac';
    if (isIPad) platform = 'ipad';
    else if (isIPhone) platform = 'iphone';
    else if (/Android|Mobile/.test(ua)) platform = null;

    if (platform && url.hostname === 'apps.apple.com') {
      url.searchParams.set('platform', platform);
    }
    document.querySelectorAll('[data-store-link]').forEach(link => {
      link.href = url.href;
      if (platform === 'mac') link.textContent = 'Mac App Store';
    });
  }
  const email = typeof config.supportEmail === 'string' ? config.supportEmail.trim() : '';
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    document.querySelectorAll('[data-contact-link]').forEach(link => {
      link.href = 'mailto:' + encodeURIComponent(email).replace('%40', '@');
    });
  }
  const privacyURL = publicURL(config.privacyURL);
  if (privacyURL) document.querySelectorAll('[data-privacy-link]').forEach(link => { link.href = privacyURL; });

  const articles = [...document.querySelectorAll('.guide-article')];
  const tocLinks = [...document.querySelectorAll('.guide-toc a')];
  const search = document.getElementById('guide-search');
  function filterGuides() {
    const query = search.value.trim().toLowerCase();
    const words = query.split(/\s+/).filter(Boolean);
    let found = 0;
    articles.forEach(article => {
      const matches = words.every(word => article.textContent.toLowerCase().includes(word));
      article.hidden = !matches;
      if (matches) found++;
      const link = tocLinks.find(link => link.hash === '#' + article.id);
      if (link) link.hidden = !matches;
    });
    document.getElementById('guide-results').textContent = query ? `${found} matching ${found === 1 ? 'guide' : 'guides'}` : '';
    document.getElementById('empty-results').hidden = found !== 0;
    document.getElementById('clear-search').hidden = !query;
  }
  function clearSearch() { search.value = ''; filterGuides(); search.focus(); }
  if (search) {
    search.addEventListener('input', filterGuides);
    document.getElementById('clear-search').addEventListener('click', clearSearch);
    document.getElementById('reset-guide-search').addEventListener('click', clearSearch);
  }
  function openHashGuide(scroll = true) {
    let id;
    try { id = decodeURIComponent(location.hash.slice(1)); } catch { return; }
    const article = articles.find(article => article.id === id);
    if (!article) return;
    if (search && search.value) { search.value = ''; filterGuides(); }
    article.open = true;
    tocLinks.forEach(link => {
      if (link.hash === '#' + id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    if (scroll) requestAnimationFrame(() => article.scrollIntoView({ block: 'start', behavior: 'instant' }));
  }
  if (articles.length) {
    window.addEventListener('hashchange', () => openHashGuide());
    document.querySelectorAll('a[href^="#"]').forEach(link => link.addEventListener('click', () => {
      const article = articles.find(article => '#' + article.id === link.hash);
      if (article) {
        if (search.value) { search.value = ''; filterGuides(); }
        article.open = true;
        if (location.hash === link.hash) requestAnimationFrame(() => openHashGuide());
      }
    }));
    openHashGuide();
  }
  document.querySelectorAll('[data-copy]').forEach(button => {
    button.addEventListener('click', async () => {
      const code = document.getElementById(button.dataset.copy);
      try {
        await navigator.clipboard.writeText(code.textContent);
        button.textContent = 'Copied!';
      } catch {
        const range = document.createRange();
        range.selectNodeContents(code);
        const selection = window.getSelection();
        selection.removeAllRanges(); selection.addRange(range);
        button.textContent = 'Selected — copy manually';
      }
      setTimeout(() => { button.textContent = 'Copy'; }, 2500);
    });
  });
})();
