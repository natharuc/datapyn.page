/*
 * Shared behaviour: mobile menu, copy buttons and download links.
 *
 * Every link already points to a verified release in the HTML. js/releases.js
 * then returns the newest Tauri release and this markup is refreshed:
 *   [data-asset="windows"]   link to that file (hidden if the release lacks it)
 *   [data-size="windows"]    its size
 *   [data-file="windows"]    its file name, inside the commands
 *   [data-version]           release version
 *   [data-cta]               download button for the visitor's system
 *   [data-cta-size]          size of the file behind that button
 *   [data-os="windows"]      block highlighted on that system
 */
(function () {
  'use strict';

  const DOWNLOADS_PAGE = 'downloads.html';
  const OS_NAMES = { windows: 'Windows', macos: 'macOS', linux: 'Linux' };

  const userAgent = String(navigator.userAgent || '').toLowerCase();
  const os = detectOS();
  let release = null;

  function detectOS() {
    if (/android|iphone|ipad|ipod/.test(userAgent)) return 'other';
    const platform = String(
      (navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || ''
    ).toLowerCase();
    // iPadOS introduces itself as a Mac, but no Mac has a touch screen.
    if (platform.includes('mac') && navigator.maxTouchPoints > 1) return 'other';
    if (platform.includes('win') || userAgent.includes('windows')) return 'windows';
    if (platform.includes('mac') || userAgent.includes('mac os')) return 'macos';
    if (/linux|cros|x11/.test(`${platform} ${userAgent}`)) return 'linux';
    return 'other';
  }

  // Debian-based systems get the .deb; the AppImage runs on the others.
  function linuxAsset() {
    return /ubuntu|debian|linux mint|pop!_os|elementary|kali|raspbian|zorin/.test(userAgent) ? 'linuxDeb' : 'linuxAppImage';
  }

  // Phones and unsupported desktop architectures go to the list of files.
  function assetForVisitor() {
    if (os === 'other') return null;
    if (os !== 'macos' && /aarch64|arm64|armv7|i686/.test(userAgent)) return null;
    return os === 'linux' ? linuxAsset() : os;
  }

  function megabytes(bytes) {
    return `${Math.round(bytes / 1048576)} MB`;
  }

  function setText(selector, text, scope = document) {
    scope.querySelectorAll(selector).forEach((element) => { element.textContent = text; });
  }

  function applyRelease() {
    if (!release) return;
    setText('[data-version]', release.version);
    document.querySelectorAll('[data-release-link]').forEach((link) => { link.href = release.releaseUrl; });
    document.querySelectorAll('[data-asset]').forEach((link) => {
      const url = release.urls[link.dataset.asset];
      (link.closest('[data-asset-row]') || link).hidden = !url;
      if (url) link.href = url;
    });
    document.querySelectorAll('[data-size]').forEach((element) => {
      const bytes = release.sizes[element.dataset.size];
      if (bytes) element.textContent = megabytes(bytes);
    });
    document.querySelectorAll('[data-file]').forEach((element) => {
      const url = release.urls[element.dataset.file];
      if (url) element.textContent = url.split('/').pop();
    });
  }

  function applyButtons() {
    const asset = assetForVisitor();
    // applyRelease() has run, so the page itself holds the link and the size.
    const link = asset && document.querySelector(`a[data-asset="${asset}"]:not([data-cta])`);
    const url = asset && ((release && release.urls[asset]) || (link && link.href));
    const size = asset && document.querySelector(`[data-size="${asset}"]`);
    document.querySelectorAll('[data-cta]').forEach((button) => {
      button.href = url || DOWNLOADS_PAGE;
      if (OS_NAMES[os]) setText('[data-os-name]', OS_NAMES[os], button);
    });
    if (size) setText('[data-cta-size]', size.textContent);
    document.documentElement.classList.toggle('no-installer', !url);
  }

  function applyDetectedSystem() {
    document.querySelectorAll('[data-os]').forEach((block) => {
      block.classList.toggle('is-yours', block.dataset.os === os);
    });
    document.querySelectorAll('[data-asset^="linux"]').forEach((link) => {
      link.classList.toggle('is-pick', os === 'linux' && link.dataset.asset === linuxAsset());
    });
  }

  function applyStatus(source) {
    const status = document.getElementById('release-status');
    if (!status) return;
    status.dataset.state = !release ? 'unavailable' : source === 'fallback' ? 'fallback' : 'current';
    const date = release && new Date(release.release.published_at);
    if (!date || Number.isNaN(date.getTime())) return;
    status.querySelectorAll('[data-published]').forEach((element) => {
      element.textContent = date.toLocaleDateString(element.dataset.published, {
        day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
      });
    });
  }

  async function loadRelease() {
    if (!window.DataPynReleases) return;
    let storage = null;
    try { storage = window.localStorage; } catch (_) { /* Private browsing can disable storage. */ }
    release = await window.DataPynReleases.loadLatest({ storage });
    applyRelease();
    applyButtons();
    applyStatus(release && release.source);
  }

  function initMenu() {
    const button = document.querySelector('.menu-button');
    const nav = document.getElementById('site-nav');
    if (!button || !nav) return;
    const setOpen = (open) => {
      button.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('is-open', open);
    };
    button.addEventListener('click', () => setOpen(button.getAttribute('aria-expanded') !== 'true'));
    nav.addEventListener('click', (event) => { if (event.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || button.getAttribute('aria-expanded') !== 'true') return;
      setOpen(false);
      button.focus();
    });
  }

  function initCopy() {
    document.querySelectorAll('[data-copy]').forEach((button) => {
      button.addEventListener('click', async () => {
        const source = document.getElementById(button.dataset.copy);
        try {
          await navigator.clipboard.writeText(source.textContent.trim());
          button.classList.add('is-done');
          setTimeout(() => button.classList.remove('is-done'), 2000);
        } catch (_) {
          // Clipboard blocked: leave the text selected for a manual copy.
          getSelection().selectAllChildren(source);
        }
      });
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initMenu();
    initCopy();
    applyDetectedSystem();
    applyButtons();
    loadRelease();
  });
})();
