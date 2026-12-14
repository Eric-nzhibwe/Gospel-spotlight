// Gospel Spotlight 2027 – Contestant Dashboard (Firebase real-time)
import {
  db,
  requireAuth, logoutUser,
  doc, updateDoc, serverTimestamp,
  getUserProfile,
} from "./auth.js";
import {
  collection,
  addDoc,
  getDocs,
  onSnapshot,
  query,
  where,
  orderBy,
  setDoc,
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

// ── State ─────────────────────────────────────────────────────
let currentUser  = null;
let userProfile  = null;
let unsubProfile = null;
let unsubPayment = null;

// ── Boot ──────────────────────────────────────────────────────
(async () => {
  currentUser = await requireAuth("login.html");

  // Show initials immediately from Auth display name or email
  // while we wait for the Firestore snapshot — eliminates the blank avatar flash
  renderEarlyAvatar(currentUser);

  startListeners(currentUser.uid);
})();

// ── Early avatar render (Auth-only, no Firestore needed) ──────
function renderEarlyAvatar(user) {
  const avatar = document.getElementById("topbarAvatar");
  const name   = document.getElementById("topbarName");
  if (!avatar) return;

  // Try display name first, then fall back to email prefix
  let initials = "?";
  if (user.displayName) {
    const parts = user.displayName.trim().split(/\s+/);
    initials = parts.length >= 2
      ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
      : parts[0][0].toUpperCase();
  } else if (user.email) {
    initials = user.email[0].toUpperCase();
  }

  avatar.textContent        = initials;
  avatar.dataset.earlyRender = "true";
  if (name) name.textContent = user.displayName || user.email.split("@")[0];
}

// ── Real-time listeners ───────────────────────────────────────
function startListeners(uid) {

  // 1. User profile — fires immediately and on every admin update
  unsubProfile = onSnapshot(
    doc(db, "users", uid),
    async (snap) => {
      if (!snap.exists()) {
        // Profile missing — Auth succeeded but Firestore write failed during signup.
        // Re-create a minimal profile so the dashboard doesn't stay broken.
        console.warn("Profile document missing — attempting to recover.");
        await recoverMissingProfile(uid);
        return;
      }
      userProfile = { uid, ...snap.data() };
      // Expose to features.js via window namespace
      window.__gsSession = userProfile;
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

// ── Profile recovery ──────────────────────────────────────────
// Called when onSnapshot returns a non-existent document.
// Writes a minimal profile from Auth data so the user isn't stuck.
async function recoverMissingProfile(uid) {
  try {
    const user     = currentUser;
    const nameParts = (user.displayName || "").trim().split(/\s+/);
    const firstName = nameParts[0] || user.email.split("@")[0];
    const lastName  = nameParts[1] || "";

    await setDoc(doc(db, "users", uid), {
      firstName,
      lastName,
      stageName:     "",
      email:         user.email,
      phone:         "",
      province:      "",
      entryType:     "individual",
      groupName:     "",
      groupSize:     1,
      regFee:        250,
      feePaid:       false,
      paymentStatus: "none",
      createdAt:     serverTimestamp(),
      recoveredAt:   serverTimestamp(),   // flag so admin can spot recovered accounts
    });
    // onSnapshot will re-fire automatically after the write
  } catch (err) {
    console.error("Profile recovery failed:", err);
    // Show a soft warning in the topbar so the user knows to contact support
    const name = document.getElementById("topbarName");
    if (name) name.textContent = "Profile error — please contact support";
  }
}

// ── Top bar ───────────────────────────────────────────────────
function initTopBar() {
  const initials = (userProfile.firstName[0] + userProfile.lastName[0]).toUpperCase();
  const avatar   = document.getElementById("topbarAvatar");
  const nameEl   = document.getElementById("topbarName");

  avatar.textContent = initials;
  // Remove early-render flag now that we have real Firestore data
  delete avatar.dataset.earlyRender;

  // Tooltip shows full registered name on hover
  const fullName = userProfile.stageName
    ? `${userProfile.firstName} ${userProfile.lastName} · "${userProfile.stageName}"`
    : `${userProfile.firstName} ${userProfile.lastName}`;
  avatar.title = fullName;
  avatar.setAttribute("aria-label", `Logged in as ${fullName}`);

  nameEl.textContent = userProfile.stageName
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

  // ── Firestore fields ─────────────────────────────────────────
  const feeStatus = userProfile.feePaid ? "Paid ✓"
    : userProfile.paymentStatus === "pending" ? "Under Review" : "Pending";
  const feeClass = userProfile.feePaid ? "green" : "orange";

  // ── Firebase Auth fields ─────────────────────────────────────
  const uid          = currentUser.uid;
  const emailVerified = currentUser.emailVerified
    ? `<span class="green">Verified ✓</span>`
    : `<span class="orange">Not verified</span>`;
  const createdAt    = currentUser.metadata?.creationTime
    ? new Date(currentUser.metadata.creationTime).toLocaleString()
    : "—";
  const lastSignIn   = currentUser.metadata?.lastSignInTime
    ? new Date(currentUser.metadata.lastSignInTime).toLocaleString()
    : "—";

  card.innerHTML = `
    <div class="profile-avatar">${(userProfile.firstName[0] + userProfile.lastName[0]).toUpperCase()}</div>

    <div class="profile-fields">
      <p class="profile-section-label"><i class="fa-solid fa-id-card"></i> Registration Details</p>
      <div class="profile-row"><span>Full Name</span><strong>${userProfile.firstName} ${userProfile.lastName}</strong></div>
      ${userProfile.stageName ? `<div class="profile-row"><span>Stage Name</span><strong>${userProfile.stageName}</strong></div>` : ""}
      <div class="profile-row"><span>Email</span><strong>${userProfile.email}</strong></div>
      <div class="profile-row"><span>Phone</span><strong>${userProfile.phone}</strong></div>
      <div class="profile-row"><span>Province</span><strong>${userProfile.province}</strong></div>
      <div class="profile-row"><span>Entry Type</span><strong>${userProfile.entryType === "group" ? `Group — ${userProfile.groupName}` : "Individual"}</strong></div>
      <div class="profile-row"><span>Registration Fee</span><strong>K${userProfile.regFee}</strong></div>
      <div class="profile-row"><span>Fee Status</span><strong class="${feeClass}">${feeStatus}</strong></div>

      <p class="profile-section-label" style="margin-top:18px;"><i class="fa-solid fa-shield-halved"></i> Account Identity</p>
      <div class="profile-row"><span>User ID (UID)</span><strong class="uid-text">${uid}</strong></div>
      <div class="profile-row"><span>Email Verified</span><strong>${emailVerified}</strong></div>
      <div class="profile-row"><span>Account Created</span><strong>${createdAt}</strong></div>
      <div class="profile-row"><span>Last Sign-In</span><strong>${lastSignIn}</strong></div>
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

// Mobile money: PP + 6 digits (YYMMDD) + . + 4 digits (HHMM) + . + 1 letter + 5 digits
// e.g. PP261214.1442.X04640  (format kept internal — not shown to users)
const MOBILE_MONEY_PATTERN = /^PP(\d{2})(\d{2})(\d{2})\.(\d{2})(\d{2})\.[A-Z]\d{5}$/i;

// Bank / EFT references: 6–40 alphanumeric characters, hyphens and slashes allowed
const BANK_REF_PATTERN = /^[A-Z0-9\-\/]{6,40}$/i;

// Strings that are obviously not real references
const FAKE_PATTERN        = /^(.)\1+$/;                // all same char: aaaaaa
const PLACEHOLDER_WORDS   = /^(test|fake|paid|done|yes|ok|abc|none|null|ref|txn)$/i; // exact word only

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
  if (ref.toUpperCase().startsWith("PP")) {
    const match = MOBILE_MONEY_PATTERN.exec(ref);
    if (!match) {
      return {
        valid:   false,
        network: "Mobile Money",
        msg:     "That doesn't look like a valid mobile money reference. Please copy it exactly from your SMS confirmation.",
      };
    }

    // Lightweight date/time sanity — catch impossible values like month 99
    const [, yy, mm, dd, hh, min] = match.map((v, i) => i === 0 ? v : Number(v));
    const monthOk  = mm  >= 1  && mm  <= 12;
    const dayOk    = dd  >= 1  && dd  <= 31;
    const hourOk   = hh  >= 0  && hh  <= 23;
    const minuteOk = min >= 0  && min <= 59;

    if (!monthOk || !dayOk || !hourOk || !minuteOk) {
      return {
        valid:   false,
        network: "Mobile Money",
        msg:     "That doesn't look like a valid mobile money reference. Please copy it exactly from your SMS confirmation.",
      };
    }

    return { valid: true, network: "Mobile Money" };
  }

  // ── Bank / EFT ───────────────────────────────────────────────
  if (!BANK_REF_PATTERN.test(ref)) {
    return {
      valid:   false,
      network: "Bank Transfer",
      msg:     "Invalid reference format. Use only letters, numbers, hyphens or slashes (6–40 characters).",
    };
  }

  return { valid: true, network: "Bank Transfer" };
}

// ── Submit payment reference ──────────────────────────────────
async function submitPaymentReference() {
  const refInput = document.getElementById("paymentRef");
  const errEl    = document.getElementById("paymentRefErr");

  const setErr = (msg) => {
    if (!errEl) return;
    errEl.textContent   = msg;
    errEl.style.display = msg ? "block" : "none";
    if (msg) refInput?.classList.add("input-error");
    else     refInput?.classList.remove("input-error");
  };

  setErr("");

  // Guard — if the onSnapshot hasn't fired yet, fetch the profile directly
  if (!userProfile || !currentUser) {
    let waited = 0;
    await new Promise((resolve) => {
      const check = setInterval(() => {
        waited += 100;
        if (userProfile && currentUser) { clearInterval(check); resolve(); }
        else if (waited >= 2000)        { clearInterval(check); resolve(); }
      }, 100);
    });
  }

  // Still missing — do a direct one-shot Firestore fetch as fallback
  if (!userProfile && currentUser) {
    userProfile = await getUserProfile(currentUser.uid);
    if (userProfile) window.__gsSession = userProfile;
  }

  if (!userProfile || !currentUser) {
    setErr("Could not load your profile. Please refresh the page and try again.");
    return;
  }

  const ref = refInput ? refInput.value.trim().toUpperCase() : "";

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
