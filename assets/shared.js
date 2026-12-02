(() => {
  'use strict';

  const icons = {
    logo: '<path d="M2.5 8V3.5h5m9 0h5V8m0 8v4.5h-5m-9 0h-5V16"/><path d="m9 8 6 4-6 4Z" fill="currentColor" stroke-width="1"/>',
    play: '<path d="m8 5 11 7-11 7Z" fill="currentColor" stroke-width="1"/>',
    pause: '<path d="M9 5v14m6-14v14" stroke-width="2.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    grid: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11M4 6h1m-1 6h1m-1 6h1"/>',
    download: '<path d="M12 3v12m-4-4 4 4 4-4M5 16v4h14v-4"/>',
    upload: '<path d="M12 16V4m-4 4 4-4 4 4M5 16v4h14v-4"/>',
    print: '<path d="M7 8V3h10v5M6 16H4V8h16v8h-2M7 13h10v8H7zm10-2h.1"/>',
    arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
    upRight: '<path d="M6 18 18 6M7 6h11v11"/>',
    chevron: '<path d="m6 9 6 6 6-6"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m3 16 5-5 4 4 4-5 5 5"/><circle cx="8" cy="8" r="1"/>',
    copy: '<path d="M8 15H4V4h11v4"/><rect x="8" y="8" width="12" height="12" rx="2"/>',
    trash: '<path d="M4 6h16M9 6V3h6v3M6 6l1 14h10l1-14M10 10v6m4-6v6"/>',
    up: '<path d="m6 11 6-6 6 6m-6-6v14"/>',
    down: '<path d="M12 5v14m-6-6 6 6 6-6"/>',
    check: '<path d="m5 12 4 4 10-9"/>',
    lock: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v2"/>',
    layers: '<path d="m3 9 9-5 9 5-9 5Zm0 4 9 5 9-5m-18 4 9 5 9-5"/>',
    prompt: '<path d="m8 6-5 6 5 6m8-12 5 6-5 6m-3-14-2 16"/>',
    back: '<path d="M19 12H5m6 6-6-6 6-6"/>',
    prev: '<path d="M6 5v14m12-14L8 12l10 7Z"/>',
    next: '<path d="M18 5v14M6 5l10 7-10 7Z"/>',
    sound: '<path d="M4 10v4h4l4 4V6l-4 4Zm12-1a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12"/>'
  };
  function icon(name) {
    return '<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">' + (icons[name] || '') + '</svg>';
  }

  function read(key) {
    try { return localStorage.getItem('shotdeck.' + key); } catch { return null; }
  }

  function write(key, value) {
    try {
      if (value === null) localStorage.removeItem('shotdeck.' + key);
      else localStorage.setItem('shotdeck.' + key, value);
      return true;
    } catch { return false; }
  }

  const locale = () => read('lang') === 'zh' || new URLSearchParams(location.search).get('lang') === 'zh' ? 'zh' : 'en';
  function languageLinks(lang) {
    document.querySelectorAll('[data-local-link]').forEach(link => {
      const url = new URL(link.getAttribute('href'), location.href);
      if (lang === 'zh') url.searchParams.set('lang', 'zh');
      else url.searchParams.delete('lang');
      link.href = url.href;
    });
  }
  function applyLanguage(lang) {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    document.querySelectorAll('[data-zh]').forEach(node => {
      node.dataset.en ??= node.textContent;
      node.textContent = lang === 'zh' ? node.dataset.zh : node.dataset.en;
    });
    document.querySelectorAll('[data-language]').forEach(button => {
      button.textContent = lang === 'en' ? '简体中文' : 'English';
      button.setAttribute('aria-label', lang === 'en' ? '切换至简体中文' : 'Switch to English');
    });
    languageLinks(lang);
  }
  function toggleLanguage(lang) {
    const next = lang === 'zh' ? 'en' : 'zh';
    write('lang', next);
    const url = new URL(location.href);
    if (url.searchParams.has('lang')) {
      if (next === 'zh') url.searchParams.set('lang', 'zh');
      else url.searchParams.delete('lang');
      try { history.replaceState(null, '', url); }
      catch { location.replace(url.href); }
    }
    applyLanguage(next);
    return next;
  }

  function toast(message) {
    const target = document.getElementById('toast');
    if (!target) return;
    target.textContent = message;
    target.dataset.visible = 'true';
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => { target.dataset.visible = 'false'; }, 4200);
  }

  function connectCheckout(getLanguage) {
    document.addEventListener('click', event => {
      const link = event.target.closest('a[data-checkout]');
      if (!link || !link.getAttribute('href').startsWith('[[')) return;
      event.preventDefault();
      const message = getLanguage() === 'zh' ? '此渠道的链接待商家配置。' : 'This link will open when the seller connects this channel.';
      const feedback = link.closest('dialog')?.querySelector('#license-feedback');
      if (feedback) feedback.textContent = message;
      else toast(message);
    });
  }

  document.querySelectorAll('[data-icon]').forEach(element => { element.innerHTML = icon(element.dataset.icon); });
  window.ShotDeckUI = { icon, read, write, locale, applyLanguage, toggleLanguage, toast, connectCheckout };
})();
