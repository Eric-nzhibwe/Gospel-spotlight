// Gospel Spotlight 2027 – Contestant Dashboard (Firebase real-time)
import {
  db,
  requireAuth, logoutUser,
  doc, updateDoc, serverTimestamp,
} from "./auth.js";
import {
  collection,
  addDoc,
  getDocs,
  onSnapshot,
  query,
  where,
  orderBy,
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

// ── State ─────────────────────────────────────────────────────
let currentUser  = null;
let userProfile  = null;
let unsubProfile = null;
let unsubPayment = null;

// ── Boot ──────────────────────────────────────────────────────
(async () => {
  currentUser = await requireAuth("login.html");
  // Disable pay button until profile snapshot arrives
  const payBtn = document.getElementById("payBtn");
  if (payBtn) {
    payBtn.disabled = true;
    payBtn.title    = "Loading your profile…";
  }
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
      // Expose to features.js via window namespace
      window.__gsSession = userProfile;
      // Profile is now loaded — unlock the pay button
      const payBtn = document.getElementById("payBtn");
      if (payBtn) { payBtn.disabled = false; payBtn.title = ""; }
      initTopBar();
      initFeeStatus();
      initProfile();
      initBankRef();
    },
    (err) => console.error("Profile listener:", err)
  );

  // 2. This user's payments — safety net for instant confirmed state
  unsubPayment = onSnapshot(
    query(
      collection(db, "payments"),
      where("userId", "==", uid),
      orderBy("submittedAt", "desc")
    ),
    (snap) => {
      const confirmed = snap.docs.find(d => d.data().status === "confirmed");
      if (confirmed && userProfile && !userProfile.feePaid) {
        userProfile.feePaid       = true;
        userProfile.paymentStatus = "confirmed";
        window.__gsSession = userProfile;
        initFeeStatus();
        initProfile();
      }
    },
    (err) => console.error("Payment listener:", err)
  );

  // 3. All users — for contestant directory and leaderboard in features.js
  onSnapshot(
    query(collection(db, "users"), orderBy("createdAt", "desc")),
    (snap) => {
      window.__gsUsers = snap.docs.map(d => ({ uid: d.id, ...d.data() }));
    },
    (err) => console.error("Users listener:", err)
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

// ── Fee status ────────────────────────────────────────────────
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

  // Reset payment section visibility
  document.getElementById("paymentSection")?.classList.remove("hidden");
  document.getElementById("paidConfirmation")?.classList.add("hidden");
  document.getElementById("pendingConfirmation")?.classList.add("hidden");

  if (paid) {
    document.getElementById("paymentSection")?.classList.add("hidden");
    document.getElementById("paidConfirmation")?.classList.remove("hidden");
    renderReceipt();
  } else if (status === "pending") {
    document.getElementById("paymentSection")?.classList.add("hidden");
    document.getElementById("pendingConfirmation")?.classList.remove("hidden");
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

  // Reset button to its ready state now that the profile is loaded
  const payBtnText = document.getElementById("payBtnText");
  if (payBtnText) payBtnText.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Submit for Verification';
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
  const feeClass = userProfile.feePaid ? "green" : "orange";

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

// ── Reference format detection & validation ───────────────────
// Detects the network from the reference itself — no manual selector needed.
// Patterns are not exposed to users so they cannot reverse-engineer a fake.

// Mobile money (Airtel / MTN / Zamtel): MP + 6 digits + . + 4 digits + . + 6 digits
// e.g. MP261210.1203.124868
const MOBILE_MONEY_PATTERN = /^MP\d{6}\.\d{4}\.\d{6}$/i;

// Bank / EFT references: 6–30 alphanumeric characters, hyphens and slashes allowed
const BANK_REF_PATTERN = /^[A-Z0-9\-\/]{6,30}$/i;

// Strings that are obviously not real references
const FAKE_PATTERN      = /^(.)\1+$/;                              // all same char: aaaaaa
const PLACEHOLDER_WORDS = /^(test|fake|paid|done|yes|ok|abc|123|none|null|ref|txn)$/i;

/**
 * Detects which network issued the reference and validates its format.
 * Returns { valid, network, msg }.
 */
function validateRefFormat(ref) {
  // ── Obvious fakes ────────────────────────────────────────────
  if (FAKE_PATTERN.test(ref) || PLACEHOLDER_WORDS.test(ref)) {
    return { valid: false, network: null, msg: "Invalid transaction reference. Please copy it exactly from your SMS confirmation." };
  }

  // ── Mobile money ─────────────────────────────────────────────
  if (ref.startsWith("MP")) {
    if (!MOBILE_MONEY_PATTERN.test(ref)) {
      return {
        valid:   false,
        network: "Mobile Money",
        msg:     "That doesn't look like a valid mobile money reference. It should match the format in your SMS (e.g. MP261210.1203.124868).",
      };
    }
    return { valid: true, network: "Mobile Money" };
  }

  // ── Bank / EFT ───────────────────────────────────────────────
  if (!BANK_REF_PATTERN.test(ref)) {
    return {
      valid:   false,
      network: "Bank Transfer",
      msg:     "Invalid reference format. Use only letters, numbers, hyphens or slashes (6–30 characters).",
    };
  }

  return { valid: true, network: "Bank Transfer" };
}

// ── Submit payment reference ──────────────────────────────────
async function submitPaymentReference() {
  // Guard — profile must be loaded before we can proceed
  if (!userProfile || !currentUser) {
    const errEl = document.getElementById("paymentRefErr");
    if (errEl) { errEl.textContent = "Profile not loaded yet. Please wait a moment and try again."; errEl.style.display = "block"; }
    return;
  }

  const refInput = document.getElementById("paymentRef");
  const ref      = refInput ? refInput.value.trim().toUpperCase() : "";

  // Single error element — clears on every attempt
  const errEl  = document.getElementById("paymentRefErr");
  const setErr = (msg) => {
    if (!errEl) return;
    errEl.textContent = msg;
    errEl.style.display = msg ? "block" : "none";
    if (msg) refInput?.classList.add("input-error");
    else     refInput?.classList.remove("input-error");
  };

  setErr("");

  // ── 1. Presence ──────────────────────────────────────────────
  if (!ref) {
    setErr("Please enter your transaction reference.");
    refInput?.focus();
    return;
  }

  // ── 2. Maximum length ────────────────────────────────────────
  if (ref.length > 40) {
    setErr("That reference is too long. Copy it exactly from your SMS or bank confirmation.");
    refInput?.focus();
    return;
  }

  // ── 3. Minimum length ────────────────────────────────────────
  if (ref.length < 6) {
    setErr("That reference is too short. Copy it exactly from your SMS.");
    refInput?.focus();
    return;
  }

  // ── 4. Format & network detection ────────────────────────────
  const formatCheck = validateRefFormat(ref);
  if (!formatCheck.valid) {
    setErr(formatCheck.msg);
    refInput?.focus();
    return;
  }

  const detectedNetwork = formatCheck.network;

  // ── All client-side checks passed — start loading ────────────
  const payBtn     = document.getElementById("payBtn");
  const payBtnText = document.getElementById("payBtnText");
  const payLoader  = document.getElementById("payBtnLoader");

  payBtn.disabled = true;
  payBtnText.classList.add("hidden");
  payLoader.classList.remove("hidden");

  try {
    // ── 5. Duplicate check against Firestore ─────────────────
    const dupSnap = await getDocs(
      query(collection(db, "payments"), where("reference", "==", ref))
    );

    if (!dupSnap.empty) {
      payBtn.disabled = false;
      payBtnText.classList.remove("hidden");
      payLoader.classList.add("hidden");
      setErr("This reference has already been submitted. Contact support if this is a mistake.");
      return;
    }

    // ── 6. All checks passed — write to Firestore ─────────────
    await addDoc(collection(db, "payments"), {
      userId:      currentUser.uid,
      amount:      userProfile.regFee,
      method:      detectedNetwork,
      reference:   ref,
      status:      "pending",
      submittedAt: serverTimestamp(),
      confirmedAt: null,
    });

    // Update user record — fires the real-time onSnapshot on this page
    // and on the admin dashboard simultaneously
    await updateDoc(doc(db, "users", currentUser.uid), {
      paymentStatus: "pending",
      paymentRef:    ref,
    });

    // onSnapshot handles all UI changes — no manual DOM update needed

  } catch (err) {
    payBtn.disabled = false;
    payBtnText.classList.remove("hidden");
    payLoader.classList.add("hidden");
    setErr("Something went wrong. Please check your connection and try again.");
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
// (No method tabs in current UI — network is auto-detected from reference format)

// ── Globals for inline HTML onclick ──────────────────────────
window.switchPanel            = switchPanel;
window.submitPaymentReference = submitPaymentReference;
