/**
 * Gospel Spotlight 2027 – EmailJS Configuration & Sender
 *
 * Setup steps:
 *  1. Create a free account at https://emailjs.com
 *  2. Add an Email Service (Gmail recommended) → copy the Service ID
 *  3. Create an Email Template (see template variables below) → copy the Template ID
 *  4. Go to Account → API Keys → copy your Public Key
 *  5. Replace the three placeholder values below with your real IDs
 *
 * Template variables your EmailJS template can use:
 *  {{to_name}}       – contestant's first name
 *  {{to_email}}      – contestant's email address
 *  {{receipt_no}}    – receipt number e.g. GS-1442-X4KP
 *  {{entry_type}}    – Individual or Group
 *  {{amount}}        – amount paid e.g. 250
 *  {{tid}}           – Airtel TID e.g. PP261214.1442.X04640
 *  {{confirmed_date}}– human-readable confirmation date
 *  {{support_email}} – your support email address
 */

// ── Your EmailJS credentials ──────────────────────────────────
// Replace these with your actual values from emailjs.com
const EMAILJS_SERVICE_ID  = "YOUR_SERVICE_ID";   // e.g. "service_abc123"
const EMAILJS_TEMPLATE_ID = "YOUR_TEMPLATE_ID";  // e.g. "template_xyz789"
const EMAILJS_PUBLIC_KEY  = "YOUR_PUBLIC_KEY";   // e.g. "AbCdEfGhIjKlMnOp"

const SUPPORT_EMAIL = "support@gospelspotlight.zm"; // shown in the email footer

/**
 * Initialise EmailJS — call once when the admin page loads.
 */
export function initEmailJS() {
  if (typeof emailjs === "undefined") {
    console.warn("EmailJS SDK not loaded.");
    return;
  }
  emailjs.init({ publicKey: EMAILJS_PUBLIC_KEY });
}

/**
 * Send a payment confirmation email to the contestant.
 *
 * @param {object} params
 * @param {string} params.toEmail        – recipient email
 * @param {string} params.toName         – recipient first name
 * @param {string} params.receiptNo      – receipt number
 * @param {string} params.entryLabel     – "Individual" or "Group — Banda Voices"
 * @param {number} params.amount         – amount paid
 * @param {string} params.tid            – Airtel TID
 * @param {string} params.confirmedDate  – formatted date string
 *
 * @returns {Promise<boolean>} true on success, false on failure
 */
export async function sendConfirmationEmail({
  toEmail, toName, receiptNo, entryLabel, amount, tid, confirmedDate,
}) {
  if (typeof emailjs === "undefined") {
    console.warn("EmailJS not available — email not sent.");
    return false;
  }

  if (
    EMAILJS_SERVICE_ID  === "service_nkzuaar"  ||
    EMAILJS_TEMPLATE_ID === "template_ogu9s4n" ||
    EMAILJS_PUBLIC_KEY  === "zw--W1s-xV6ZnnxYg"
  ) {
    console.warn("EmailJS credentials not configured — email not sent.");
    return false;
  }

  try {
    await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, {
      to_name:        toName,
      to_email:       toEmail,
      receipt_no:     receiptNo,
      entry_type:     entryLabel,
      amount:         amount,
      tid:            tid,
      confirmed_date: confirmedDate,
      support_email:  SUPPORT_EMAIL,
    });
    return true;
  } catch (err) {
    console.error("EmailJS send failed:", err);
    return false;
  }
}
