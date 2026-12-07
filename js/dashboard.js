// Gospel Spotlight 2027 – Dashboard Logic (Firebase)
import {
  auth, db,
  requireAuth, logoutUser,
  doc, updateDoc, serverTimestamp,
} from "./auth.js";
import {
  collection,
  addDoc,
  onSnapshot,
  query,
  where,
  orderBy,
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

// ── Boot: require login, then load dashboard ──────────────────
let currentUser   = null;   // Firebase Auth user
let userProfile   = null;   // Firestore profile data
let profileUnsub  = null;   // Firestore real-time listener unsubscribe

(async () => {
  currentUser = await requireAuth("login.html");
  subscribeToProfile(currentUser.uid);
})();

// ── Real-time profile listener ────────────────────────────────
function subscribeToProfile(uid) {
  profileUnsub = onSnapshot(doc(db, "users", uid), (snap) => {
    if (!snap.exists()) return;
    userProfile = { uid, ...snap.data() };

    initTopBar();
    initFeeStatus();
    initProfile();
    initBankRef();
  });
}

// ── Top bar ───────────────────────────────────────────────────
function initTopBar() {
  const initials = (userProfile.firstName[0] + userProfile.lastName[0]).toUpperCase();
  document.getElementById("topbarAvatar").textContent = initials;
  document.getElementById("topbarName").textContent   =
    userProfile.stageName
      ? `${userProfile.firstName} "${userProfile.stageName}"`
      : userProfile.firstName;
  document.getElementById("greetName").textContent = userProfile.firstName;
}

// ── Fee status ────────────────────────────────────────────────
function initFeeStatus() {
  const paid   = userProfile.feePaid;
  const status = userProfile.paymentStatus || "none";
  const badge  = document.getElementById("feeBadge");

  badge.textContent = paid ? "Paid" : status === "pending" ? "Pending" : "Unpaid";
  badge.className   = "nav-badge " + (paid ? "paid" : status === "pending" ? "review" : "pending");

  document.getElementById("feeStatusText").textContent = paid ? "Paid ✓" : status === "pending" ? "Under Review" : "Pending";
  document.getElementById("feeStatusText").className   = "sc-value " + (paid ? "green" : status === "pending" ? "orange" : "orange");
  document.getElementById("applicationStatus").textContent = paid ? "Confirmed" : status === "pending" ? "Awaiting confirmation" : "Awaiting fee";
  document.getElementById("applicationStatus").className   = "sc-value " + (paid ? "green" : "gray");

  document.getElementById("overviewCta").classList.toggle("hidden", paid || status === "pending");
  document.getElementById("overviewSuccess").classList.toggle("hidden", !paid);

  // Show pending notice if submitted but not yet confirmed
  const pendingNotice = document.getElementById("overviewPending");
  if (pendingNotice) {
    pendingNotice.classList.toggle("hidden", status !== "pending" || paid);
  }

  if (paid) {
    document.getElementById("paymentSection").classList.add("hidden");
    document.getElementById("paidConfirmation").classList.remove("hidden");
    renderReceipt();
  } else if (status === "pending") {
    document.getElementById("paymentSection").classList.add("hidden");
    document.getElementById("pendingConfirmation").classList.remove("hidden");
  } else {
    initPaymentSection();
  }
}

// ── Payment section — dynamic amounts & labels ────────────────
function initPaymentSection() {
  const fee     = userProfile.regFee || 250;
  const isGroup = userProfile.entryType === "group";
  const name    = isGroup
    ? (userProfile.groupName || "Group Entry")
    : `${userProfile.firstName} ${userProfile.lastName}`;

  // Fee summary
  const summaryType   = document.getElementById("feeSummaryType");
  const summaryAmount = document.getElementById("feeSummaryAmount");
  const summaryTotal  = document.getElementById("feeSummaryTotal");
  if (summaryType)   summaryType.textContent   = isGroup ? `Group Entry (${userProfile.groupName || "Group"})` : "Individual Entry";
  if (summaryAmount) summaryAmount.textContent = `K${fee}.00`;
  if (summaryTotal)  summaryTotal.textContent  = `K${fee}.00`;

  // Mobile money amount & reference name
  const mmAmount = document.getElementById("mmPayAmount");
  const mmRef    = document.getElementById("mmPayRef");
  if (mmAmount) mmAmount.textContent = `K${fee}`;
  if (mmRef)    mmRef.textContent    = name;

  // Bank transfer amount
  const bankAmount = document.getElementById("bankPayAmount");
  if (bankAmount) bankAmount.textContent = `K${fee}`;

  // Reference hint
  const refHint = document.getElementById("refHint");
  if (refHint) refHint.textContent =
    `After sending K${fee}, enter the transaction reference from your SMS confirmation below.`;
}

// ── Receipt display ───────────────────────────────────────────
function renderReceipt() {
  const r   = userProfile.receipt;
  if (!r) return;
  const box = document.getElementById("receiptBox");
  if (!box) return;
  box.innerHTML = `
    <div class="receipt-row"><span>Receipt No.</span><strong>${r.id}</strong></div>
    <div class="receipt-row"><span>Amount</span><strong>K${userProfile.regFee}.00</strong></div>
    <div class="receipt-row"><span>Method</span><strong>${r.method}</strong></div>
    <div class="receipt-row"><span>Reference</span><strong>${r.reference}</strong></div>
    <div class="receipt-row"><span>Date</span><strong>${new Date(r.date).toLocaleString()}</strong></div>
    <div class="receipt-row"><span>Status</span><strong class="green">Confirmed ✓</strong></div>
  `;
}

// ── Profile card ──────────────────────────────────────────────
function initProfile() {
  const card = document.getElementById("profileCard");
  if (!card) return;
  card.innerHTML = `
    <div class="profile-avatar">${(userProfile.firstName[0] + userProfile.lastName[0]).toUpperCase()}</div>
    <div class="profile-fields">
      <div class="profile-row"><span>Full Name</span><strong>${userProfile.firstName} ${userProfile.lastName}</strong></div>
      ${userProfile.stageName ? `<div class="profile-row"><span>Stage Name</span><strong>${userProfile.stageName}</strong></div>` : ""}
      <div class="profile-row"><span>Email</span><strong>${userProfile.email}</strong></div>
      <div class="profile-row"><span>Phone</span><strong>${userProfile.phone}</strong></div>
      <div class="profile-row"><span>Province</span><strong>${userProfile.province}</strong></div>
      <div class="profile-row"><span>Entry Type</span><strong>${userProfile.entryType === "group" ? `Group (${userProfile.groupName})` : "Individual"}</strong></div>
      <div class="profile-row"><span>Registration Fee</span><strong>K${userProfile.regFee}</strong></div>
      <div class="profile-row"><span>Fee Status</span><strong class="${userProfile.feePaid ? "green" : "orange"}">${userProfile.feePaid ? "Paid ✓" : userProfile.paymentStatus === "pending" ? "Under Review" : "Pending"}</strong></div>
    </div>
  `;
}

// ── Bank reference ────────────────────────────────────────────
function initBankRef() {
  if (!currentUser) return;
  const ref = `GSC2027-${currentUser.uid.slice(-6).toUpperCase()}`;
  const el  = document.getElementById("bankRef");
  if (el) el.textContent = ref;
}

// ── Payment submission (Option A — manual verification) ───────
async function submitPaymentReference() {
  const methodEl    = document.querySelector(".pm-tab.active");
  const method      = methodEl ? methodEl.dataset.method : "mobile-money";
  const refInput    = document.getElementById("paymentRef");
  const ref         = refInput ? refInput.value.trim() : "";
  const errEl       = document.getElementById("paymentRefErr");
  const errorEl     = document.getElementById("paymentError");

  if (errEl)   errEl.textContent   = "";
  if (errorEl) errorEl.textContent = "";

  if (!ref) {
    if (errEl) errEl.textContent = "Please enter your transaction reference.";
    return;
  }
  if (ref.length < 5) {
    if (errEl) errEl.textContent = "Reference looks too short. Check your SMS confirmation.";
    return;
  }

  const payBtn     = document.getElementById("payBtn");
  const payBtnText = document.getElementById("payBtnText");
  const payLoader  = document.getElementById("payBtnLoader");

  payBtn.disabled = true;
  payBtnText.classList.add("hidden");
  payLoader.classList.remove("hidden");

  const methodLabels = {
    "mobile-money":  document.querySelector('input[name="mmProvider"]:checked')?.value || "Mobile Money",
    "bank-transfer": "Bank Transfer",
  };

  try {
    // 1. Create payment record in Firestore
    await addDoc(collection(db, "payments"), {
      userId:      currentUser.uid,
      amount:      userProfile.regFee,
      method:      methodLabels[method] || method,
      reference:   ref,
      status:      "pending",
      submittedAt: serverTimestamp(),
      confirmedAt: null,
    });

    // 2. Update user's paymentStatus — triggers real-time listener above
    await updateDoc(doc(db, "users", currentUser.uid), {
      paymentStatus: "pending",
      paymentRef:    ref,
    });

    // UI update handled automatically by onSnapshot

  } catch (err) {
    payBtn.disabled = false;
    payBtnText.classList.remove("hidden");
    payLoader.classList.add("hidden");
    if (errorEl) errorEl.textContent = "Something went wrong. Please try again.";
    console.error(err);
  }
}

// ── Panel navigation ──────────────────────────────────────────
function switchPanel(name) {
  document.querySelectorAll(".panel").forEach(p  => p.classList.remove("active"));
  document.querySelectorAll(".nav-item").forEach(n => n.classList.remove("active"));
  document.getElementById("panel-" + name)?.classList.add("active");
  document.querySelector(`[data-panel="${name}"]`)?.classList.add("active");
  closeSidebar();
  window.scrollTo({ top: 0, behavior: "smooth" });
  if (typeof initPanel === "function") initPanel(name);
}

document.querySelectorAll(".nav-item").forEach(item => {
  item.addEventListener("click", function (e) {
    e.preventDefault();
    switchPanel(this.dataset.panel);
  });
});

// ── Sidebar ───────────────────────────────────────────────────
function openSidebar()  {
  document.getElementById("sidebar").classList.add("open");
  document.getElementById("sidebarBackdrop").classList.add("show");
}
function closeSidebar() {
  document.getElementById("sidebar").classList.remove("open");
  document.getElementById("sidebarBackdrop").classList.remove("show");
}

document.getElementById("menuToggle").addEventListener("click",      openSidebar);
document.getElementById("sidebarClose").addEventListener("click",    closeSidebar);
document.getElementById("sidebarBackdrop").addEventListener("click", closeSidebar);

// ── Sign out ──────────────────────────────────────────────────
document.getElementById("signOutBtn").addEventListener("click", async () => {
  if (profileUnsub) profileUnsub(); // stop Firestore listener
  await logoutUser();
  window.location.href = "../index.html";
});

// ── Payment method tabs ───────────────────────────────────────
function selectMethod(btn, method) {
  document.querySelectorAll(".pm-tab").forEach(t  => t.classList.remove("active"));
  document.querySelectorAll(".pm-panel").forEach(p => p.classList.remove("active"));
  btn.classList.add("active");
  document.getElementById("pm-" + method)?.classList.add("active");
}

// ── Expose globals needed by inline HTML onclick attributes ───
window.switchPanel        = switchPanel;
window.selectMethod       = selectMethod;
window.submitPaymentReference = submitPaymentReference;
