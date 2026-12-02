// Gospel Spotlight 2027 – Prize Page Script

// Navbar scroll effect
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 60);
});

// Mobile nav drawer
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

document.querySelectorAll('.prize-card, .entry-fee-card, .notice-card').forEach(el => {
  el.classList.add('fade-in');
  observer.observe(el);
});
