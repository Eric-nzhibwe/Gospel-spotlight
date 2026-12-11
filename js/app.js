// Gospel Spotlight 2027 – Home Page Script
import { initNavScroll, initNavDrawer, initSmoothScroll, initFadeIn } from './nav.js';

initNavScroll();
initNavDrawer();
initSmoothScroll();
initFadeIn('.info-item, .vision-text, .vision-quote, .reg-detail, .feature-card');

// ── Floating nav active state based on scroll position ───────
function updateActiveNav() {
  const sections = ['home', 'vision', 'register', 'contact'];
  let current    = 'home';

  sections.forEach(id => {
    const target = id === 'home'
      ? document.querySelector('.hero')
      : document.getElementById(id);
    if (target && target.getBoundingClientRect().top <= 120) current = id;
  });

  document.querySelectorAll('.fnav-link').forEach(link => {
    link.classList.toggle('active', link.dataset.target === current);
  });
  document.querySelectorAll('.nav-link').forEach(link => {
    const href = link.getAttribute('href').replace('#', '');
    link.classList.toggle('active', href === current);
  });
}

window.addEventListener('scroll', updateActiveNav, { passive: true });
updateActiveNav();

// ── "Notify Me" form ──────────────────────────────────────────
function handleForm(e) {
  e.preventDefault();
  const note  = document.getElementById('form-note');
  const form  = e.target;
  const inputs = form.querySelectorAll('input');
  const nameEl  = inputs[0];
  const emailEl = inputs[1];
  const phoneEl = inputs[2];

  note.textContent = '';
  note.style.color = '';

  const name  = nameEl.value.trim();
  const email = emailEl.value.trim();
  const phone = phoneEl.value.trim();

  if (!name || name.length < 2) {
    note.textContent = 'Please enter your full name.';
    note.style.color = '#e74c3c';
    nameEl.focus();
    return;
  }
  if (!/^[A-Za-z\s'\-]{2,60}$/.test(name)) {
    note.textContent = 'Please enter a valid name (letters only).';
    note.style.color = '#e74c3c';
    nameEl.focus();
    return;
  }
  if (!email) {
    note.textContent = 'Please enter your email address.';
    note.style.color = '#e74c3c';
    emailEl.focus();
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    note.textContent = 'Please enter a valid email address.';
    note.style.color = '#e74c3c';
    emailEl.focus();
    return;
  }
  if (phone && !/^[\+\d\s\-()]{7,15}$/.test(phone)) {
    note.textContent = 'Please enter a valid phone number or leave it blank.';
    note.style.color = '#e74c3c';
    phoneEl.focus();
    return;
  }

  note.textContent = "Thank you! You'll be the first to hear when details drop.";
  note.style.color = '#27ae60';
  form.reset();
}

// Expose for inline onsubmit in index.html
window.handleForm = handleForm;
