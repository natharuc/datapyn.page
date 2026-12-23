/*
 * Language. Loaded in <head> without defer, so the choice is made before the
 * first paint. Both languages live in the HTML and css/site.css hides the one
 * that does not match <html lang>. Without JavaScript the pages stay in English.
 */
(function () {
  'use strict';

  const KEY = 'datapyn-lang';
  const TAGS = { pt: 'pt-BR', en: 'en' };
  const root = document.documentElement;
  const english = new WeakMap();

  function initial() {
    const asked = new URLSearchParams(location.search).get('lang');
    if (TAGS[asked]) return asked;
    try {
      const saved = localStorage.getItem(KEY);
      if (TAGS[saved]) return saved;
    } catch (_) { /* Private browsing can disable storage. */ }
    return /^pt/i.test(navigator.language || '') ? 'pt' : 'en';
  }

  function get() {
    return root.lang === TAGS.pt ? 'pt' : 'en';
  }

  // Attributes and <title> cannot hold two elements. They keep the English text
  // in place and the Portuguese one in data-pt; data-pt-attr names the attribute.
  function localize() {
    document.querySelectorAll('[data-pt]').forEach((element) => {
      const attribute = element.dataset.ptAttr;
      if (!english.has(element)) {
        english.set(element, attribute ? element.getAttribute(attribute) : element.textContent);
      }
      const text = get() === 'pt' ? element.dataset.pt : english.get(element);
      if (attribute) element.setAttribute(attribute, text);
      else element.textContent = text;
    });
    document.querySelectorAll('[data-lang]').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.lang === get()));
    });
  }

  function set(lang) {
    if (!TAGS[lang] || lang === get()) return;
    // The two versions have different heights: keep the section being read in place.
    const reading = [...document.querySelectorAll('main > *, main section')]
      .filter((section) => {
        const { top, bottom } = section.getBoundingClientRect();
        return top <= innerHeight * 0.3 && bottom > 80;
      })
      .pop();
    const before = reading ? reading.getBoundingClientRect().top : 0;

    root.lang = TAGS[lang];
    try { localStorage.setItem(KEY, lang); } catch (_) { /* The choice lasts for this page only. */ }
    const url = new URL(location.href);
    if (url.searchParams.has('lang')) {
      url.searchParams.delete('lang');
      history.replaceState(null, '', url);
    }
    localize();
    if (reading) window.scrollBy({ top: reading.getBoundingClientRect().top - before, behavior: 'instant' });
    document.dispatchEvent(new CustomEvent('datapyn:lang', { detail: lang }));
  }

  root.lang = TAGS[initial()];
  root.classList.add('js');
  window.DataPynLang = { get, set };

  document.addEventListener('DOMContentLoaded', () => {
    localize();
    document.querySelectorAll('[data-lang]').forEach((button) => {
      button.addEventListener('click', () => set(button.dataset.lang));
    });
  });
})();
