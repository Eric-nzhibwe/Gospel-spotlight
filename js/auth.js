// Gospel Spotlight 2027 – Auth Utility (Firebase)
import { auth, db } from "./firebase.js";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  onAuthStateChanged,
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-auth.js";
import {
  doc,
  setDoc,
  getDoc,
  updateDoc,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/11.0.0/firebase-firestore.js";

// ── Shared UI helpers ──────────────────────────────────────────

export function togglePw(inputId, iconId) {
  const input = document.getElementById(inputId);
  const icon  = document.getElementById(iconId);
  if (!input || !icon) return;
  input.type     = input.type === "password" ? "text" : "password";
  icon.className = input.type === "password" ? "fa-solid fa-eye" : "fa-solid fa-eye-slash";
}

export function setLoading(isLoading) {
  const btn    = document.getElementById("submitBtn");
  const text   = document.getElementById("btnText");
  const loader = document.getElementById("btnLoader");
  if (!btn) return;
  btn.disabled = isLoading;
  text?.classList.toggle("hidden", isLoading);
  loader?.classList.toggle("hidden", !isLoading);
}

export function showFieldError(id, msg) {
  const el = document.getElementById(id);
  if (el) { el.textContent = msg; el.style.display = msg ? "block" : "none"; }
}

export function clearFieldErrors(...ids) {
  ids.forEach(id => showFieldError(id, ""));
}

export function showFormError(id, msg) {
  const el = document.getElementById(id);
  if (el) { el.textContent = msg; el.style.display = msg ? "block" : "none"; }
}

// ── Auth actions ───────────────────────────────────────────────

/**
 * Register a new user with Firebase Auth and create their Firestore profile.
 */
export async function registerUser({
  firstName, lastName, stageName, email, phone,
  province, password, entryType, groupName, groupSize, regFee,
}) {
  const credential = await createUserWithEmailAndPassword(auth, email, password);
  const uid = credential.user.uid;

  await setDoc(doc(db, "users", uid), {
    firstName,
    lastName,
    stageName:  stageName  || "",
    email,
    phone,
    province,
    entryType:  entryType  || "individual",
    groupName:  groupName  || "",
    groupSize:  groupSize  || 1,
    regFee:     regFee     || 250,
    feePaid:    false,
    paymentStatus: "none",   // none | pending | confirmed
    createdAt:  serverTimestamp(),
  });

  return credential.user;
}

/**
 * Sign in an existing user.
 */
export async function loginUser(email, password) {
  const credential = await signInWithEmailAndPassword(auth, email, password);
  return credential.user;
}

/**
 * Sign out the current user.
 */
export async function logoutUser() {
  await signOut(auth);
}

/**
 * Send a password reset email.
 */
export async function resetPassword(email) {
  await sendPasswordResetEmail(auth, email);
}

/**
 * Fetch the Firestore profile for a given uid.
 */
export async function getUserProfile(uid) {
  const snap = await getDoc(doc(db, "users", uid));
  return snap.exists() ? { uid, ...snap.data() } : null;
}

/**
 * Redirect to login if not authenticated.
 * Usage: await requireAuth();
 */
export function requireAuth(redirectPath = "../pages/login.html") {
  return new Promise((resolve) => {
    onAuthStateChanged(auth, (user) => {
      if (!user) {
        window.location.href = redirectPath;
      } else {
        resolve(user);
      }
    });
  });
}

/**
 * Redirect to dashboard if already logged in.
 * Usage: await requireGuest();
 */
export function requireGuest(redirectPath = "dashboard.html") {
  return new Promise((resolve) => {
    onAuthStateChanged(auth, (user) => {
      if (user) {
        window.location.href = redirectPath;
      } else {
        resolve();
      }
    });
  });
}

export { auth, db, doc, updateDoc, serverTimestamp, onAuthStateChanged };
