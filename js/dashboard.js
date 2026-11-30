// Gospel Spotlight 2027 – Dashboard Logic

GS.requireAuth();

let session = GS.getSession();

function initTopBar() {
  const initials = (session.firstName[0] + session.lastName[0]).toUpperCase();
  document.getElementById('topbarAvatar').textContent = initials;
  document.getElementById('topbarName').textContent   =
    session.stageName
      ? `${session.firstName} "${session.stageName}"`
      : session.firstName;
  document.getElementById('greetName').textContent = session.firstName;
}

function initFeeStatus() {
  const paid  = session.feePaid;
  const badge = document.getElementById('feeBadge');
  badge.textContent = paid ? 'Paid' : 'Pending';
  badge.classList.toggle('paid',    paid);
  badge.classList.toggle('pending', !paid);

  document.getElementById('feeStatusText').textContent = paid ? 'Paid ✓' : 'Pending';
  document.getElementById('feeStatusText').className   = 'sc-value ' + (paid ? 'green' : 'orange');
  document.getElementById('applicationStatus').textContent = paid ? 'Confirmed' : 'Awaiting fee';
  document.getElementById('applicationStatus').className   = 'sc-value ' + (paid ? 'green' : 'gray');

  document.getElementById('overviewCta').classList.toggle('hidden',     paid);
  document.getElementById('overviewSuccess').classList.toggle('hidden', !paid);

  if (paid) {
    document.getElementById('paymentSection').classList.add('hidden');
    document.getElementById('paidConfirmation').classList.remove('hidden');
    renderReceipt();
  }
}

function renderReceipt() {
  const r   = session.receipt;
  if (!r) return;
  const box = document.getElementById('receiptBox');
  box.innerHTML = `
    <div class="receipt-row"><span>Receipt No.</span><strong>${r.id}</strong></div>
    <div class="receipt-row"><span>Amount</span><strong>K250.00</strong></div>
    <div class="receipt-row"><span>Method</span><strong>${r.method}</strong></div>
    <div class="receipt-row"><span>Date</span><strong>${new Date(r.date).toLocaleString()}</strong></div>
    <div class="receipt-row"><span>Status</span><strong class="green">Confirmed</strong></div>
  `;
}

function initProfile() {
  const card = document.getElementById('profileCard');
  card.innerHTML = `
    <div class="profile-avatar">${(session.firstName[0] + session.lastName[0]).toUpperCase()}</div>
    <div class="profile-fields">
      <div class="profile-row"><span>Full Name</span><strong>${session.firstName} ${session.lastName}</strong></div>
      ${session.stageName ? `<div class="profile-row"><span>Stage Name</span><strong>${session.stageName}</strong></div>` : ''}
      <div class="profile-row"><span>Email</span><strong>${session.email}</strong></div>
      <div class="profile-row"><span>Phone</span><strong>${session.phone}</strong></div>
      <div class="profile-row"><span>Province</span><strong>${session.province}</strong></div>
      <div class="profile-row"><span>Registered</span><strong>${new Date(session.createdAt).toLocaleDateString('en-ZM', {year:'numeric',month:'long',day:'numeric'})}</strong></div>
      <div class="profile-row"><span>Entry Fee</span><strong class="${session.feePaid ? 'green' : 'orange'}">${session.feePaid ? 'Paid' : 'Pending'}</strong></div>
    </div>
  `;
}

function initBankRef() {
  const ref = `GSC2027-${session.id.slice(-6).toUpperCase()}`;
  const el  = document.getElementById('bankRef');
  if (el) el.textContent = ref;
}

function switchPanel(name) {
  document.querySelectorAll('.panel').forEach(p  => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById('panel-' + name)?.classList.add('active');
  document.querySelector(`[data-panel="${name}"]`)?.classList.add('active');
  closeSidebar();
  window.scrollTo({ top: 0, behavior: 'smooth' });
  // Initialise the panel's feature functions if available
  if (typeof initPanel === 'function') initPanel(name);
}

document.querySelectorAll('.nav-item').forEach(item => {
  item.addEventListener('click', function (e) {
    e.preventDefault();
    switchPanel(this.dataset.panel);
  });
});

function openSidebar()  {
  document.getElementById('sidebar').classList.add('open');
  document.getElementById('sidebarBackdrop').classList.add('show');
}
function closeSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebarBackdrop').classList.remove('show');
}

