// Gospel Spotlight 2027 – Signup Page Logic

GS.requireGuest();

const form = document.getElementById('signupForm');

// ── Pre-select entry type from URL param or sessionStorage ────
(function () {
  const params = new URLSearchParams(window.location.search);
  const type   = params.get('type') || sessionStorage.getItem('gs_entry_type') || 'individual';
  const radio  = document.querySelector(`input[name="entryType"][value="${type}"]`);
  if (radio) radio.checked = true;
  toggleGroupFields(type === 'group');
})();

// ── Show/hide group fields on radio change ────────────────────
document.querySelectorAll('input[name="entryType"]').forEach(radio => {
  radio.addEventListener('change', function () {
    toggleGroupFields(this.value === 'group');
    sessionStorage.setItem('gs_entry_type', this.value);
  });
});

function toggleGroupFields(show) {
  document.getElementById('groupNameField').classList.toggle('hidden', !show);
  document.getElementById('groupSizeField').classList.toggle('hidden', !show);
}

function getEntryType() {
  return document.querySelector('input[name="entryType"]:checked')?.value || 'individual';
}

// ── Password strength meter ───────────────────────────────────
document.getElementById('password').addEventListener('input', function () {
  const val  = this.value;
  const bar  = document.getElementById('pwBar');
  const lbl  = document.getElementById('pwLabel');
  let strength = 0;
  if (val.length >= 8)           strength++;
  if (/[A-Z]/.test(val))         strength++;
  if (/[0-9]/.test(val))         strength++;
  if (/[^A-Za-z0-9]/.test(val)) strength++;

  const levels = ['', 'Weak', 'Fair', 'Good', 'Strong'];
  const colors = ['', '#e74c3c', '#e67e22', '#f1c40f', '#27ae60'];
  const widths = ['0%', '25%', '50%', '75%', '100%'];

  bar.style.width           = widths[strength];
  bar.style.backgroundColor = colors[strength];
  lbl.textContent           = strength > 0 ? levels[strength] : '';
  lbl.style.color           = colors[strength];
});

// ── Validation ────────────────────────────────────────────────
function validate() {
  let valid = true;
  clearFieldErrors(
    'firstNameErr','lastNameErr','emailErr',
    'phoneErr','provinceErr','passwordErr','confirmPasswordErr','termsErr',
    'groupNameErr','groupSizeErr'
  );
  showFormError('formError', '');

  const entryType = getEntryType();
  const firstName = document.getElementById('firstName').value.trim();
  const lastName  = document.getElementById('lastName').value.trim();
  const email     = document.getElementById('email').value.trim();
  const phone     = document.getElementById('phone').value.trim();
  const province  = document.getElementById('province').value;
  const password  = document.getElementById('password').value;
  const confirm   = document.getElementById('confirmPassword').value;
  const terms     = document.getElementById('terms').checked;

  if (!firstName) { showFieldError('firstNameErr', 'First name is required.'); valid = false; }
  if (!lastName)  { showFieldError('lastNameErr',  'Last name is required.');  valid = false; }

  if (!email) {
    showFieldError('emailErr', 'Email is required.'); valid = false;
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showFieldError('emailErr', 'Enter a valid email address.'); valid = false;
  }

  if (!phone) {
    showFieldError('phoneErr', 'Phone number is required.'); valid = false;
  } else if (!/^[\+\d\s\-()]{7,15}$/.test(phone)) {
    showFieldError('phoneErr', 'Enter a valid Zambian phone number.'); valid = false;
  }

  if (!province) { showFieldError('provinceErr', 'Please select your province.'); valid = false; }

  if (!password) {
    showFieldError('passwordErr', 'Password is required.'); valid = false;
  } else if (password.length < 8) {
    showFieldError('passwordErr', 'Password must be at least 8 characters.'); valid = false;
  }

  if (!confirm) {
    showFieldError('confirmPasswordErr', 'Please confirm your password.'); valid = false;
  } else if (password !== confirm) {
    showFieldError('confirmPasswordErr', 'Passwords do not match.'); valid = false;
  }

  if (!terms) { showFieldError('termsErr', 'You must agree to the Terms & Conditions.'); valid = false; }

  // Group-specific validation
  if (entryType === 'group') {
    const groupName = document.getElementById('groupName').value.trim();
    const groupSize = document.getElementById('groupSize').value;
    if (!groupName) { showFieldError('groupNameErr', 'Group name is required.'); valid = false; }
    if (!groupSize || Number(groupSize) < 2) {
      showFieldError('groupSizeErr', 'Enter the number of members (minimum 2).'); valid = false;
    }
  }

  return valid;
}

// ── Submit ────────────────────────────────────────────────────
form.addEventListener('submit', function (e) {
  e.preventDefault();
  if (!validate()) return;

  setLoading(true);

  const entryType = getEntryType();

  setTimeout(() => {
    const result = GS.createUser({
      firstName:  document.getElementById('firstName').value.trim(),
      lastName:   document.getElementById('lastName').value.trim(),
      stageName:  document.getElementById('stageName').value.trim(),
      email:      document.getElementById('email').value.trim(),
      phone:      document.getElementById('phone').value.trim(),
      province:   document.getElementById('province').value,
      password:   document.getElementById('password').value,
      entryType,
      groupName:  entryType === 'group' ? document.getElementById('groupName').value.trim() : '',
      groupSize:  entryType === 'group' ? Number(document.getElementById('groupSize').value) : 1,
      regFee:     entryType === 'group' ? 450 : 250,
    });

    setLoading(false);

    if (!result.ok) {
      showFormError('formError', result.error);
      return;
    }

    sessionStorage.removeItem('gs_entry_type');
    GS.setSession(result.user);
    window.location.href = 'dashboard.html';
  }, 900);
});
