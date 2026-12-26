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

    // Without an email, GitHub becomes the main button of the hero.
    const githubButton = document.querySelector('[data-github-button]');
    if (githubButton && !email) githubButton.classList.add('button--primary');

    const contactText = document.querySelector('[data-contact-text]');
    if (contactText) {
      if (email && linkedin) {
        contactText.textContent = 'Email is the fastest way to reach me. You can also find me on LinkedIn, and my public code is on GitHub.';
      } else if (email) {
        contactText.textContent = 'Email is the fastest way to reach me, and my public code is on GitHub.';
      } else if (linkedin) {
        contactText.textContent = 'LinkedIn is the best way to reach me, and my public code is on GitHub.';
      }
    }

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

    const when = [
      p.year ? '<span>' + esc(p.year) + '</span>' : '',
      p.status ? '<span class="project__status">' + esc(p.status) + '</span>' : ''
    ].join('');

    const details = [
      ['Problem', p.problem],
      ['Solution', p.solution],
      ['Built with', Array.isArray(p.tech) ? p.tech.join(', ') : p.tech]
    ].filter(function (row) { return row[1]; });

    return (
      '<article class="project">' +
        mediaBlock +
        '<div class="project__body">' +
          '<div class="project__header">' +
            '<h3 class="project__title">' + esc(p.title) + '</h3>' +
            (when ? '<p class="project__when">' + when + '</p>' : '') +
          '</div>' +
          (p.summary ? '<p class="project__summary">' + esc(p.summary) + '</p>' : '') +
          (details.length
            ? '<dl class="project__details">' +
                details.map(function (row) {
                  return '<div><dt>' + row[0] + '</dt><dd>' + esc(row[1]) + '</dd></div>';
                }).join('') +
              '</dl>'
            : '') +
          (links.length ? '<p class="project__links">' + links.map(linkButton).join('') + '</p>' : '') +
        '</div>' +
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
    const icon = /github\.com/i.test(link.url) ? 'icon-github' : 'icon-external';
    return (
      '<a class="button button--small" href="' + esc(link.url) + '"' + targetAttrs(link.url) + '>' +
        '<svg class="icon" aria-hidden="true"><use href="#' + icon + '"></use></svg>' +
        esc(link.label || 'Open') +
      '</a>'
    );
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

  // Mark the menu link of the section in the middle of the screen.
  function highlightCurrentSection() {
    const links = Array.prototype.slice.call(document.querySelectorAll('.nav a[href^="#"]'));
    if (!links.length || !('IntersectionObserver' in window)) return;

    const linkFor = {};
    links.forEach(function (a) { linkFor[a.hash.slice(1)] = a; });

    const observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        links.forEach(function (a) { a.removeAttribute('aria-current'); });
        const link = linkFor[entry.target.id];
        if (link) link.setAttribute('aria-current', 'true');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });

    document.querySelectorAll('main > section[id]').forEach(function (section) {
      observer.observe(section);
    });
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