document.getElementById('menuToggle').addEventListener('click',      openSidebar);
document.getElementById('sidebarClose').addEventListener('click',    closeSidebar);
document.getElementById('sidebarBackdrop').addEventListener('click', closeSidebar);

document.getElementById('signOutBtn').addEventListener('click', () => {
  GS.clearSession();
  window.location.href = '../index.html';
});

function selectMethod(btn, method) {
  document.querySelectorAll('.pm-tab').forEach(t  => t.classList.remove('active'));
  document.querySelectorAll('.pm-panel').forEach(p => p.classList.remove('active'));
  btn.classList.add('active');
  document.getElementById('pm-' + method)?.classList.add('active');
}

const cardNumInput = document.getElementById('cardNumber');
if (cardNumInput) {
  cardNumInput.addEventListener('input', function () {
    let v = this.value.replace(/\D/g, '').slice(0, 16);
    this.value = v.replace(/(.{4})/g, '$1 ').trim();
  });
}

const cardExpiryInput = document.getElementById('cardExpiry');
if (cardExpiryInput) {
  cardExpiryInput.addEventListener('input', function () {
    let v = this.value.replace(/\D/g, '').slice(0, 4);
    if (v.length > 2) v = v.slice(0, 2) + ' / ' + v.slice(2);
    this.value = v;
  });
}

function processPayment() {
  const payBtn    = document.getElementById('payBtn');
  const payText   = document.getElementById('payBtnText');
  const payLoader = document.getElementById('payBtnLoader');
  const errorEl   = document.getElementById('paymentError');

  errorEl.textContent   = '';
  errorEl.style.display = 'none';

  const activeTab = document.querySelector('.pm-tab.active');
  const method    = activeTab ? activeTab.dataset.method : 'mobile-money';
  let valid = true;

  if (method === 'mobile-money') {
    const num   = document.getElementById('mmNumber').value.trim();
    const errEl = document.getElementById('mmNumberErr');
    errEl.textContent = '';
    if (!num) { errEl.textContent = 'Phone number is required.'; valid = false; }
    else if (!/^[\+\d\s\-]{9,15}$/.test(num)) { errEl.textContent = 'Enter a valid mobile number.'; valid = false; }
  }

  if (method === 'bank-transfer') {
    const ref   = document.getElementById('bankRef2').value.trim();
    const errEl = document.getElementById('bankRefErr');
    errEl.textContent = '';
    if (!ref) { errEl.textContent = 'Please enter your transfer reference.'; valid = false; }
  }

  if (method === 'card') {
    const name   = document.getElementById('cardName').value.trim();
    const number = document.getElementById('cardNumber').value.replace(/\s/g, '');
    const expiry = document.getElementById('cardExpiry').value.trim();
    const cvv    = document.getElementById('cardCvv').value.trim();

    ['cardNameErr','cardNumberErr','cardExpiryErr','cardCvvErr'].forEach(id => {
      document.getElementById(id).textContent = '';
    });

    if (!name)              { document.getElementById('cardNameErr').textContent   = 'Name on card is required.'; valid = false; }
    if (number.length < 13) { document.getElementById('cardNumberErr').textContent = 'Enter a valid card number.'; valid = false; }
    if (!expiry)            { document.getElementById('cardExpiryErr').textContent = 'Expiry date is required.'; valid = false; }
    if (cvv.length < 3)     { document.getElementById('cardCvvErr').textContent    = 'Enter a valid CVV.'; valid = false; }
  }

  if (!valid) return;

  payBtn.disabled = true;
  payText.classList.add('hidden');
  payLoader.classList.remove('hidden');

  setTimeout(() => {
    payBtn.disabled = false;
    payText.classList.remove('hidden');
    payLoader.classList.add('hidden');

    const methodLabels = {
      'mobile-money':  document.querySelector('input[name="mmProvider"]:checked')?.value || 'Mobile Money',
      'bank-transfer': 'Bank Transfer',
      'card':          'Card',
    };

    const receipt = {
      id:     'RCP-' + Date.now().toString(36).toUpperCase(),
      method: methodLabels[method],
      date:   new Date().toISOString(),
      amount: 250,
    };

    GS.markFeePaid(session.email, receipt);
    session = GS.getSession();

    initFeeStatus();
    initProfile();
    switchPanel('overview');
  }, 2200);
}

// Init
initTopBar();
initFeeStatus();
initProfile();
initBankRef();
