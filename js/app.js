// Gospel Spotlight 2027 – App Script

// ── Navbar: add .scrolled class after user scrolls past hero ──
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 60);
});

// ── Mobile nav toggle ──
const navToggle  = document.getElementById('navToggle');
const navLinks   = document.getElementById('navLinks');
const menuIcon   = document.getElementById('menuIcon');

navToggle.addEventListener('click', () => {
  const isOpen = navLinks.classList.toggle('open');
  menuIcon.className = isOpen ? 'fa-solid fa-xmark' : 'fa-solid fa-bars';
});

// Close nav when a link is clicked
navLinks.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => {
    navLinks.classList.remove('open');
    menuIcon.className = 'fa-solid fa-bars';
  });
});

// ── Smooth scroll (fallback for older browsers) ──
document.querySelectorAll('a[href^="#"]').forEach(link => {
  link.addEventListener('click', function (e) {
    const target = document.querySelector(this.getAttribute('href'));
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
});

// ── "Notify Me" form handler ──
function handleForm(e) {
  e.preventDefault();
  const note = document.getElementById('form-note');
  note.textContent = 'Thank you! You\'ll be the first to hear when details drop.';
  e.target.reset();
}

// ── Scroll fade-in for cards and key elements ──
const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.1 });

document.querySelectorAll(
  '.obj-card, .info-item, .vision-text, .vision-quote, .reg-detail'
).forEach(el => {
  el.classList.add('fade-in');
  observer.observe(el);
});
