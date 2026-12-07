// Gospel Spotlight 2027 – Login Page Logic (Firebase)
import {
  requireGuest, loginUser,
  togglePw, setLoading,
  showFieldError, clearFieldErrors, showFormError,
} from "./auth.js";

requireGuest();

const form = document.getElementById("loginForm");

function validate() {
  let valid = true;
  clearFieldErrors("emailErr", "passwordErr");
  showFormError("formError", "");

  const email    = document.getElementById("email").value.trim();
  const password = document.getElementById("password").value;

  if (!email) {
    showFieldError("emailErr", "Email is required."); valid = false;
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showFieldError("emailErr", "Enter a valid email address."); valid = false;
  }

  if (!password) { showFieldError("passwordErr", "Password is required."); valid = false; }

  return valid;
}

form.addEventListener("submit", async function (e) {
  e.preventDefault();
  if (!validate()) return;

  setLoading(true);

  try {
    await loginUser(
      document.getElementById("email").value.trim(),
      document.getElementById("password").value,
    );
    window.location.href = "dashboard.html";

  } catch (err) {
    setLoading(false);
    const messages = {
      "auth/user-not-found":   "No account found with that email.",
      "auth/wrong-password":   "Incorrect password. Please try again.",
      "auth/invalid-email":    "Enter a valid email address.",
      "auth/too-many-requests":"Too many attempts. Please try again later.",
      "auth/invalid-credential": "Incorrect email or password.",
    };
    showFormError("formError", messages[err.code] || "Sign in failed. Please try again.");
  }
});

window.togglePw = togglePw;
