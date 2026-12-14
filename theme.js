(() => {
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
      print.classList.remove('is-photo', 'is-long', 'is-pair', 'is-gallery');
      const listed = String(data.images || '').split(',').map(item => item.trim()).filter(Boolean);
      const photos = listed.length ? listed : [data.image, data.image2].filter(Boolean);
      if (photos.length) {
        print.hidden = false;
        print.classList.add('is-photo');
        if (photos.length === 2) print.classList.add('is-pair');
        if (photos.length > 2) print.classList.add('is-gallery');
        print.replaceChildren(...photos.map((src, index) => {
          const photo = document.createElement('img');
          photo.src = src;
          photo.alt = index ? '' : (data.imageAlt || '');
          return photo;
        }));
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
      card.addEventListener('click', () => {
        if (card.dataset.ready === '0') {
          const run = document.querySelector('.home-run');
          const home = [...document.querySelectorAll('#work .card')].filter(item => !item.hidden);
          const index = home.indexOf(card);
          const span = Math.max(home.length - 1, 1);
          const distance = Math.max(1, run.offsetHeight - window.innerHeight);
          window.scrollTo({ top: index * (distance / span), behavior: 'auto' });
          return;
        }
        open({
          title: card.dataset.name,
          kicker: card.dataset.period,
          role: card.dataset.role,
          body: card.dataset.body,
          html: card.dataset.html || '',
          paper: card.dataset.paper,
          ink: card.dataset.ink,
          name: card.dataset.name,
          image: card.dataset.image || '',
          image2: card.dataset['image-2'] || '',
          images: card.dataset.images || '',
          imageAlt: card.dataset.name || ''
        }, card);
      });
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
      open({ title: 'About', kicker: 'Kayla Gelman', html: aboutSource.innerHTML, image: '/kayla.jpg?v=2', imageAlt: 'Kayla Gelman' }, aboutLink);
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
      const shownCards = () => homeCards.filter(card => !card.hidden);
      let span = Math.max(shownCards().length - 1, 1);
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const fine = window.matchMedia('(pointer: fine)').matches;
      let target = 0;
      let current = 0;
      let lastTime = performance.now();
      let px = 0;
      let py = 0;
      let cx = 0;
      let cy = 0;
      let raf = 0;
      const hintKey = 'kg-scroll-hint';
      let hintDismissed = false;
      try { hintDismissed = sessionStorage.getItem(hintKey) === '1'; } catch (err) { hintDismissed = false; }
      const hint = document.createElement('div');
      hint.className = 'scroll-hint';
      hint.setAttribute('aria-hidden', 'true');
      hint.innerHTML = '<span class="scroll-hint-label">Scroll</span><svg class="scroll-hint-chevron" viewBox="0 0 14 9" width="14" height="9" focusable="false" aria-hidden="true"><path d="M1 1.25 7 7.25 13 1.25" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      if (hintDismissed) hint.classList.add('is-gone');
      cluster.parentElement.appendChild(hint);
      const dismissHint = () => {
        if (hintDismissed) return;
        hintDismissed = true;
        hint.classList.add('is-gone');
        try { sessionStorage.setItem(hintKey, '1'); } catch (err) {}
      };
      const kick = () => {
        if (!raf && !document.hidden) raf = requestAnimationFrame(frame);
      };
      const filters = document.querySelector('.filters');
      const emptyNote = document.querySelector('.filter-empty');
      const bar = document.querySelector('.topbar');
      const syncChrome = () => {
        if (!bar || !filters || !window.matchMedia('(max-width: 900px)').matches) return;
        const bottom = Math.ceil(bar.getBoundingClientRect().bottom + filters.getBoundingClientRect().height + 12);
        document.documentElement.style.setProperty('--chrome-bottom', `${bottom}px`);
        const mastEl = document.querySelector('.mast');
        if (mastEl) delete mastEl.dataset.fit;
      };
      syncChrome();
      const setFilter = id => {
        filters.querySelectorAll('[data-filter]').forEach(button => {
          const on = button.dataset.filter === id;
          button.classList.toggle('is-on', on);
          button.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        homeCards.forEach(card => { card.hidden = id !== 'all' && card.dataset.category !== id; });
        const steps = Math.max(shownCards().length - 1, 0);
        span = Math.max(steps, 1);
        run.style.setProperty('--steps', String(steps));
        if (emptyNote) emptyNote.hidden = shownCards().length > 0;
        current = 0;
        target = 0;
        window.scrollTo({ top: 0, behavior: 'auto' });
        kick();
      };
      filters?.addEventListener('click', event => {
        const button = event.target.closest('[data-filter]');
        if (!button || detail.classList.contains('is-open')) return;
        setFilter(button.dataset.filter);
      });
      if (!reduce && fine) {
        window.addEventListener('pointermove', event => {
          px = event.clientX / window.innerWidth - 0.5;
          py = event.clientY / window.innerHeight - 0.5;
          kick();
        });
      }
      const place = () => {
        if (!document.body.classList.contains('is-detail')) {
          const distance = Math.max(1, run.offsetHeight - window.innerHeight);
          target = Math.min(span, Math.max(0, (window.scrollY / distance) * span));
        }
        if (!hintDismissed && target > 0.5) dismissHint();
        const now = performance.now();
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;
        if (reduce) current = target;
        else current += (target - current) * (1 - Math.exp(-9 * dt));
        if (Math.abs(target - current) < 0.0006) current = target;
        cx += (px - cx) * 0.08;
        cy += (py - cy) * 0.08;
        const narrow = window.matchMedia('(max-width: 700px)').matches;
        const stage = cluster.parentElement;
        const barH = document.querySelector('.topbar')?.offsetHeight || 0;
        const pad = `${barH}px`;
        if (stage.style.paddingTop !== pad) stage.style.paddingTop = pad;
        const view = cluster.getBoundingClientRect();
        const h1 = document.querySelector('.mast h1');
        const mastEl = document.querySelector('.mast');
        if (h1 && mastEl) {
          const key = `${Math.round(view.width)}x${Math.round(view.height)}:full`;
          if (mastEl.dataset.fit !== key) {
            const side = narrow ? 16 : Math.max(36, view.width * 0.04);
            const maxW = view.width - side * 2;
            const maxH = view.height * (narrow ? 0.32 : 0.4);
            let size = view.width * (narrow ? 0.24 : 0.3);
            h1.style.fontSize = `${size}px`;
            for (let n = 0; n < 18; n++) {
              const box = h1.getBoundingClientRect();
              if (box.width <= maxW && box.height <= maxH && box.right <= view.right - side + 4) break;
              size *= 0.94;
              h1.style.fontSize = `${size}px`;
            }
            mastEl.dataset.fit = key;
          }
        }
        const mast = mastEl?.getBoundingClientRect();
        const active = shownCards();
        span = Math.max(active.length - 1, 1);
        if (!active.length) return;
        const sample = active[0];
        const baseW = sample.offsetWidth || 148;
        const baseH = sample.offsetHeight || baseW * 1.28;
        const nameL = mast ? mast.left - view.left : view.width * 0.5;
        const nameT = mast ? mast.top - view.top : view.height * 0.28;
        const nameW = mast ? mast.width : view.width * 0.3;
        const nameH = mast ? mast.height : view.height * 0.24;
        const nameBottom = nameT + nameH;
        const visible = narrow ? 4 : 6;
        const side = narrow ? 16 : Math.max(28, view.width * 0.03);
        const rowLeft = side;
        const rowRight = view.width - side;
        const rowW = Math.max(180, rowRight - rowLeft);
        const pitch = rowW / visible;
        const fitScale = Math.min(narrow ? 0.95 : 1.2, (pitch / baseW) * 1.05);
        const rowY = nameBottom + baseH * fitScale * 0.55 + (narrow ? 14 : 22);
        active.forEach((card, i) => {
          const d = i - current;
          const focus = Math.max(0, 1 - Math.abs(d));
          const scale = fitScale * (0.94 + focus * 0.1);
          let x = rowLeft + pitch * (0.55 + d);
          let y = rowY - focus * (narrow ? 6 : 10);
          x += cx * 5 * focus;
          y += cy * 3 * focus;
          const halfW = baseW * scale / 2;
          const halfH = baseH * scale / 2;
          const gap = narrow ? 8 : 12;
          if (y - halfH < nameBottom + gap && x + halfW > nameL - gap && x - halfW < nameL + nameW + gap) {
            y = nameBottom + gap + halfH;
          }
          let opacity = 1;
          if (d < 0) opacity = Math.max(0, 1 + d / 0.55);
          if (d > visible - 0.35) opacity = Math.min(opacity, Math.max(0, 1 - (d - (visible - 0.35)) / 0.45));
          const bleed = Math.max(0, 8 - (x - halfW), (x + halfW) - (view.width - 8), (barH + 4) - (y - halfH), (y + halfH) - (view.height - 8));
          if (bleed > 8 && focus < 0.8) opacity = 0;
          const shown = opacity < 0.2 ? 0 : Math.max(0, Math.min(1, opacity));
          const focused = Math.abs(d) < 0.45 && shown > 0.7;
          const rot = d * (narrow ? 0.03 : 0.045);
          card.dataset.ready = focused ? '1' : '0';
          card.classList.toggle('is-focus', Math.abs(d) < 0.28);
          card.style.zIndex = String(6 + Math.round(focus * 10));
          card.style.opacity = shown.toFixed(3);
          card.style.pointerEvents = shown > 0.55 ? 'auto' : 'none';
          card.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${rot.toFixed(3)}rad) scale(${scale.toFixed(3)})`;
        });
        if (hint && !hintDismissed) {
          if (narrow) {
            const bottoms = active.filter(card => parseFloat(card.style.opacity) > 0.2).map(card => card.getBoundingClientRect().bottom);
            const lowest = bottoms.length ? Math.max(...bottoms) : nameBottom;
            const hintH = hint.offsetHeight || 36;
            const floor = window.innerHeight - hintH - 24;
            hint.style.top = `${Math.max(0, Math.min(lowest + 16, floor))}px`;
            hint.style.bottom = 'auto';
          } else {
            hint.style.top = '';
            hint.style.bottom = '';
          }
        }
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
        if (next !== Math.round(window.scrollY / step)) dismissHint();
        window.scrollTo({ top: next * step, behavior: 'auto' });
      });
      const frame = () => {
        place();
        const settled = Math.abs(target - current) < 0.0006 && Math.abs(px - cx) < 0.004 && Math.abs(py - cy) < 0.004;
        raf = settled || document.hidden ? 0 : requestAnimationFrame(frame);
      };
      window.addEventListener('scroll', kick, { passive: true });
      window.addEventListener('resize', () => { syncChrome(); kick(); });
      document.addEventListener('visibilitychange', kick);
      kick();
    } else {
      const filters = document.querySelector('.filters');
      const emptyNote = document.querySelector('.filter-empty');
      filters?.addEventListener('click', event => {
        const button = event.target.closest('[data-filter]');
        if (!button) return;
        const id = button.dataset.filter;
        filters.querySelectorAll('[data-filter]').forEach(item => {
          const on = item.dataset.filter === id;
          item.classList.toggle('is-on', on);
          item.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        cards.forEach(card => { card.hidden = id !== 'all' && card.dataset.category !== id; });
        if (emptyNote) emptyNote.hidden = cards.some(card => !card.hidden);
      });
    }
  });
})();
