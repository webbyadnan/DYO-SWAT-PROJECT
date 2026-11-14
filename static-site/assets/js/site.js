const header = document.querySelector('[data-site-header]');
const menuButton = document.querySelector('[data-menu-button]');
const primaryNav = document.querySelector('[data-primary-nav]');

if (header && menuButton && primaryNav) {
  header.dataset.menuBound = 'true';
  const menuLabel = menuButton.querySelector('.menu-button__label');
  const closeMenu = () => {
    header.dataset.menuOpen = 'false';
    menuButton.setAttribute('aria-expanded', 'false');
    if (menuLabel) menuLabel.textContent = 'Menu';
    document.body.classList.remove('menu-open');
    primaryNav.querySelectorAll('.nav-dropdown[open]').forEach((dropdown) => dropdown.removeAttribute('open'));
  };

  const toggleMenu = () => {
    const willOpen = menuButton.getAttribute('aria-expanded') !== 'true';
    header.dataset.menuOpen = String(willOpen);
    menuButton.setAttribute('aria-expanded', String(willOpen));
    if (menuLabel) menuLabel.textContent = willOpen ? 'Close' : 'Menu';
    document.body.classList.toggle('menu-open', willOpen);
  };

  primaryNav.addEventListener('click', (event) => {
    if (event.target.closest('a')) closeMenu();
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth > 760) closeMenu();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') closeMenu();
  });
}

// Delegated binding keeps the responsive control reliable even when shared
// headers are parsed before a deferred script finishes loading.
document.addEventListener('click', (event) => {
  const liveButton = event.target.closest('[data-menu-button]');
  if (!liveButton) return;
  const liveHeader = liveButton.closest('[data-site-header]');
  const liveNav = liveHeader?.querySelector('[data-primary-nav]');
  if (!liveHeader || !liveNav) return;
  const willOpen = liveButton.getAttribute('aria-expanded') !== 'true';
  liveHeader.dataset.menuOpen = String(willOpen);
  liveButton.setAttribute('aria-expanded', String(willOpen));
  const liveLabel = liveButton.querySelector('.menu-button__label');
  if (liveLabel) liveLabel.textContent = willOpen ? 'Close' : 'Menu';
  document.body.classList.toggle('menu-open', willOpen);
});

document.querySelectorAll('[data-current-year]').forEach((element) => {
  element.textContent = String(new Date().getFullYear());
});

const addLucideIcon = (element, iconName, position = 'afterbegin') => {
  // Icons are pre-rendered in the markup, so the runtime helper only runs
  // when the Lucide library is available. Without it, no empty placeholders
  // are inserted and nothing flashes in on load.
  if (!element || element.dataset.iconEnhanced === 'true' || !window.lucide) return;
  element.insertAdjacentHTML(position, `<i data-lucide="${iconName}" class="ui-icon" aria-hidden="true"></i>`);
  element.dataset.iconEnhanced = 'true';
};

const enhanceLucideIcons = (root = document) => {
  const navIcons = new Map([
    ['index.html', 'house'],
    ['emerging-youth.html', 'sprout'],
    ['talented-youth.html', 'award'],
    ['officials.html', 'landmark'],
    ['projects.html', 'folder'],
    ['events.html', 'calendar-days'],
    ['about.html', 'info'],
  ]);

  root.querySelectorAll('.primary-nav a').forEach((link) => {
    const route = link.getAttribute('href')?.split('/').pop();
    addLucideIcon(link, navIcons.get(route) || 'arrow-right');
  });
  root.querySelectorAll('.header-action').forEach((link) => addLucideIcon(link, 'user-plus'));
  root.querySelectorAll('.button').forEach((button) => addLucideIcon(button, 'arrow-right', 'beforeend'));
  root.querySelectorAll('.expansion-card').forEach((card) => {
    const route = card.querySelector('a')?.getAttribute('href');
    const icons = { 'officials.html': 'landmark', 'youth-profiles.html': 'badge-check', 'projects.html': 'folder', 'contributions.html': 'heart', 'archive.html': 'archive' };
    addLucideIcon(card, icons[route] || 'sparkles');
  });
  root.querySelectorAll('.youth-profile').forEach((card) => addLucideIcon(card, 'badge-check'));
  root.querySelectorAll('.mentor-grid article').forEach((card) => addLucideIcon(card, 'messages-square'));
  root.querySelectorAll('.project-card').forEach((card) => addLucideIcon(card, 'folder'));
  root.querySelectorAll('.contribution-grid article').forEach((card) => addLucideIcon(card, 'heart'));
  root.querySelectorAll('.officer-feature').forEach((card) => addLucideIcon(card, 'landmark'));
  root.querySelectorAll('.archive-list article').forEach((card) => addLucideIcon(card, 'archive'));
  root.querySelectorAll('.quick-link').forEach((link, index) => addLucideIcon(link, ['sprout', 'award', 'landmark', 'folder'][index] || 'arrow-right'));

  window.lucide?.createIcons({
    attrs: { 'stroke-width': 1.8, 'aria-hidden': 'true' },
    root,
  });
};

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
document.documentElement.classList.add('motion-ready');

