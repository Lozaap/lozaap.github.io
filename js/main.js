/*
 * main.js
 *   1. Fills in your contact details from data/profile.js
 *   2. Builds the Projects section from data/projects.js
 *   3. Small interactions: header background on scroll, current section in
 *      the menu, the "Copy" button for the email, and the year in the footer.
 *
 * You don't need to edit this file: use data/profile.js and data/projects.js.
 */
(function () {
  'use strict';

  applyProfile(window.PROFILE || {});
  renderProjects(document.querySelector('[data-projects]'), window.PROJECTS);
  watchHeader();
  highlightCurrentSection();
  setupCopyButtons();
  setYear();
  showLocalTime();
  setupDungeon();


  /* 1. Contact details ------------------------------------------------------ */

  // Shows the email, LinkedIn and university only when data/profile.js has them.
  function applyProfile(profile) {
    const email = text(profile.email);
    const linkedin = url(profile.linkedin);
    const university = text(profile.university);

    document.querySelectorAll('[data-profile="email"]').forEach(function (link) {
      if (!email) return;
      link.href = 'mailto:' + email;
      link.hidden = false;
    });

    const emailBlock = document.querySelector('[data-profile="email-block"]');
    if (emailBlock && email) {
      const address = emailBlock.querySelector('[data-profile="email-link"]');
      address.href = 'mailto:' + email;
      address.textContent = email;
      emailBlock.querySelector('[data-copy]').setAttribute('data-copy', email);
      emailBlock.hidden = false;
    }

    document.querySelectorAll('[data-profile="linkedin"]').forEach(function (link) {
      if (!linkedin) return;
      link.href = linkedin;
      link.hidden = false;
    });

    document.querySelectorAll('[data-profile="university"]').forEach(function (span) {
      if (!university) return;
      span.querySelector('[data-profile="university-name"]').textContent = university;
      span.hidden = false;
    });

    function text(value) {
      return typeof value === 'string' ? value.trim() : '';
    }

    function url(value) {
      const v = text(value);
      if (!v || /^\s*javascript:/i.test(v)) return '';
      return /^https?:\/\//i.test(v) ? v : 'https://' + v;
    }
  }


  /* 2. Projects ------------------------------------------------------------ */

  function renderProjects(container, projects) {
    if (!container || !Array.isArray(projects)) return;

    const list = projects.filter(function (p) { return p && p.title; });
    const featured = list.filter(function (p) { return p.featured !== false; });
    const others = list.filter(function (p) { return p.featured === false; });

    let html = featured.map(featuredCard).join('');

    if (others.length) {
      html +=
        '<div class="more-projects">' +
          '<h3 class="more-projects__title">More projects</h3>' +
          '<ul class="project-list">' + others.map(compactRow).join('') + '</ul>' +
        '</div>';
    }

    container.innerHTML = html;
  }

  function featuredCard(p) {
    const links = cleanLinks(p.links);
    const firstUrl = links.length ? links[0].url : '';

    // The cover sits under the screenshot. If the image file is missing,
    // onerror removes it and the cover with the project's name shows instead.
    const media =
      '<div class="project__cover" aria-hidden="true"><span>' + esc(p.title) + '</span></div>' +
      (p.image
        ? '<img src="' + esc(p.image) + '" alt="' + esc(p.imageAlt || '') + '" width="1600" height="900"' +
          ' loading="lazy" decoding="async" onerror="this.remove()">'
        : '');

    // The image repeats the first link for mouse users; it's hidden from
    // keyboards and screen readers because the buttons below do the same job.
    const mediaBlock = firstUrl
      ? '<a class="project__media" href="' + esc(firstUrl) + '"' + targetAttrs(firstUrl) +
        ' tabindex="-1" aria-hidden="true">' + media + '</a>'
      : '<div class="project__media">' + media + '</div>';

    const tech = Array.isArray(p.tech) ? p.tech.join('  ·  ') : p.tech;
    return (
      '<article class="project">' + mediaBlock +
        '<h3>' + esc(p.title) + '</h3>' +
        (tech ? '<p class="project__tech">' + esc(tech) + '</p>' : '') +
        (p.summary ? '<p class="project__summary">' + esc(p.summary) + '</p>' : '') +
        '<div class="project__links">' + links.map(linkButton).join('') + '</div>' +
      '</article>'
    );
  }

  function compactRow(p) {
    const links = cleanLinks(p.links);
    const name = links.length
      ? '<a href="' + esc(links[0].url) + '"' + targetAttrs(links[0].url) + '>' + esc(p.title) + '</a>'
      : esc(p.title);

    return (
      '<li class="project-list__item">' +
        '<div>' +
          '<h4 class="project-list__name">' + name + '</h4>' +
          (p.summary ? '<p class="project-list__summary">' + esc(p.summary) + '</p>' : '') +
        '</div>' +
        '<p class="project-list__tech">' + esc(Array.isArray(p.tech) ? p.tech.join(', ') : (p.tech || '')) + '</p>' +
        '<p class="project-list__year">' + esc(p.year || '') + '</p>' +
      '</li>'
    );
  }

  function linkButton(link) {
    if (link.url === '#crypt-run') {
      return '<button class="text-link mini" data-mini type="button" aria-haspopup="dialog">' +
        '<svg class="icon" aria-hidden="true"><use href="#icon-play"></use></svg>' + esc(link.label) + '</button>';
    }
    const code = /github\.com/i.test(link.url);
    return '<a class="text-link" href="' + esc(link.url) + '"' + targetAttrs(link.url) + '>' +
      (code ? '<svg aria-hidden="true" class="icon"><use href="#icon-github"></use></svg>' : '') +
      esc(link.label || 'Open') +
      (code ? '' : '<svg class="icon diagonal" aria-hidden="true"><use href="#icon-arrow"></use></svg>') +
      '</a>';
  }

  function cleanLinks(links) {
    if (!Array.isArray(links)) return [];
    return links.filter(function (l) {
      return l && typeof l.url === 'string' && l.url.trim() && !/^\s*javascript:/i.test(l.url);
    });
  }

  function targetAttrs(url) {
    return /^https?:\/\//i.test(url) ? ' target="_blank" rel="noopener noreferrer"' : '';
  }

  function esc(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }


  /* 3. Interactions -------------------------------------------------------- */

  // Give the header a background once the page scrolls under it.
  function watchHeader() {
    const header = document.querySelector('[data-header]');
    if (!header) return;
    const update = function () { header.classList.toggle('is-scrolled', window.scrollY > 8); };
    update();
    window.addEventListener('scroll', update, { passive: true });
  }

  function highlightCurrentSection() {
    const links = Array.from(document.querySelectorAll('.nav a[href^="#"]'));
    const sections = links.map(a => document.querySelector(a.hash));
    const highlight = () => {
      const bottom = scrollY + innerHeight >= document.documentElement.scrollHeight - 3;
      let current = -1;
      sections.forEach((section, index) => {
        if (section && (section.getBoundingClientRect().top <= innerHeight * .35 || bottom)) current = index;
      });
      links.forEach((a,i) => {
        if (current === i) a.setAttribute('aria-current', 'location');
        else a.removeAttribute('aria-current');
      });
    };
    addEventListener('scroll', highlight, {passive:true});
    addEventListener('resize', highlight);
    highlight();
  }

  function showLocalTime() {
    const el = document.querySelector('[data-time]');
    if (!el) return;
    const clock = new Intl.DateTimeFormat('en-GB', {
      timeZone:'Europe/Vilnius', hour:'2-digit', minute:'2-digit'
    });
    function tick() {
      const now = new Date();
      el.dateTime = now.toISOString();
      el.textContent = clock.format(now);
    }
    tick();
    setInterval(tick, 15000);
  }

  // Keep the game out of the reading and tab order until requested.
  function setupDungeon() {
    const dialog = document.querySelector('#crypt-run');
    const trigger = document.querySelector('[data-mini]');
    if (!dialog || !trigger || !dialog.showModal) {
      if (trigger) trigger.hidden = true;
      return;
    }
    const play = () => {
      if (dialog.open) return;
      dialog.showModal();
      dialog.querySelector('[data-dungeon-screen]').focus({ preventScroll:true });
      dialog.scrollTop = 0;
    };
    trigger.addEventListener('click',play);
    dialog.addEventListener('click', event => {
      if (event.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right ||
          event.clientY < r.top || event.clientY > r.bottom) dialog.close();
    });
    dialog.addEventListener('close', () => trigger.focus({ preventScroll:true }));
    function deepLink() {
      if (location.hash !== '#crypt-run') return;
      history.replaceState(null, '', '#projects');
      document.querySelector('#projects').scrollIntoView({behavior:'instant'});
      play();
    }
    window.addEventListener('hashchange',deepLink);
    deepLink();
  }

  // "Copy" button next to the email address.
  function setupCopyButtons() {
    const status = document.querySelector('[data-copy-status]');
    const isMac = /Mac|iPhone|iPad/.test(navigator.userAgent);

    document.querySelectorAll('[data-copy]').forEach(function (button) {
      const label = button.querySelector('[data-copy-label]');
      const icon = button.querySelector('use');
      let timer;

      button.addEventListener('click', function () {
        copyText(button.getAttribute('data-copy')).then(function (copied) {
          if (copied) {
            label.textContent = 'Copied';
            icon.setAttribute('href', '#icon-check');
            status.textContent = 'Email address copied to the clipboard.';
          } else {
            // The browser blocked the clipboard: select the address instead.
            selectText(document.querySelector('[data-copy-source]'));
            label.textContent = isMac ? 'Press ⌘C' : 'Press Ctrl+C';
            status.textContent = 'The address is selected. Press ' + (isMac ? 'Command C' : 'Control C') + ' to copy it.';
          }
          clearTimeout(timer);
          timer = setTimeout(function () {
            label.textContent = 'Copy';
            icon.setAttribute('href', '#icon-copy');
          }, 2500);
        });
      });
    });
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(
        function () { return true; },
        function () { return false; }
      );
    }
    return Promise.resolve(false);
  }

  function selectText(element) {
    if (!element) return;
    const range = document.createRange();
    range.selectNodeContents(element);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
  }

  function setYear() {
    document.querySelectorAll('[data-year]').forEach(function (el) {
      el.textContent = new Date().getFullYear();
    });
  }
})();
