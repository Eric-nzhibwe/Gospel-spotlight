// Gospel Spotlight 2027 – Contestant Dashboard (Firebase real-time)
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

// ── State ─────────────────────────────────────────────────────
let currentUser  = null;
let userProfile  = null;
let unsubProfile = null;   // listener: users/{uid}
let unsubPayment = null;   // listener: payments where userId == uid

// ── Boot ──────────────────────────────────────────────────────
(async () => {
  currentUser = await requireAuth("login.html");
  startListeners(currentUser.uid);
})();

// ── Real-time listeners ───────────────────────────────────────
function startListeners(uid) {

  // 1. User profile — fires immediately and on every admin update
  unsubProfile = onSnapshot(
    doc(db, "users", uid),
    (snap) => {
      if (!snap.exists()) return;
      userProfile = { uid, ...snap.data() };
      initTopBar();
      initFeeStatus();
      initProfile();
      initBankRef();
    },
    (err) => console.error("Profile listener:", err)
  );

  // 2. This user's payments — catches status changes in real time
  unsubPayment = onSnapshot(
    query(
      collection(db, "payments"),
      where("userId", "==", uid),
      orderBy("submittedAt", "desc")
    ),
    (snap) => {
      // If a payment just moved to "confirmed" and the profile
      // listener hasn't fired yet, re-check fee status
      const confirmed = snap.docs.find(d => d.data().status === "confirmed");
      if (confirmed && userProfile && !userProfile.feePaid) {
        // Profile listener will fire shortly via admin's updateDoc —
        // this is just a safety net to force a re-render immediately
        userProfile.feePaid       = true;
        userProfile.paymentStatus = "confirmed";
        initFeeStatus();
        initProfile();
      }
    },
    (err) => console.error("Payment listener:", err)
  );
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

// ── Fee status — reacts to every profile change ───────────────
function initFeeStatus() {
  const paid   = userProfile.feePaid;
  const status = userProfile.paymentStatus || "none";
  const badge  = document.getElementById("feeBadge");

  badge.textContent = paid ? "Paid" : status === "pending" ? "Pending" : "Unpaid";
  badge.className   = "nav-badge " + (paid ? "paid" : status === "pending" ? "review" : "pending");

  document.getElementById("feeStatusText").textContent =
    paid ? "Paid ✓" : status === "pending" ? "Under Review" : "Pending";
  document.getElementById("feeStatusText").className =
    "sc-value " + (paid ? "green" : "orange");

  document.getElementById("applicationStatus").textContent =
    paid ? "Confirmed" : status === "pending" ? "Awaiting confirmation" : "Awaiting fee";
  document.getElementById("applicationStatus").className =
    "sc-value " + (paid ? "green" : "gray");

  document.getElementById("overviewCta").classList.toggle("hidden",    paid || status === "pending");
  document.getElementById("overviewSuccess").classList.toggle("hidden", !paid);

  const pendingNotice = document.getElementById("overviewPending");
  if (pendingNotice) {
    pendingNotice.classList.toggle("hidden", status !== "pending" || paid);
  }

  const paymentSection      = document.getElementById("paymentSection");
  const paidConfirmation    = document.getElementById("paidConfirmation");
  const pendingConfirmation = document.getElementById("pendingConfirmation");

  // Reset all three first to avoid stale state
  paymentSection?.classList.remove("hidden");
  paidConfirmation?.classList.add("hidden");
  pendingConfirmation?.classList.add("hidden");

  if (paid) {
    paymentSection?.classList.add("hidden");
    paidConfirmation?.classList.remove("hidden");
    renderReceipt();
  } else if (status === "pending") {
    paymentSection?.classList.add("hidden");
    pendingConfirmation?.classList.remove("hidden");
  } else {
    initPaymentSection();
  }
}

// ── Payment section — amounts personalised per user ───────────
function initPaymentSection() {
  const fee     = userProfile.regFee || 250;
  const isGroup = userProfile.entryType === "group";
  const name    = isGroup
    ? (userProfile.groupName || "Group Entry")
    : `${userProfile.firstName} ${userProfile.lastName}`;

  const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };

  set("feeSummaryType",   isGroup ? `Group Entry (${userProfile.groupName || "Group"})` : "Individual Entry");
  set("feeSummaryAmount", `K${fee}.00`);
  set("feeSummaryTotal",  `K${fee}.00`);
  set("mmPayAmount",      `K${fee}`);
  set("mmPayRef",         name);
  set("bankPayAmount",    `K${fee}`);
  set("refHint",          `After sending K${fee}, enter the transaction reference from your SMS confirmation below.`);
}

// ── Receipt ───────────────────────────────────────────────────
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
  const feeStatus = userProfile.feePaid ? "Paid ✓"
    : userProfile.paymentStatus === "pending" ? "Under Review" : "Pending";
  const feeClass  = userProfile.feePaid ? "green" : "orange";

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
      <div class="profile-row"><span>Fee Status</span><strong class="${feeClass}">${feeStatus}</strong></div>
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

// ── Submit payment reference ──────────────────────────────────
async function submitPaymentReference() {
  const methodEl = document.querySelector(".pm-tab.active");
  const method   = methodEl ? methodEl.dataset.method : "mobile-money";
  const refInput = document.getElementById("paymentRef");
  const ref      = refInput ? refInput.value.trim() : "";
  const errEl    = document.getElementById("paymentRefErr");
  const errorEl  = document.getElementById("paymentError");

  if (errEl)   errEl.textContent   = "";
  if (errorEl) errorEl.textContent = "";

  if (!ref)         { if (errEl) errEl.textContent = "Please enter your transaction reference."; return; }
  if (ref.length < 5) { if (errEl) errEl.textContent = "Reference looks too short."; return; }

  const payBtn     = document.getElementById("payBtn");
  const payBtnText = document.getElementById("payBtnText");
  const payLoader  = document.getElementById("payBtnLoader");

  payBtn.disabled = true;
  payBtnText.classList.add("hidden");
  payLoader.classList.remove("hidden");

  const methodLabel = {
    "mobile-money":  document.querySelector('input[name="mmProvider"]:checked')?.value || "Mobile Money",
    "bank-transfer": "Bank Transfer",
  }[method] || method;

  try {
    // Write payment record
    await addDoc(collection(db, "payments"), {
      userId:      currentUser.uid,
      amount:      userProfile.regFee,
      method:      methodLabel,
      reference:   ref,
      status:      "pending",
      submittedAt: serverTimestamp(),
      confirmedAt: null,
    });

    // Update user — triggers real-time listener immediately
    await updateDoc(doc(db, "users", currentUser.uid), {
      paymentStatus: "pending",
      paymentRef:    ref,
    });

    // UI reacts automatically via onSnapshot — no manual update needed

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

// ── Sign out — clean up listeners before leaving ──────────────
document.getElementById("signOutBtn").addEventListener("click", async () => {
  if (unsubProfile) unsubProfile();
  if (unsubPayment) unsubPayment();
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

// ── Globals for inline HTML onclick ──────────────────────────
window.switchPanel            = switchPanel;
window.selectMethod           = selectMethod;
window.submitPaymentReference = submitPaymentReference;