document.querySelectorAll('img').forEach((image) => {
  const isHeroImage = Boolean(image.closest('.hero, .inner-hero'));
  const isHeaderLogo = Boolean(image.closest('.site-header'));
  const isPriorityImage = isHeaderLogo || isHeroImage;
  image.loading = isPriorityImage ? 'eager' : 'lazy';
  image.decoding = 'async';
  image.dataset.lazyManaged = 'true';
  if (isPriorityImage) image.fetchPriority = 'high';

  const markLoaded = () => image.classList.add('is-loaded');
  if (image.complete) markLoaded();
  else image.addEventListener('load', markLoaded, { once: true });
});

const revealGroups = [
  ['.hero__copy, .inner-hero > div:first-child', 'left'],
  ['.featured-opportunity, .inner-hero__aside', 'right'],
  ['.content-shell__header, .section-heading, .services-section__intro, .register-section > div', 'up'],
  ['.path-card, .registration-card, .opportunity-card, .program-card, .service-directory article, .media-card, .story-card, .facebook-post, .quick-link, .contact-card, .youth-profile, .mentor-grid article, .project-card, .contribution-grid article, .expansion-card, .home-event-card, .home-story-card, .home-gallery-grid a', 'scale'],
  ['.deadline-row, .update-list article, .service-list article, .form-section, .detail-content > section, .detail-sidebar, .officer-feature, .officer-timeline article, .process-list li, .archive-list article, .cta-panel', 'up'],
];

const revealElements = [];
revealGroups.forEach(([selector, direction]) => {
  document.querySelectorAll(selector).forEach((element, index) => {
    if (element.dataset.reveal) return;
    element.dataset.reveal = direction;
    element.style.setProperty('--reveal-delay', `${(index % 4) * 85}ms`);
    revealElements.push(element);
  });
});

const revealAll = () => revealElements.forEach((element) => element.classList.add('is-visible'));

if (!reducedMotion && 'IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    });
  }, { threshold: 0, rootMargin: '0px 0px 12% 0px' });

  revealElements.forEach((element) => {
    if (element.getBoundingClientRect().top < window.innerHeight * 1.12) {
      element.classList.add('is-visible');
    } else {
      revealObserver.observe(element);
    }
  });
  window.addEventListener('beforeprint', revealAll);
} else {
  revealAll();
}

const scrollProgress = document.createElement('div');
scrollProgress.className = 'scroll-progress';
scrollProgress.setAttribute('aria-hidden', 'true');
document.body.append(scrollProgress);

let scrollTicking = false;
const updateScrollEffects = () => {
  const scrollableDistance = document.documentElement.scrollHeight - window.innerHeight;
  const progress = scrollableDistance > 0 ? window.scrollY / scrollableDistance : 0;
  scrollProgress.style.transform = `scaleX(${Math.min(1, Math.max(0, progress))})`;
  header?.classList.toggle('is-scrolled', window.scrollY > 16);
  scrollTicking = false;
};

window.addEventListener('scroll', () => {
  if (scrollTicking) return;
  scrollTicking = true;
  window.requestAnimationFrame(updateScrollEffects);
}, { passive: true });
updateScrollEffects();

