// Gospel Spotlight 2027 – Forgot Password Page Logic

const form = document.getElementById('forgotForm');

form.addEventListener('submit', function (e) {
  e.preventDefault();
  clearFieldErrors('emailErr');
  showFormError('formError', '');

  const email = document.getElementById('email').value.trim();

  if (!email) {
    showFieldError('emailErr', 'Email is required.'); return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showFieldError('emailErr', 'Enter a valid email address.'); return;
  }

  setLoading(true);

  setTimeout(() => {
    setLoading(false);
    // Always show success regardless of whether email exists (security best practice)
    document.getElementById('forgotCard').classList.add('hidden');
    document.getElementById('successCard').classList.remove('hidden');
  }, 900);
});
