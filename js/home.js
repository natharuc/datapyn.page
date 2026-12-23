/* Home page: the recording with its chapters, and the block you can rename. */
(function () {
  'use strict';

  const lang = window.DataPynLang;

  function initFilm() {
    const film = document.getElementById('film');
    if (!film) return;

    // When each step starts in each recording, in seconds.
    const CHAPTERS = {
      'pt': { sql: 0, name: 4.82, run: 6.28, python: 10.39, chart: 15.55 },
      'en': { sql: 0, name: 5.02, run: 6.39, python: 10.59, chart: 15.8 },
      'pt-m': { sql: 0, name: 4.82, run: 6.28, python: 11.11, chart: 16.71 },
      'en-m': { sql: 0, name: 5.02, run: 6.39, python: 11.49, chart: 17.05 },
    };

    const video = film.querySelector('video');
    const toggle = film.querySelector('.film-toggle');
    const steps = [...film.querySelectorAll('[data-chapter]')];
    const phone = matchMedia('(max-width: 760px)');
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches ||
      Boolean(navigator.connection && navigator.connection.saveData);

    let wanted = !calm;
    let visible = false;
    let take = null;
    let frame = 0;

    // Until the recording runs, the page shows its last frame.
    steps.forEach((step) => step.style.setProperty('--played', 1));
    steps[steps.length - 1].setAttribute('aria-current', 'step');

    function draw() {
      const marks = CHAPTERS[take];
      const now = video.currentTime;
      const starts = steps.map((step) => marks[step.dataset.chapter]);
      steps.forEach((step, index) => {
        const start = starts[index];
        const end = starts[index + 1] ?? video.duration;
        const active = now >= start && !(now >= end);
        step.style.setProperty('--played', Math.min(1, Math.max(0, (now - start) / (end - start))) || 0);
        if (active) step.setAttribute('aria-current', 'step');
        else step.removeAttribute('aria-current');
      });
      frame = video.paused ? 0 : requestAnimationFrame(draw);
    }

    function load() {
      const next = lang.get() + (phone.matches ? '-m' : '');
      if (next === take) return;
      take = next;
      film.classList.remove('has-video');
      video.src = `assets/app/film-${take}.mp4`;
    }

    function update() {
      if (wanted && visible) {
        load();
        video.play().catch(() => { /* Autoplay refused: the still image stays. */ });
      } else {
        video.pause();
      }
      toggle.dataset.state = wanted ? 'playing' : 'paused';
    }

    function goTo(step) {
      wanted = true;
      visible = true;
      load();
      const seek = () => {
        video.currentTime = CHAPTERS[take][step.dataset.chapter] + 0.01;
        update();
        draw();
      };
      if (video.readyState >= 1) seek();
      else video.addEventListener('loadedmetadata', seek, { once: true });
    }

    video.addEventListener('playing', () => {
      film.classList.add('has-video');
      if (!frame) draw();
    });
    toggle.addEventListener('click', () => {
      wanted = !wanted;
      if (wanted) visible = true;
      update();
    });
    steps.forEach((step) => step.addEventListener('click', () => goTo(step)));

    const reload = () => { if (take) { take = null; update(); } };
    document.addEventListener('datapyn:lang', reload);
    phone.addEventListener('change', reload);

    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    }, { threshold: 0.3 }).observe(film.querySelector('.film-screen'));
  }

  function initRename() {
    document.querySelectorAll('[data-rename]').forEach((input) => {
      const outputs = document.querySelectorAll(`[data-name-of="${input.id}"]`);
      const apply = () => {
        // Same rule as the app: a valid Python name that does not start with "_".
        const name = input.value.normalize('NFC').replace(/\s/g, '_').replace(/[^\p{L}\p{N}_]/gu, '').replace(/^[\p{N}_]+/u, '');
        if (name !== input.value) input.value = name;
        input.style.setProperty('--letters', Math.max(name.length, 2));
        // A block without a name gives a DataFrame called df.
        outputs.forEach((output) => { output.textContent = name || 'df'; });
      };
      input.addEventListener('input', (event) => { if (!event.isComposing) apply(); });
      input.addEventListener('compositionend', apply);
      apply();
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initFilm();
    initRename();
  });
})();