const wireStaticForm = (form) => {
  if (!form || form.dataset.formWired === 'true') return;
  form.dataset.formWired = 'true';
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    const message = form.querySelector('[data-form-success]');
    const reference = form.querySelector('[data-reference-number]');
    if (reference) {
      const suffix = Math.floor(1000 + Math.random() * 9000);
      reference.textContent = `DYO-SWT-2026-${suffix}`;
    }
    if (message) message.dataset.visible = 'true';
    message?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });
  });
};

const wireStatusForm = (form, scope = document) => {
  if (!form || form.dataset.formWired === 'true') return;
  form.dataset.formWired = 'true';
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const result = scope.querySelector('[data-status-result]');
    if (result) {
      result.dataset.visible = 'true';
      result.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });
    }
  });
};

const modalRouteLabels = new Map([
  ['apply.html', 'Opportunity application'],
  ['youth-register.html', 'Youth talent registration'],
  ['application-status.html', 'Application status'],
  ['volunteer.html', 'Volunteer registration'],
  ['mentor-booking.html', 'Mentor appointment'],
]);

const actionModal = document.createElement('dialog');
actionModal.className = 'action-modal';
actionModal.setAttribute('aria-labelledby', 'action-modal-title');
actionModal.innerHTML = `
  <div class="action-modal__header">
    <div>
      <p class="action-modal__eyebrow" data-modal-eyebrow>Online service</p>
      <h2 class="action-modal__title" id="action-modal-title" data-modal-title>Loading form</h2>
      <p class="action-modal__lead" data-modal-lead></p>
    </div>
    <button class="action-modal__close" type="button" aria-label="Close form" data-modal-close>×</button>
  </div>
  <div class="action-modal__body" data-modal-body></div>
`;
document.body.append(actionModal);

const modalTitle = actionModal.querySelector('[data-modal-title]');
const modalEyebrow = actionModal.querySelector('[data-modal-eyebrow]');
const modalLead = actionModal.querySelector('[data-modal-lead]');
const modalBody = actionModal.querySelector('[data-modal-body]');
let modalTrigger = null;
let modalRequestId = 0;

const closeActionModal = () => {
  if (actionModal.open) actionModal.close();
};

const openActionModal = async (destination, trigger) => {
  const routeName = destination.pathname.split('/').pop();
  const routeLabel = modalRouteLabels.get(routeName) || 'Online service';
  const requestId = ++modalRequestId;
  modalTrigger = trigger;
  modalEyebrow.textContent = routeLabel;
  modalTitle.textContent = 'Loading form…';
  modalLead.textContent = 'Please wait while the secure form is prepared.';
  modalBody.innerHTML = '<div class="action-modal__loading">Preparing your form…</div>';

  if (!actionModal.open) actionModal.showModal();
  document.body.classList.add('modal-open');

  try {
    const response = await fetch(destination.href, { headers: { 'X-Requested-With': 'DYO-Modal' } });
    if (!response.ok) throw new Error(`Form request failed with ${response.status}`);
    const source = new DOMParser().parseFromString(await response.text(), 'text/html');
    const sourceForm = source.querySelector('.form-shell');
    if (!sourceForm) throw new Error('Form content was not found');
    if (requestId !== modalRequestId) return;

    const sourceTitle = source.querySelector('.inner-hero h1')?.textContent?.trim() || routeLabel;
    const sourceLead = source.querySelector('.inner-hero__lead')?.textContent?.trim() || '';
    const importedForm = document.importNode(sourceForm, true);
    const sourceStatusResult = source.querySelector('[data-status-result]');

    modalTitle.textContent = sourceTitle;
    modalLead.textContent = sourceLead;
    modalBody.replaceChildren(importedForm);
    const requestedMentor = destination.searchParams.get('mentor');
    const mentorSelect = importedForm.querySelector('[name="mentor"]');
    if (mentorSelect && requestedMentor) mentorSelect.value = requestedMentor;
    if (sourceStatusResult) modalBody.append(document.importNode(sourceStatusResult, true));

    wireStaticForm(importedForm.matches('[data-static-form]') ? importedForm : null);
    wireStatusForm(importedForm.matches('[data-status-form]') ? importedForm : null, modalBody);
    enhanceLucideIcons(modalBody);
    modalBody.scrollTop = 0;
  } catch (error) {
    if (requestId !== modalRequestId) return;
    modalTitle.textContent = 'Form unavailable';
    modalLead.textContent = '';
    modalBody.innerHTML = '<div class="action-modal__error"><strong>The form could not be loaded.</strong><p>Please close this box and try again. The standalone form page remains available as a fallback.</p></div>';
  }
};

