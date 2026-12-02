/**
 * Gospel Spotlight 2027 – Auth Utility
 * Shared across all pages. Handles user storage, session and helpers.
 * Data layer: localStorage (pure-frontend implementation).
 */

const GS = {

  KEYS: {
    USERS:   'gs_users',
    SESSION: 'gs_session',
  },

  getUsers() {
    return JSON.parse(localStorage.getItem(this.KEYS.USERS) || '[]');
  },

  saveUsers(users) {
    localStorage.setItem(this.KEYS.USERS, JSON.stringify(users));
  },

  findUserByEmail(email) {
    return this.getUsers().find(u => u.email.toLowerCase() === email.toLowerCase());
  },

  getSession() {
    return JSON.parse(localStorage.getItem(this.KEYS.SESSION) || 'null');
  },

  setSession(user) {
    const session = {
      id:        user.id,
      firstName: user.firstName,
      lastName:  user.lastName,
      stageName: user.stageName,
      email:     user.email,
      phone:     user.phone,
      province:  user.province,
      entryType: user.entryType || 'individual',
      groupName: user.groupName || '',
      groupSize: user.groupSize || 1,
      regFee:    user.regFee    || 250,
      feePaid:   user.feePaid,
      receipt:   user.receipt || null,
      createdAt: user.createdAt,
    };
    localStorage.setItem(this.KEYS.SESSION, JSON.stringify(session));
    return session;
  },

  clearSession() {
    localStorage.removeItem(this.KEYS.SESSION);
  },

  isLoggedIn() {
    return !!this.getSession();
  },

  refreshSession() {
    const session = this.getSession();
    if (!session) return null;
    const user = this.findUserByEmail(session.email);
    if (!user) return null;
    return this.setSession(user);
  },

  // All pages live in one of: root, /pages/
  // Dashboard and auth pages are both in /pages/
  requireAuth() {
    if (!this.isLoggedIn()) {
      window.location.href = this._resolve('pages/login.html');
    }
  },

  requireGuest() {
    if (this.isLoggedIn()) {
      window.location.href = this._resolve('pages/dashboard.html');
    }
  },

  _resolve(path) {
    // If we are already inside /pages/, go up one level
    if (window.location.pathname.includes('/pages/')) {
      return '../' + path;
    }
    return path;
  },

  hashPassword(pw) {
    let hash = 0;
    for (let i = 0; i < pw.length; i++) {
      hash = ((hash << 5) - hash) + pw.charCodeAt(i);
      hash |= 0;
    }
    return 'h_' + Math.abs(hash).toString(16) + '_' + pw.length;
  },

  createUser({ firstName, lastName, stageName, email, phone, province, password, entryType, groupName, groupSize, regFee }) {
    const users = this.getUsers();
    if (this.findUserByEmail(email)) {
      return { ok: false, error: 'An account with that email already exists.' };
    }
    const user = {
      id:        'gs_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
      firstName,
      lastName,
      stageName: stageName || '',
      email,
      phone,
      province,
      password:  this.hashPassword(password),
      entryType: entryType || 'individual',
      groupName: groupName || '',
      groupSize: groupSize || 1,
      regFee:    regFee || 250,
      feePaid:   false,
      receipt:   null,
      createdAt: new Date().toISOString(),
    };
    users.push(user);
    this.saveUsers(users);
    return { ok: true, user };
  },

  verifyLogin(email, password) {
    const user = this.findUserByEmail(email);
    if (!user) return { ok: false, error: 'No account found with that email.' };
    if (user.password !== this.hashPassword(password)) {
      return { ok: false, error: 'Incorrect password. Please try again.' };
    }
    return { ok: true, user };
  },

  markFeePaid(email, receipt) {
    const users = this.getUsers();
    const idx   = users.findIndex(u => u.email.toLowerCase() === email.toLowerCase());
    if (idx === -1) return false;
    users[idx].feePaid = true;
    users[idx].receipt = receipt;
    this.saveUsers(users);
    this.setSession(users[idx]);
    return true;
  },
};

// ── Shared UI helpers ──────────────────────────────────────────

function togglePw(inputId, iconId) {
  const input = document.getElementById(inputId);
  const icon  = document.getElementById(iconId);
  if (!input || !icon) return;
  input.type     = input.type === 'password' ? 'text' : 'password';
  icon.className = input.type === 'password' ? 'fa-solid fa-eye' : 'fa-solid fa-eye-slash';
}

function setLoading(isLoading) {
  const btn    = document.getElementById('submitBtn');
  const text   = document.getElementById('btnText');
  const loader = document.getElementById('btnLoader');
  if (!btn) return;
  btn.disabled = isLoading;
  text?.classList.toggle('hidden', isLoading);
  loader?.classList.toggle('hidden', !isLoading);
}

function showFieldError(id, msg) {
  const el = document.getElementById(id);
  if (el) { el.textContent = msg; el.style.display = msg ? 'block' : 'none'; }
}

function clearFieldErrors(...ids) {
  ids.forEach(id => showFieldError(id, ''));
}

function showFormError(id, msg) {
  const el = document.getElementById(id);
  if (el) { el.textContent = msg; el.style.display = msg ? 'block' : 'none'; }
}
