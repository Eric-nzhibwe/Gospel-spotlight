/**
 * Gospel Spotlight 2027 – Firebase Cloud Functions
 * Handles USSD sessions from Airtel Zambia (direct) or Africa's Talking (sandbox).
 *
 * Callback URL to give to Airtel Zambia Enterprise:
 *   https://us-central1-gospel-spotlight.cloudfunctions.net/ussd
 *
 * Airtel Zambia POST format:
 *   MSISDN, INPUT, SESSIONID, MSISDN_TYPE
 *
 * Africa's Talking POST format (sandbox testing):
 *   phoneNumber, text, sessionId, networkCode, serviceCode
 */

const { onRequest } = require("firebase-functions/v2/https");
const { initializeApp }  = require("firebase-admin/app");
const { getFirestore }   = require("firebase-admin/firestore");

initializeApp();
const db = getFirestore();

// ── USSD handler ──────────────────────────────────────────────
exports.ussd = onRequest({ region: "us-central1" }, async (req, res) => {

  // ── Normalise fields — works for both Airtel direct and Africa's Talking
  const body        = req.body;
  const sessionId   = body.SESSIONID   || body.sessionId   || "";
  const phoneNumber = body.MSISDN      || body.phoneNumber  || "";
  const text        = body.INPUT       || body.text         || "";

  // Split accumulated input into steps
  // Airtel sends only the latest input per request (stateless per hop)
  // Africa's Talking sends full accumulated string e.g. "1*2"
  const steps = text === "" ? [] : text.split("*");

  // ── Response helpers ──────────────────────────────────────────
  // Airtel Zambia expects: "CON message" or "END message"
  // Africa's Talking expects the same format — compatible
  const CON = (msg) => respond(res, `CON ${msg}`);
  const END = (msg) => respond(res, `END ${msg}`);

  try {
    // ── Level 0 — Main menu ───────────────────────────────────
    if (steps.length === 0) {
      return CON(
`Welcome to Gospel Spotlight 2027
1. Check my registration status
2. Get payment instructions
3. About the competition`
      );
    }

    // ── Level 1 ───────────────────────────────────────────────
    if (steps.length === 1) {
      const choice = steps[0];

      if (choice === "1") {
        const user = await getUserByPhone(phoneNumber);
        if (!user) {
          return END(
`No registration found for this number.
Register at:
gospel-spotlightnet.netlify.app`
          );
        }
        const status = user.feePaid
          ? "Confirmed ✓"
          : user.paymentStatus === "pending"
            ? "Payment under review"
            : "Entry fee not paid";

        return END(
`Gospel Spotlight 2027
Name: ${user.firstName} ${user.lastName}
Entry: ${user.entryType === "group" ? "Group" : "Individual"}
Fee: K${user.regFee || 250}
Status: ${status}`
        );
      }

      if (choice === "2") {
        const user = await getUserByPhone(phoneNumber);
        if (!user) {
          return END(
`Payment Instructions
Send via Airtel Money to:
Number: 0971234567
Amount: K250 (Individual)
        K450 (Group)
Then submit your TID at:
gospel-spotlightnet.netlify.app`
          );
        }
        if (user.feePaid) {
          return END(`Your entry fee is already confirmed.\nNo payment needed.`);
        }
        return END(
`Payment Instructions
Send K${user.regFee || 250} via Airtel Money:
Number: 0971234567
Name: Gospel Spotlight 2027
Save the TID from your SMS, then
submit it at:
gospel-spotlightnet.netlify.app`
        );
      }

      if (choice === "3") {
        return CON(
`Gospel Spotlight 2027
Zambia national gospel competition

1. Prizes
2. Eligibility
0. Back`
        );
      }

      return END(`Invalid option. Please try again.`);
    }

    // ── Level 2 — About sub-menu ──────────────────────────────
    if (steps.length === 2 && steps[0] === "3") {
      const choice = steps[1];

      if (choice === "1") {
        return END(
`Prizes
1st: K50,000 + Recording contract
2nd: K25,000
3rd: K10,000
Peoples Choice: K5,000
Grand Finale: 28th March 2027`
        );
      }
      if (choice === "2") {
        return END(
`Eligibility
Open to Zambian citizens & residents.
Must be an upcoming gospel singer.
Register at:
gospel-spotlightnet.netlify.app`
        );
      }
      if (choice === "0") {
        return CON(
`Welcome to Gospel Spotlight 2027
1. Check my registration status
2. Get payment instructions
3. About the competition`
        );
      }
      return END(`Invalid option.`);
    }

    return END(`Session ended.\ngospel-spotlightnet.netlify.app`);

  } catch (err) {
    console.error("USSD error:", err);
    return END(`Something went wrong. Please try again later.`);
  }
});

// ── Helpers ───────────────────────────────────────────────────

function respond(res, text) {
  res.set("Content-Type", "text/plain");
  res.send(text);
}

/**
 * Look up a user by phone number.
 * Tries both local format (0971234567) and international (+260971234567).
 */
async function getUserByPhone(rawPhone) {
  const local         = toLocal(rawPhone);
  const international = toInternational(rawPhone);

  // Try local format first
  let snap = await db.collection("users")
    .where("phone", "==", local)
    .limit(1)
    .get();

  if (snap.empty) {
    // Try international format
    snap = await db.collection("users")
      .where("phone", "==", international)
      .limit(1)
      .get();
  }

  return snap.empty ? null : snap.docs[0].data();
}

function toLocal(phone) {
  if (phone.startsWith("+260")) return "0" + phone.slice(4);
  if (phone.startsWith("260"))  return "0" + phone.slice(3);
  return phone;
}

function toInternational(phone) {
  if (phone.startsWith("0")) return "+260" + phone.slice(1);
  if (phone.startsWith("260")) return "+" + phone;
  return phone;
}

