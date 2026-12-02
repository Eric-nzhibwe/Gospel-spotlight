// Gospel Spotlight 2027 – Eligibility Page Script

// Navbar scroll
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 60);
});

// Mobile drawer
const navToggle = document.getElementById('navToggle');
const navDrawer = document.getElementById('navDrawer');
const menuIcon  = document.getElementById('menuIcon');

if (navToggle && navDrawer) {
  navToggle.addEventListener('click', () => {
    const open = navDrawer.classList.toggle('hidden');
    menuIcon.className = open ? 'fa-solid fa-bars' : 'fa-solid fa-xmark';
  });
  navDrawer.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => {
      navDrawer.classList.add('hidden');
      menuIcon.className = 'fa-solid fa-bars';
    });
  });
}

// Smooth scroll
document.querySelectorAll('a[href^="#"]').forEach(link => {
  link.addEventListener('click', function (e) {
    const target = document.querySelector(this.getAttribute('href'));
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
});

// Scroll fade-in
const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.1 });

document.querySelectorAll('.entry-type-card, .req-card, .rules-notice-card').forEach(el => {
  el.classList.add('fade-in');
  observer.observe(el);
});

// Pre-select entry type from URL param (e.g. signup.html?type=group)
// This passes the type to the signup page when clicking the entry type buttons
const params = new URLSearchParams(window.location.search);
const entryType = params.get('type');
if (entryType) {
  // Store it so signup.js can read it
  sessionStorage.setItem('gs_entry_type', entryType);
}