actionModal.querySelector('[data-modal-close]')?.addEventListener('click', closeActionModal);
actionModal.addEventListener('click', (event) => {
  if (event.target !== actionModal) return;
  const bounds = actionModal.getBoundingClientRect();
  const inside = event.clientX >= bounds.left && event.clientX <= bounds.right && event.clientY >= bounds.top && event.clientY <= bounds.bottom;
  if (!inside) closeActionModal();
});
actionModal.addEventListener('close', () => {
  document.body.classList.remove('modal-open');
  modalTrigger?.focus({ preventScroll: true });
});

document.addEventListener('click', (event) => {
  const link = event.target.closest('a[href]');
  if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const destination = new URL(link.href, window.location.href);
  const routeName = destination.pathname.split('/').pop();
  if (destination.origin !== window.location.origin || !modalRouteLabels.has(routeName)) return;

  event.preventDefault();
  openActionModal(destination, link);
}, true);

const supportsNativePageTransitions = 'startViewTransition' in document;
if (!reducedMotion && !supportsNativePageTransitions) {
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (link.target === '_blank' || link.hasAttribute('download')) return;

    const destination = new URL(link.href, window.location.href);
    const isSameDocumentHash = destination.pathname === window.location.pathname && destination.search === window.location.search && destination.hash;
    if (destination.origin !== window.location.origin || isSameDocumentHash) return;

    event.preventDefault();
    document.body.classList.add('page-leaving');
    window.setTimeout(() => { window.location.href = destination.href; }, 220);
  });
}

const opportunitySearch = document.querySelector('[data-opportunity-search]');
const opportunityCategory = document.querySelector('[data-opportunity-category]');
const opportunityStatus = document.querySelector('[data-opportunity-status]');
const opportunityCards = [...document.querySelectorAll('[data-opportunity-card]')];
const opportunityCount = document.querySelector('[data-opportunity-count]');
const opportunityEmpty = document.querySelector('[data-opportunity-empty]');

const filterOpportunities = () => {
  if (!opportunityCards.length) return;

  const query = opportunitySearch?.value.trim().toLowerCase() ?? '';
  const category = opportunityCategory?.value ?? 'all';
  const status = opportunityStatus?.value ?? 'all';
  let visibleCount = 0;

  opportunityCards.forEach((card) => {
    const text = card.textContent.toLowerCase();
    const categoryMatches = category === 'all' || card.dataset.category === category;
    const statusMatches = status === 'all' || card.dataset.status === status;
    const searchMatches = !query || text.includes(query);
    const visible = categoryMatches && statusMatches && searchMatches;
    card.hidden = !visible;
    if (visible) visibleCount += 1;
  });

  if (opportunityCount) opportunityCount.textContent = `${visibleCount} opportunities shown`;
  if (opportunityEmpty) opportunityEmpty.dataset.visible = String(visibleCount === 0);
};

[opportunitySearch, opportunityCategory, opportunityStatus].forEach((control) => {
  control?.addEventListener('input', filterOpportunities);
  control?.addEventListener('change', filterOpportunities);
});
filterOpportunities();

document.querySelectorAll('[data-view-button]').forEach((button) => {
  button.addEventListener('click', () => {
    const targetView = button.dataset.viewButton;
    document.querySelectorAll('[data-view-button]').forEach((item) => {
      item.setAttribute('aria-pressed', String(item === button));
    });
    document.querySelectorAll('[data-event-view]').forEach((view) => {
      view.hidden = view.dataset.eventView !== targetView;
    });
  });
});

document.querySelectorAll('[data-static-form]').forEach(wireStaticForm);

const statusForm = document.querySelector('[data-status-form]');
wireStatusForm(statusForm, document);
enhanceLucideIcons();
