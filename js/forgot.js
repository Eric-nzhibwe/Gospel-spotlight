// Gospel Spotlight 2027 – Forgot Password (Firebase)
import {
  resetPassword,
  setLoading, showFieldError, clearFieldErrors, showFormError,
} from "./auth.js";

const form = document.getElementById("forgotForm");

form.addEventListener("submit", async function (e) {
  e.preventDefault();
  clearFieldErrors("emailErr");
  showFormError("formError", "");

  const email = document.getElementById("email").value.trim();

  if (!email) {
    showFieldError("emailErr", "Email is required."); return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showFieldError("emailErr", "Enter a valid email address."); return;
  }

  setLoading(true);

  try {
    await resetPassword(email);
  } catch (_) {
    // Intentionally silent — always show success for security
  } finally {
    setLoading(false);
    document.getElementById("forgotCard").classList.add("hidden");
    document.getElementById("successCard").classList.remove("hidden");
  }
});
