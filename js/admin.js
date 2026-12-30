// Gospel Spotlight 2027 – Admin Dashboard (Firebase real-time)
import { auth, db } from "./firebase.js";
import {
  onAuthStateChanged,
  signOut,
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-auth.js";
import {
  collection,
  doc,
  onSnapshot,
  updateDoc,
  query,
  orderBy,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";
import { initEmailJS, sendConfirmationEmail } from "./emailjs-config.js";

// ── State ─────────────────────────────────────────────────────
let allContestants = [];
let allPayments    = [];
let unsubUsers     = null;
let unsubPayments  = null;

// ── Boot — show dashboard immediately, track who is logged in ─
onAuthStateChanged(auth, (user) => {
  if (user) {
    document.getElementById("adminUserEmail").textContent = user.email;
  }
});

// Wait for DOM then start listeners
document.addEventListener("DOMContentLoaded", () => {
  initEmailJS();
  startListeners();
});

// ── Real-time Firestore listeners ─────────────────────────────
function startListeners() {
  const liveDot = document.getElementById("adminLiveDot");

  // 1. All users — live
  unsubUsers = onSnapshot(
    query(collection(db, "users"), orderBy("createdAt", "desc")),
    (snap) => {
      allContestants = snap.docs.map(d => ({ uid: d.id, ...d.data() }));
      if (liveDot) liveDot.classList.add("connected");
      refreshStats();
      renderContestants();
    },
    (err) => {
      console.error("Users listener:", err);
      if (liveDot) liveDot.classList.remove("connected");
    }
  );

  // 2. All payments — live
  unsubPayments = onSnapshot(
    query(collection(db, "payments"), orderBy("submittedAt", "desc")),
    (snap) => {
      allPayments = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      refreshStats();
      renderPendingTable("overviewPendingBody",  allPayments.filter(p => p.status === "pending"), true);
      renderPendingTable("pendingPaymentsBody",  allPayments.filter(p => p.status === "pending"), false);
      renderConfirmedTable();
      updatePendingBadge();
    },
    (err) => console.error("Payments listener:", err)
  );
}

// ── Stats ─────────────────────────────────────────────────────
function refreshStats() {
  const total     = allContestants.length;
  const confirmed = allContestants.filter(u => u.feePaid).length;
  const pending   = allPayments.filter(p => p.status === "pending").length;
  const revenue   = allContestants
    .filter(u => u.feePaid)
    .reduce((sum, u) => sum + (u.regFee || 250), 0);

  setText("statTotal",     total);
  setText("statConfirmed", confirmed);
  setText("statPending",   pending);
  setText("statRevenue",   `K${revenue.toLocaleString()}`);
}

function updatePendingBadge() {
  const count = allPayments.filter(p => p.status === "pending").length;
  const badge = document.getElementById("pendingBadge");
  if (badge) {
    badge.textContent    = count;
    badge.style.display  = count > 0 ? "inline-flex" : "none";
  }
}

// ── Render: pending payments ───────────────────────────────────
function renderPendingTable(tbodyId, payments, compact) {
  const tbody = document.getElementById(tbodyId);
  if (!tbody) return;

  if (payments.length === 0) {
    tbody.innerHTML = `<tr><td colspan="${compact ? 7 : 8}" class="admin-empty">
      <i class="fa-solid fa-circle-check" style="color:var(--green)"></i> No pending payments
    </td></tr>`;
    return;
  }

  tbody.innerHTML = payments.map(p => {
    const user        = allContestants.find(u => u.uid === p.userId) || {};
    const name        = user.firstName ? `${user.firstName} ${user.lastName}` : "Unknown";
    const province    = user.province  || "—";
    const entry       = user.entryType === "group"
      ? `<span class="entry-tag group"><i class="fa-solid fa-users"></i> Group</span>`
      : `<span class="entry-tag individual"><i class="fa-solid fa-user"></i> Individual</span>`;
    const date        = p.submittedAt?.toDate
      ? p.submittedAt.toDate().toLocaleString("en-ZM", { dateStyle: "medium", timeStyle: "short" })
      : "—";
    const expectedAmt = user.regFee || (user.entryType === "group" ? 450 : 250);
    const submittedAmt = Number(p.amount) || 250;
    const amountMatch  = submittedAmt === expectedAmt;
    const amountCell   = amountMatch
      ? `<strong class="amount-ok">K${submittedAmt}</strong>`
      : `<span class="amount-mismatch" title="Submitted K${submittedAmt} but profile expects K${expectedAmt}">
           <i class="fa-solid fa-triangle-exclamation"></i> K${submittedAmt} <small>(expected K${expectedAmt})</small>
         </span>`;
    const entryCell = compact ? "" : `<td>${entry}</td>`;

    return `<tr class="${!amountMatch ? 'row-warning' : ''}" data-pay-id="${p.id}">
      <td>
        <div class="ac-name">${name}</div>
        <div class="ac-email">${user.email || ""}</div>
      </td>
      ${entryCell}
      <td>${province}</td>
      <td>${amountCell}</td>
      <td>${p.method || "Airtel Money"}</td>
      <td>
        <code class="ref-code">${p.reference || "—"}</code>
        <div class="ref-verify-hint">
          <i class="fa-solid fa-magnifying-glass"></i>
          Verify <strong>K${expectedAmt}</strong> from this TID on Airtel
        </div>
      </td>
      <td class="ac-date">${date}</td>
      <td>
        <div class="admin-action-btns">
          <button class="admin-btn-sm confirm" data-action="confirm" data-pay-id="${p.id}">
            <i class="fa-solid fa-check"></i> Confirm
          </button>
          <button class="admin-btn-sm reject"  data-action="reject"  data-pay-id="${p.id}">
            <i class="fa-solid fa-xmark"></i> Reject
          </button>
        </div>
      </td>
    </tr>`;
  }).join("");
}

// ── Render: confirmed payments ─────────────────────────────────
function renderConfirmedTable() {
  const tbody = document.getElementById("confirmedPaymentsBody");
  if (!tbody) return;
  const confirmed = allPayments.filter(p => p.status === "confirmed");

  if (confirmed.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" class="admin-empty">No confirmed payments yet.</td></tr>`;
    return;
  }

  tbody.innerHTML = confirmed.map(p => {
    const user  = allContestants.find(u => u.uid === p.userId) || {};
    const name  = user.firstName ? `${user.firstName} ${user.lastName}` : "Unknown";
    const entry = user.entryType === "group" ? `Group (${user.groupName || ""})` : "Individual";
    const date  = p.confirmedAt?.toDate
      ? p.confirmedAt.toDate().toLocaleString("en-ZM", { dateStyle: "medium", timeStyle: "short" })
      : "—";

    // Silently backfill old receipts that are missing fields
    backfillReceiptIfNeeded(p, user);

    return `<tr>
      <td><div class="ac-name">${name}</div><div class="ac-email">${user.email || ""}</div></td>
      <td>${entry}</td>
      <td>${user.province || "—"}</td>
      <td><strong>K${p.amount || 250}</strong></td>
      <td>${p.method || "Airtel Money"}</td>
      <td><code class="ref-code">${p.reference || "—"}</code></td>
      <td class="ac-date">${date}</td>
    </tr>`;
  }).join("");
}

// ── Backfill old receipts missing the new fields ───────────────
// Runs silently when confirmed payments are rendered — patches once then stops.
async function backfillReceiptIfNeeded(payment, user) {
  if (!user.uid || !user.receipt) return;
  const r = user.receipt;

  // Only patch if key fields are missing
  const needsPatch = !r.contestantName || !r.entryLabel || !r.method || !r.province;
  if (!needsPatch) return;

  // Migrate old GSC-2027-... receipt IDs to GS- format
  const oldId   = r.id || "";
  const newId   = oldId.startsWith("GS-") ? oldId
    : oldId.replace(/^GSC-2027-/, "GS-");

  try {
    await updateDoc(doc(db, "users", user.uid), {
      receipt: {
        ...r,
        id:             newId,
        contestantName: r.contestantName || `${user.firstName} ${user.lastName}`,
        entryType:      r.entryType      || user.entryType || "individual",
        entryLabel:     r.entryLabel     || (user.entryType === "group" ? `Group — ${user.groupName || ""}` : "Individual"),
        groupName:      r.groupName      || user.groupName  || "",
        province:       r.province       || user.province   || "",
        stageName:      r.stageName      || user.stageName  || "",
        method:         r.method?.trim() || "Airtel Money",
        amount:         (r.amount && Number(r.amount) > 0) ? r.amount : (user.regFee || 250),
      },
    });
  } catch (err) {
    console.warn("Receipt backfill skipped:", err.code);
  }
}

// ── Render: all contestants ────────────────────────────────────
function renderContestants(list) {
  const tbody = document.getElementById("contestantsBody");
  if (!tbody) return;
  const data = list || allContestants;

  if (data.length === 0) {
    tbody.innerHTML = `<tr><td colspan="9" class="admin-empty">No contestants registered yet.</td></tr>`;
    return;
  }

  tbody.innerHTML = data.map(u => {
    const statusClass = u.feePaid ? "status-confirmed"
      : u.paymentStatus === "pending" ? "status-pending" : "status-none";
    const statusText  = u.feePaid ? "Confirmed"
      : u.paymentStatus === "pending" ? "Under Review" : "Unpaid";
    const date = u.createdAt?.toDate
      ? u.createdAt.toDate().toLocaleDateString("en-ZM", { dateStyle: "medium" })
      : "—";

    return `<tr>
      <td><div class="ac-name">${u.firstName} ${u.lastName}</div></td>
      <td>${u.stageName || "—"}</td>
      <td><div class="ac-email">${u.email}</div></td>
      <td>${u.phone || "—"}</td>
      <td>${u.province || "—"}</td>
      <td>${u.entryType === "group" ? "Group" : "Individual"}</td>
      <td><strong>K${u.regFee || 250}</strong></td>
      <td><span class="admin-status-badge ${statusClass}">${statusText}</span></td>
      <td class="ac-date">${date}</td>
    </tr>`;
  }).join("");
}

// ── Filter contestants ─────────────────────────────────────────
window.filterContestants = function () {
  const q        = document.getElementById("contestantSearch").value.toLowerCase();
  const province = document.getElementById("contestantProvince").value;
  const status   = document.getElementById("contestantStatus").value;

  const filtered = allContestants.filter(u => {
    const nameMatch     = !q || `${u.firstName} ${u.lastName} ${u.email} ${u.province}`.toLowerCase().includes(q);
    const provinceMatch = !province || u.province === province;
    const statusMatch   = !status
      || (status === "confirmed" && u.feePaid)
      || (status === "pending"   && !u.feePaid && u.paymentStatus === "pending")
      || (status === "none"      && !u.feePaid && (!u.paymentStatus || u.paymentStatus === "none"));
    return nameMatch && provinceMatch && statusMatch;
  });

  renderContestants(filtered);
};

// ── Confirm / Reject — delegated click handler ────────────────
// Buttons only carry data-pay-id; full objects are looked up from memory.
// This avoids all string-escaping issues with onclick attributes.
let pendingAction = null;

document.querySelector(".admin-content").addEventListener("click", e => {
  const btn = e.target.closest("[data-action]");
  if (!btn) return;
  const payment = allPayments.find(p => p.id === btn.dataset.payId);
  if (!payment) return;
  const user = allContestants.find(u => u.uid === payment.userId) || {};
  if (btn.dataset.action === "confirm") openConfirmModal(payment, user);
  if (btn.dataset.action === "reject")  openRejectModal(payment, user);
});

function openConfirmModal(payment, user) {
  const name         = user.firstName ? `${user.firstName} ${user.lastName}` : "Unknown";
  const entryLabel   = user.entryType === "group" ? `Group — ${user.groupName || ""}` : "Individual";
  const expectedAmt  = user.regFee || (user.entryType === "group" ? 450 : 250);
  const submittedAmt = Number(payment.amount) || 250;
  const method       = payment.method || "Airtel Money";
  const amountMatch  = submittedAmt === expectedAmt;
  const amountDisplay = amountMatch
    ? `K${submittedAmt}`
    : `K${submittedAmt} <span class="modal-warn">(profile expects K${expectedAmt})</span>`;

  document.getElementById("confirmModalDetail").innerHTML = `
    <div class="modal-detail-row"><span>Contestant</span><strong>${name}</strong></div>
    <div class="modal-detail-row"><span>Entry Type</span><strong>${entryLabel}</strong></div>
    <div class="modal-detail-row"><span>Expected Amount</span><strong>K${expectedAmt}</strong></div>
    <div class="modal-detail-row"><span>Submitted Amount</span><strong>${amountDisplay}</strong></div>
    <div class="modal-detail-row"><span>Airtel TID</span><code class="ref-code">${payment.reference || "—"}</code></div>
    <div class="modal-detail-row"><span>Method</span><strong>${method}</strong></div>
    <div class="modal-verify-note">
      <i class="fa-solid fa-lightbulb"></i>
      Open your Airtel Money statement, find TID <strong>${payment.reference}</strong>
      and confirm it shows <strong>K${expectedAmt}</strong> before proceeding.
    </div>
  `;
  pendingAction = {
    type: "confirm",
    paymentId:   payment.id,
    userId:      payment.userId,
    reference:   payment.reference,
    amount:      submittedAmt,
    expectedAmt,
    method,
    userName:    name,
    entryType:   user.entryType   || "individual",
    entryLabel,
    groupName:   user.groupName   || "",
    province:    user.province    || "",
    stageName:   user.stageName   || "",
  };
  document.getElementById("confirmModal").classList.remove("hidden");
}

function openRejectModal(payment, user) {
  const name        = user.firstName ? `${user.firstName} ${user.lastName}` : "Unknown";
  const entryLabel  = user.entryType === "group" ? `Group — ${user.groupName || ""}` : "Individual";
  const expectedAmt = user.regFee || (user.entryType === "group" ? 450 : 250);

  document.getElementById("rejectModalDetail").innerHTML = `
    <div class="modal-detail-row"><span>Contestant</span><strong>${name}</strong></div>
    <div class="modal-detail-row"><span>Entry Type</span><strong>${entryLabel}</strong></div>
    <div class="modal-detail-row"><span>Expected Amount</span><strong>K${expectedAmt}</strong></div>
    <div class="modal-detail-row"><span>Airtel TID</span><code class="ref-code">${payment.reference || "—"}</code></div>
  `;
  pendingAction = { type: "reject", paymentId: payment.id, userId: payment.userId };
  document.getElementById("rejectModal").classList.remove("hidden");
}

document.getElementById("confirmModalBtn").addEventListener("click", async () => {
  if (!pendingAction || pendingAction.type !== "confirm") return;
  const { paymentId, userId, reference, amount, expectedAmt, method,
          userName, entryType, entryLabel, groupName, province, stageName } = pendingAction;
  closeModal();

  try {
    const now       = new Date();
    const hhmm      = String(now.getHours()).padStart(2,"0") + String(now.getMinutes()).padStart(2,"0");
    const suffix    = paymentId.slice(-4).toUpperCase();
    const receiptNo = `GS-${hhmm}-${suffix}`;

    await updateDoc(doc(db, "payments", paymentId), {
      status:      "confirmed",
      confirmedAt: serverTimestamp(),
      receiptNo,
    });
    await updateDoc(doc(db, "users", userId), {
      feePaid:       true,
      paymentStatus: "confirmed",
      receipt: {
        id:         receiptNo,
        reference,
        amount:     Number(expectedAmt),   // always store the expected (registered) amount
        method,
        date:       now.toISOString(),
        entryType,
        entryLabel,
        groupName,
        province,
        stageName,
        contestantName: userName,
      },
    });
    showToast("✓ Payment confirmed. Contestant dashboard updated.", "success");

    // ── Send confirmation email to contestant ─────────────────
    const user = allContestants.find(u => u.uid === userId) || {};
    if (user.email) {
      const confirmedDate = new Date().toLocaleString("en-ZM", {
        dateStyle: "long", timeStyle: "short",
      });
      const sent = await sendConfirmationEmail({
        toEmail:       user.email,
        toName:        user.firstName || "Contestant",
        receiptNo,
        entryLabel:    pendingAction.entryLabel || "Individual",
        amount:        Number(expectedAmt),
        tid:           reference,
        confirmedDate,
      });
      if (sent) {
        showToast("✓ Confirmed & confirmation email sent.", "success");
      } else {
        showToast("✓ Confirmed. Email not sent — check EmailJS config.", "success");
      }
    }
  } catch (err) {
    showToast("Error confirming payment. Try again.", "error");
    console.error(err);
  }
});

document.getElementById("rejectModalBtn").addEventListener("click", async () => {
  if (!pendingAction || pendingAction.type !== "reject") return;
  const { paymentId, userId } = pendingAction;
  closeModal();

  try {
    await updateDoc(doc(db, "payments", paymentId), { status: "rejected" });
    await updateDoc(doc(db, "users", userId), {
      paymentStatus: "none",
      paymentRef:    null,
    });
    showToast("Payment rejected. Contestant can resubmit.", "error");
  } catch (err) {
    showToast("Error rejecting payment. Try again.", "error");
    console.error(err);
  }
});

// ── Modal helpers ──────────────────────────────────────────────
window.closeModal = function () {
  document.getElementById("confirmModal").classList.add("hidden");
  document.getElementById("rejectModal").classList.add("hidden");
  pendingAction = null;
};

document.querySelectorAll(".admin-modal-overlay").forEach(el => {
  el.addEventListener("click", e => { if (e.target === el) closeModal(); });
});

// ── Toast ──────────────────────────────────────────────────────
function showToast(msg, type = "success") {
  const toast = document.getElementById("adminToast");
  toast.textContent = msg;
  toast.className   = `admin-toast ${type}`;
  toast.classList.remove("hidden");
  setTimeout(() => toast.classList.add("hidden"), 3500);
}

// ── Panel navigation ───────────────────────────────────────────
const panelTitles = {
  overview:    "Dashboard",
  pending:     "Pending Payments",
  confirmed:   "Confirmed Payments",
  contestants: "All Contestants",
};

function switchPanel(name) {
  document.querySelectorAll(".admin-panel").forEach(p    => p.classList.remove("active"));
  document.querySelectorAll(".admin-nav-item").forEach(n => n.classList.remove("active"));
  document.getElementById("panel-" + name)?.classList.add("active");
  document.querySelector(`[data-panel="${name}"]`)?.classList.add("active");
  document.getElementById("topbarPanelTitle").textContent = panelTitles[name] || name;
  closeSidebar();
}

document.querySelectorAll(".admin-nav-item").forEach(item => {
  item.addEventListener("click", e => { e.preventDefault(); switchPanel(item.dataset.panel); });
});

// ── Sidebar ────────────────────────────────────────────────────
function openSidebar()  {
  document.getElementById("adminSidebar").classList.add("open");
  document.getElementById("adminBackdrop").classList.add("show");
}
function closeSidebar() {
  document.getElementById("adminSidebar").classList.remove("open");
  document.getElementById("adminBackdrop").classList.remove("show");
}

document.getElementById("adminMenuToggle").addEventListener("click",   openSidebar);
document.getElementById("adminSidebarClose").addEventListener("click", closeSidebar);
document.getElementById("adminBackdrop").addEventListener("click",     closeSidebar);

// ── Sign out ───────────────────────────────────────────────────
document.getElementById("adminSignOutBtn").addEventListener("click", async () => {
  if (unsubUsers)    unsubUsers();
  if (unsubPayments) unsubPayments();
  await signOut(auth);
  window.location.href = "login.html";
});

// ── Utility ────────────────────────────────────────────────────
function setText(id, val) {
  const el = document.getElementById(id);
  if (el) el.textContent = val;
}
