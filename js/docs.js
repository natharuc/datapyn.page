/*
 * Docs index: marks the section being read and, on small screens,
 * opens the list from the bar below the header.
 */
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const button = document.querySelector('.index-button');
    const index = document.getElementById('index');
    const links = new Map([...index.querySelectorAll('a')].map((link) => [link.hash.slice(1), link]));
    const sections = [...document.querySelectorAll('.doc > section')];
    let current = null;
    let queued = false;

    function setOpen(open) {
      button.setAttribute('aria-expanded', String(open));
      index.classList.toggle('is-open', open);
      document.body.style.overflow = open ? 'hidden' : '';
      if (open) keepVisible(links.get(current));
    }

    // Scrolls only the list, never the page.
    function keepVisible(link) {
      if (!link) return;
      const list = index.getBoundingClientRect();
      const item = link.getBoundingClientRect();
      if (item.top < list.top + 40) index.scrollTop -= list.top + 40 - item.top;
      else if (item.bottom > list.bottom - 40) index.scrollTop += item.bottom - list.bottom + 40;
    }

    function update() {
      queued = false;
      const line = innerHeight * 0.3;
      const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
      let section = sections[0];
      for (const item of sections) if (item.getBoundingClientRect().top <= line) section = item;
      if (atEnd) section = sections[sections.length - 1];
      if (section.id === current) return;
      if (current) links.get(current).removeAttribute('aria-current');
      current = section.id;
      const link = links.get(current);
      link.setAttribute('aria-current', 'true');
      // Both languages come along, and CSS shows the right one.
      button.querySelector('.index-now').innerHTML = link.innerHTML;
      keepVisible(link);
    }

    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
    addEventListener('scroll', queue, { passive: true });
    addEventListener('resize', queue);
    document.addEventListener('datapyn:lang', queue);

    button.addEventListener('click', () => setOpen(button.getAttribute('aria-expanded') !== 'true'));
    index.addEventListener('click', (event) => { if (event.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || button.getAttribute('aria-expanded') !== 'true') return;
      setOpen(false);
      button.focus();
    });
    matchMedia('(min-width: 1041px)').addEventListener('change', () => setOpen(false));

    update();
  });
})();
