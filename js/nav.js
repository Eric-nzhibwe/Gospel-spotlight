// Gospel Spotlight 2027 – Shared Navbar & Scroll Utilities

/**
 * Wire up the mobile nav drawer toggle and close-on-link-click behaviour.
 * Call once per page that has #navToggle / #navDrawer / #menuIcon.
 */
export function initNavDrawer() {
  const navToggle = document.getElementById('navToggle');
  const navDrawer = document.getElementById('navDrawer');
  const menuIcon  = document.getElementById('menuIcon');

  if (!navToggle || !navDrawer) return;

  navToggle.addEventListener('click', () => {
    const isHidden = navDrawer.classList.toggle('hidden');
    menuIcon.className = isHidden ? 'fa-solid fa-bars' : 'fa-solid fa-xmark';
  });

  navDrawer.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => {
      navDrawer.classList.add('hidden');
      menuIcon.className = 'fa-solid fa-bars';
    });
  });
}

/**
 * Add a 'scrolled' class to #navbar when the page scrolls past 60 px.
 */
export function initNavScroll() {
  const navbar = document.getElementById('navbar');
  if (!navbar) return;
  window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 60);
  }, { passive: true });
}

/**
 * Enable smooth scrolling for all anchor links that point to on-page IDs.
 */
export function initSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', function (e) {
      const target = document.querySelector(this.getAttribute('href'));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });
}

/**
 * Fade-in elements matching `selector` as they enter the viewport.
 * Adds the class 'fade-in' before observing and 'visible' on intersection.
 * @param {string} selector – CSS selector for elements to animate
 */
export function initFadeIn(selector) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });

  document.querySelectorAll(selector).forEach(el => {
    el.classList.add('fade-in');
    observer.observe(el);
  });
}
