// Gospel Spotlight 2027 – App Script

// ── Navbar scroll effect ──────────────────────────────────────
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 60);
  updateActiveNav();
});

// ── Mobile nav drawer toggle ──────────────────────────────────
const navToggle = document.getElementById('navToggle');
const navDrawer = document.getElementById('navDrawer');
const menuIcon  = document.getElementById('menuIcon');

if (navToggle && navDrawer) {
  navToggle.addEventListener('click', () => {
    const open = navDrawer.classList.toggle('hidden');
    menuIcon.className = open ? 'fa-solid fa-bars' : 'fa-solid fa-xmark';
  });

  // Close drawer on link click
  navDrawer.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => {
      navDrawer.classList.add('hidden');
      menuIcon.className = 'fa-solid fa-bars';
    });
  });
}

// ── Smooth scroll ─────────────────────────────────────────────
document.querySelectorAll('a[href^="#"]').forEach(link => {
  link.addEventListener('click', function (e) {
    const target = document.querySelector(this.getAttribute('href'));
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
});

// ── Floating nav active state based on scroll position ───────
function updateActiveNav() {
  const sections  = ['home', 'vision', 'register', 'contact'];
  const navLinks  = document.querySelectorAll('.fnav-link');

  let current = 'home';
  sections.forEach(id => {
    const el = document.getElementById(id) || document.querySelector(`[id="${id}"], section#${id}`);
    // For 'home' use the hero header
    const target = id === 'home'
      ? document.querySelector('.hero')
      : document.getElementById(id);
    if (target) {
      const rect = target.getBoundingClientRect();
      if (rect.top <= 120) current = id;
    }
  });

  navLinks.forEach(link => {
    link.classList.toggle('active', link.dataset.target === current);
  });

  // Also update top nav links
  document.querySelectorAll('.nav-link').forEach(link => {
    const href = link.getAttribute('href').replace('#', '');
    link.classList.toggle('active', href === current);
  });
}

// ── "Notify Me" form ──────────────────────────────────────────
function handleForm(e) {
  e.preventDefault();
  const note = document.getElementById('form-note');
  note.textContent = "Thank you! You'll be the first to hear when details drop.";
  e.target.reset();
}

// ── Scroll fade-in ────────────────────────────────────────────
const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.1 });

document.querySelectorAll(
  '.info-item, .vision-text, .vision-quote, .reg-detail, .feature-card'
).forEach(el => {
  el.classList.add('fade-in');
  observer.observe(el);
});

// Init
updateActiveNav();
