(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = window.matchMedia('(pointer: fine)').matches;
  document.addEventListener('DOMContentLoaded', () => {
    const detail = document.getElementById('detail');
    const sheet = detail?.querySelector('.detail-sheet');
    const cards = [...document.querySelectorAll('.card')];
    if (!detail || !sheet || !cards.length) return;

    const title = detail.querySelector('#detail-title');
    const kicker = detail.querySelector('.detail-kicker');
    const role = detail.querySelector('.detail-role');
    const body = detail.querySelector('.detail-body');
    const print = detail.querySelector('.detail-print');
    const closeButton = detail.querySelector('.detail-close');
    let lastFocus = null;

    const close = () => {
      detail.classList.remove('is-open');
      detail.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('is-detail');
      if (lastFocus) lastFocus.focus();
    };
    const open = (data, focusFrom) => {
      lastFocus = focusFrom || document.activeElement;
      title.textContent = data.title || '';
      title.classList.toggle('is-long', (data.title || '').length > 28);
      kicker.textContent = data.kicker || '';
      role.textContent = data.role || '';
      if (data.html) body.innerHTML = data.html;
      else body.textContent = data.body || '';
      print.classList.remove('is-photo', 'is-long');
      if (data.image) {
        print.hidden = false;
        print.classList.add('is-photo');
        const photo = document.createElement('img');
        photo.src = data.image;
        photo.alt = data.imageAlt || '';
        print.replaceChildren(photo);
      } else if (data.paper) {
        print.hidden = false;
        print.style.setProperty('--paper', data.paper);
        print.style.setProperty('--ink', data.ink || '#111');
        print.textContent = data.name || '';
        print.classList.toggle('is-long', (data.name || '').length > 28);
      } else {
        print.hidden = true;
      }
      detail.classList.add('is-open');
      detail.setAttribute('aria-hidden', 'false');
      document.body.classList.add('is-detail');
      closeButton.focus();
    };

    cards.forEach(card => {
      card.addEventListener('click', () => open({
        title: card.dataset.name,
        kicker: card.dataset.period,
        role: card.dataset.role,
        body: card.dataset.body,
        html: card.dataset.html || '',
        paper: card.dataset.paper,
        ink: card.dataset.ink,
        name: card.dataset.name,
        image: card.dataset.image || '',
        imageAlt: card.dataset.name || ''
      }, card));
    });

    detail.addEventListener('click', event => {
      if (event.target.closest('[data-close]')) close();
    });
    document.addEventListener('keydown', event => {
      if (!detail.classList.contains('is-open')) return;
      if (event.key === 'Escape') close();
      if (event.key !== 'Tab') return;
      const items = [...sheet.querySelectorAll('button, a')].filter(item => !item.hidden && item.offsetParent !== null);
      if (!items.length) return;
      const first = items[0];
      const last = items.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });

    const aboutLink = document.querySelector('a[href="#about"]');
    const aboutSource = document.getElementById('about-source');
    const openAbout = () => {
      if (!aboutSource) return;
      open({ title: 'About', kicker: 'Kayla Gelman', html: aboutSource.innerHTML, image: '/kayla.jpg', imageAlt: 'Kayla Gelman' }, aboutLink);
    };
    aboutLink?.addEventListener('click', event => {
      event.preventDefault();
      openAbout();
    });
    if (location.hash === '#about') openAbout();

    const cluster = document.getElementById('work');
    const run = document.querySelector('.home-run');
    if (cluster && run) {
      const homeCards = [...cluster.querySelectorAll('.card')];
      const count = homeCards.length;
      const span = Math.max(count - 1, 1);
      let target = 0;
      let current = 0;
      let lastTime = performance.now();
      let px = 0;
      let py = 0;
      let cx = 0;
      let cy = 0;
      if (!reduce && fine) {
        window.addEventListener('pointermove', event => {
          px = event.clientX / window.innerWidth - 0.5;
          py = event.clientY / window.innerHeight - 0.5;
        });
      }
      const place = () => {
        if (!document.body.classList.contains('is-detail')) {
          const distance = Math.max(1, run.offsetHeight - window.innerHeight);
          target = Math.min(span, Math.max(0, (window.scrollY / distance) * span));
        }
        const now = performance.now();
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;
        if (reduce) current = target;
        else current += (target - current) * (1 - Math.exp(-11 * dt));
        if (Math.abs(target - current) < 0.0006) current = target;
        cx += (px - cx) * 0.08;
        cy += (py - cy) * 0.08;
        const view = cluster.getBoundingClientRect();
        const sample = homeCards[0];
        const baseW = sample.offsetWidth || 236;
        const baseH = sample.offsetHeight || baseW * 1.28;
        const narrow = window.matchMedia('(max-width: 900px)').matches;
        const heroScale = Math.min(1.02, (view.width * (narrow ? 0.42 : 0.28)) / baseW, (view.height * 0.62) / baseH);
        const smallScale = Math.min(0.42, heroScale * 0.44);
        const tilt = 7 * Math.PI / 180;
        const heroHalfW = baseW * heroScale / 2 + Math.sin(tilt) * baseH * heroScale / 2;
        const margin = narrow ? 20 : 36;
        const mastBox = document.querySelector('.mast')?.getBoundingClientRect();
        const nameX = mastBox ? mastBox.left - view.left : view.width * 0.68;
        const nameY = mastBox ? mastBox.top - view.top : view.height * 0.22;
        const nameW = mastBox ? mastBox.width : view.width * 0.28;
        const nameH = mastBox ? mastBox.height : view.height * 0.34;
        const heroX = margin + heroHalfW;
        const heroY = narrow ? view.height * 0.5 : nameY + nameH * 0.42;
        const smallVisual = baseW * smallScale + 22;
        const trail = 5;
        homeCards.forEach((card, i) => {
          const d = i - current;
          const spin = Number(card.dataset.spin || 0);
          const near = Math.max(0, 1 - Math.abs(d));
          const grow = Math.pow(near, 2.05);
          const scale = smallScale + grow * (heroScale - smallScale);
          let x;
          let y;
          let opacity = 1;
          if (narrow) {
            const gap = smallVisual * 0.96;
            const first = heroHalfW + gap * 0.42;
            const dist = d < 0 ? d * (heroHalfW + 24) : (d <= 1 ? d * first : first + (d - 1) * gap);
            x = heroX + dist;
            y = heroY;
            if (d < 0) opacity = Math.max(0, 1 + d / 0.7);
            else {
              const overflow = x + baseW * smallScale / 2 - (view.width - 12);
              if (overflow > 0) opacity = Math.max(0, 1 - overflow / 8);
            }
          } else {
            const halfW = baseW * smallScale / 2;
            const halfH = baseH * smallScale / 2;
            const endX = Math.min(view.width - halfW - 24, nameX + nameW * 0.64);
            const yTop = Math.max(74 + halfH, nameY - 46 - halfH);
            const first = heroHalfW + halfW + 26;
            const rest = Math.max(40, endX - (heroX + first));
            if (d < 0) {
              x = heroX + d * first;
              y = heroY + d * ((yTop - heroY) / trail) * 1.4;
              opacity = Math.max(0, 1 + d / 0.72);
            } else {
              const along = Math.min(d / trail, 1);
              const lift = Math.sin(Math.min(1, along * 1.12) * Math.PI / 2);
              x = d <= 1 ? heroX + d * first : heroX + first + ((d - 1) / (trail - 1)) * rest;
              y = heroY + (yTop - heroY) * lift;
              const into = (x + halfW - (nameX - 24)) / 90;
              if (into > 0) {
                const safe = nameY - 34 - halfH;
                const push = into * into * (3 - 2 * Math.min(1, into));
                if (y > safe) y += (safe - y) * Math.min(1, push);
              }
              y = Math.max(68 + halfH, y);
              if (d > trail) {
                x += (d - trail) * 22;
                opacity = Math.max(0, 1 - (d - trail) / 0.42);
              }
            }
          }
          x += cx * 12 * grow;
          y += cy * 8 * grow;
          const rot = spin * (0.22 + grow * 0.42);
          card.classList.toggle('is-focus', grow > 0.78);
          card.style.zIndex = String(Math.round(d < 0 ? 8 + d * 6 : 40 - d * 4));
          card.style.opacity = Math.max(0, Math.min(1, opacity)).toFixed(3);
          card.style.pointerEvents = grow > 0.55 && opacity > 0.55 ? 'auto' : 'none';
          card.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${rot.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
        });
      };
      window.addEventListener('keydown', event => {
        if (detail.classList.contains('is-open')) return;
        if (event.metaKey || event.altKey || event.ctrlKey) return;
        if (event.key !== 'ArrowDown' && event.key !== 'ArrowRight' && event.key !== 'ArrowUp' && event.key !== 'ArrowLeft') return;
        event.preventDefault();
        const dir = event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1 : -1;
        const distance = Math.max(1, run.offsetHeight - window.innerHeight);
        const step = distance / span;
        const next = Math.min(span, Math.max(0, Math.round(window.scrollY / step + dir)));
        window.scrollTo({ top: next * step, behavior: 'auto' });
      });
      const frame = () => {
        place();
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    }
  });
})();
