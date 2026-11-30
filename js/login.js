// Gospel Spotlight 2027 – Login Page Logic

GS.requireGuest();

const form = document.getElementById('loginForm');

function validate() {
  let valid = true;
  clearFieldErrors('emailErr', 'passwordErr');
  showFormError('formError', '');

  const email    = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;

  if (!email) {
    showFieldError('emailErr', 'Email is required.'); valid = false;
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showFieldError('emailErr', 'Enter a valid email address.'); valid = false;
  }

  if (!password) { showFieldError('passwordErr', 'Password is required.'); valid = false; }

  return valid;
}

form.addEventListener('submit', function (e) {
  e.preventDefault();
  if (!validate()) return;

  setLoading(true);

  setTimeout(() => {
    const result = GS.verifyLogin(
      document.getElementById('email').value.trim(),
      document.getElementById('password').value
    );

    setLoading(false);

    if (!result.ok) {
      showFormError('formError', result.error);
      return;
    }

    GS.setSession(result.user);
    window.location.href = 'dashboard.html';
  }, 800);
});
