// Gospel Spotlight 2027 – Signup Page Logic (Firebase)
import {
  requireGuest, registerUser, getUserProfile,
  togglePw, setLoading,
  showFieldError, clearFieldErrors, showFormError,
} from "./auth.js";

// Redirect to dashboard if already logged in
requireGuest();

const form = document.getElementById("signupForm");

// ── Pre-select entry type from URL param ──────────────────────
(function () {
  const params = new URLSearchParams(window.location.search);
  const type   = params.get("type") || sessionStorage.getItem("gs_entry_type") || "individual";
  const radio  = document.querySelector(`input[name="entryType"][value="${type}"]`);
  if (radio) radio.checked = true;
  toggleGroupFields(type === "group");
})();

document.querySelectorAll('input[name="entryType"]').forEach(radio => {
  radio.addEventListener("change", function () {
    toggleGroupFields(this.value === "group");
    sessionStorage.setItem("gs_entry_type", this.value);
  });
});

function toggleGroupFields(show) {
  document.getElementById("groupNameField").classList.toggle("hidden", !show);
  document.getElementById("groupSizeField").classList.toggle("hidden", !show);
}

function getEntryType() {
  return document.querySelector('input[name="entryType"]:checked')?.value || "individual";
}

// ── Password strength meter ───────────────────────────────────
document.getElementById("password").addEventListener("input", function () {
  const val  = this.value;
  const bar  = document.getElementById("pwBar");
  const lbl  = document.getElementById("pwLabel");
  let strength = 0;
  if (val.length >= 8)           strength++;
  if (/[A-Z]/.test(val))         strength++;
  if (/[0-9]/.test(val))         strength++;
  if (/[^A-Za-z0-9]/.test(val)) strength++;

  const levels = ["", "Weak", "Fair", "Good", "Strong"];
  const colors = ["", "#e74c3c", "#e67e22", "#f1c40f", "#27ae60"];
  const widths = ["0%", "25%", "50%", "75%", "100%"];

  bar.style.width           = widths[strength];
  bar.style.backgroundColor = colors[strength];
  lbl.textContent           = strength > 0 ? levels[strength] : "";
  lbl.style.color           = colors[strength];
});

// ── Validation ────────────────────────────────────────────────
function validate() {
  let valid = true;
  clearFieldErrors(
    "firstNameErr", "lastNameErr", "emailErr",
    "phoneErr", "provinceErr", "passwordErr", "confirmPasswordErr", "termsErr",
    "groupNameErr", "groupSizeErr"
  );
  showFormError("formError", "");

  const entryType = getEntryType();
  const firstName = document.getElementById("firstName").value.trim();
  const lastName  = document.getElementById("lastName").value.trim();
  const email     = document.getElementById("email").value.trim();
  const phone     = document.getElementById("phone").value.trim();
  const province  = document.getElementById("province").value;
  const password  = document.getElementById("password").value;
  const confirm   = document.getElementById("confirmPassword").value;
  const terms     = document.getElementById("terms").checked;

  if (!firstName) { showFieldError("firstNameErr", "First name is required."); valid = false; }
  if (!lastName)  { showFieldError("lastNameErr",  "Last name is required.");  valid = false; }

  if (!email) {
    showFieldError("emailErr", "Email is required."); valid = false;
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showFieldError("emailErr", "Enter a valid email address."); valid = false;
  }

  if (!phone) {
    showFieldError("phoneErr", "Phone number is required."); valid = false;
  } else if (!/^[\+\d\s\-()]{7,15}$/.test(phone)) {
    showFieldError("phoneErr", "Enter a valid Zambian phone number."); valid = false;
  }

  if (!province) { showFieldError("provinceErr", "Please select your province."); valid = false; }

  if (!password) {
    showFieldError("passwordErr", "Password is required."); valid = false;
  } else if (password.length < 8) {
    showFieldError("passwordErr", "Password must be at least 8 characters."); valid = false;
  }

  if (!confirm) {
    showFieldError("confirmPasswordErr", "Please confirm your password."); valid = false;
  } else if (password !== confirm) {
    showFieldError("confirmPasswordErr", "Passwords do not match."); valid = false;
  }

  if (!terms) { showFieldError("termsErr", "You must agree to the Terms & Conditions."); valid = false; }

  if (entryType === "group") {
    const groupName = document.getElementById("groupName").value.trim();
    const groupSize = document.getElementById("groupSize").value;
    if (!groupName) { showFieldError("groupNameErr", "Group name is required."); valid = false; }
    if (!groupSize || Number(groupSize) < 2) {
      showFieldError("groupSizeErr", "Enter the number of members (minimum 2)."); valid = false;
    }
  }

  return valid;
}

// ── Submit ────────────────────────────────────────────────────
form.addEventListener("submit", async function (e) {
  e.preventDefault();
  if (!validate()) return;

  setLoading(true);

  const entryType = getEntryType();
  const regFee    = entryType === "group" ? 450 : 250;

  try {
    const user = await registerUser({
      firstName:  document.getElementById("firstName").value.trim(),
      lastName:   document.getElementById("lastName").value.trim(),
      stageName:  document.getElementById("stageName").value.trim(),
      email:      document.getElementById("email").value.trim(),
      phone:      document.getElementById("phone").value.trim(),
      province:   document.getElementById("province").value,
      password:   document.getElementById("password").value,
      entryType,
      groupName:  entryType === "group" ? document.getElementById("groupName").value.trim() : "",
      groupSize:  entryType === "group" ? Number(document.getElementById("groupSize").value) : 1,
      regFee,
    });

    // Verify the Firestore profile was actually written before redirecting
    const profile = await getUserProfile(user.uid);
    if (!profile) {
      // Write succeeded on Auth but Firestore failed — show a clear error
      throw new Error("profile-write-failed");
    }

    sessionStorage.removeItem("gs_entry_type");
    window.location.href = "dashboard.html";

  } catch (err) {
    setLoading(false);
    // Map Firebase error codes to friendly messages
    const messages = {
      "auth/email-already-in-use": "An account with that email already exists.",
      "auth/weak-password":        "Password must be at least 8 characters.",
      "auth/invalid-email":        "Enter a valid email address.",
      "profile-write-failed":      "Account created but your profile could not be saved. Please contact support.",
    };
    showFormError("formError", messages[err.code] || "Registration failed. Please try again.");
  }
});

// Expose togglePw globally for inline HTML onclick attributes
window.togglePw = togglePw;
