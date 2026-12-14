/**
 * Gospel Spotlight 2027 – TID Validation Tests (Airtel Money only)
 * Run: node --input-type=module < js/txn-validation.test.js
 * Or open test-runner.html in a browser. No Firebase required.
 */

// ── Replicated logic (must stay in sync with dashboard.js) ────
const MOBILE_MONEY_PATTERN = /^PP(\d{2})(\d{2})(\d{2})\.(\d{2})(\d{2})\.[A-Z]\d{5}$/i;
const FAKE_PATTERN         = /^(.)\1+$/;
const PLACEHOLDER_WORDS    = /^(test|fake|paid|done|yes|ok|abc|none|null|ref|txn)$/i;

function validateRefFormat(ref) {
  if (FAKE_PATTERN.test(ref) || PLACEHOLDER_WORDS.test(ref)) {
    return { valid: false, network: null, msg: "Invalid transaction reference. Please copy it exactly from your SMS confirmation." };
  }
  const match = MOBILE_MONEY_PATTERN.exec(ref);
  if (!match) {
    return { valid: false, network: null, msg: "Invalid transaction reference. Please copy it exactly from your Airtel Money SMS confirmation." };
  }
  const [, , mm, dd, hh, min] = match.map((v, i) => i === 0 ? v : Number(v));
  if (mm < 1 || mm > 12 || dd < 1 || dd > 31 || hh > 23 || min > 59) {
    return { valid: false, network: null, msg: "Invalid transaction reference. Please copy it exactly from your Airtel Money SMS confirmation." };
  }
  return { valid: true, network: "Airtel Money" };
}

function fullValidate(raw) {
  const ref = raw.trim().toUpperCase();
  if (!ref)            return { valid: false, msg: "Please enter your transaction reference." };
  if (ref.length > 40) return { valid: false, msg: "That reference is too long. Copy it exactly from your Airtel Money SMS confirmation." };
  if (ref.length < 6)  return { valid: false, msg: "That reference is too short. Copy it exactly from your SMS." };
  return validateRefFormat(ref);
}

// ── Shorthand constants ───────────────────────────────────────
const INVALID_TID  = "Invalid transaction reference. Please copy it exactly from your Airtel Money SMS confirmation.";
const INVALID_FAKE = "Invalid transaction reference. Please copy it exactly from your SMS confirmation.";
const ERR_EMPTY    = "Please enter your transaction reference.";
const ERR_SHORT    = "That reference is too short. Copy it exactly from your SMS.";
const ERR_LONG     = "That reference is too long. Copy it exactly from your Airtel Money SMS confirmation.";

// ── Test cases ────────────────────────────────────────────────
const TESTS = [

  // ── Empty / whitespace ──────────────────────────────────────
  { input: "",     expectValid: false, expectMsg: ERR_EMPTY, label: "Empty string" },
  { input: "   ",  expectValid: false, expectMsg: ERR_EMPTY, label: "Whitespace only" },

  // ── Length boundaries ───────────────────────────────────────
  { input: "ABC",           expectValid: false, expectMsg: ERR_SHORT, label: "3 chars — too short" },
  { input: "AB123",         expectValid: false, expectMsg: ERR_SHORT, label: "5 chars — one under minimum" },
  { input: "A".repeat(41),  expectValid: false, expectMsg: ERR_LONG,  label: "41 chars — over maximum" },

  // ── Obvious fakes ───────────────────────────────────────────
  { input: "aaaaaa",   expectValid: false, expectMsg: INVALID_FAKE, label: "All same letter" },
  { input: "111111",   expectValid: false, expectMsg: INVALID_FAKE, label: "All same digit" },
  { input: "------",   expectValid: false, expectMsg: INVALID_FAKE, label: "All same symbol" },
  { input: "test",     expectValid: false, expectMsg: ERR_SHORT,    label: "Placeholder 'test' — too short first" },
  { input: "paid",     expectValid: false, expectMsg: ERR_SHORT,    label: "Placeholder 'paid' — too short first" },

  // ── Random strings that used to slip through ────────────────
  { input: "ashjglink",    expectValid: false, expectMsg: INVALID_TID, label: "Pure letters 'ashjglink' — the bug case" },
  { input: "ABCDEFGH",     expectValid: false, expectMsg: INVALID_TID, label: "Pure uppercase letters" },
  { input: "12345678",     expectValid: false, expectMsg: INVALID_TID, label: "Pure digits" },
  { input: "GSC2027-AB12", expectValid: false, expectMsg: INVALID_TID, label: "Old bank-style ref — now rejected" },
  { input: "ZANACO20270101", expectValid: false, expectMsg: INVALID_TID, label: "Old bank ref — now rejected" },
  { input: "randomstuff123", expectValid: false, expectMsg: INVALID_TID, label: "Mixed random string — no PP prefix" },

  // ── Valid Airtel Money TIDs ──────────────────────────────────
  { input: "PP261214.1442.X04640", expectValid: true, expectNetwork: "Airtel Money", label: "Valid TID — real-world example" },
  { input: "pp261214.1442.x04640", expectValid: true, expectNetwork: "Airtel Money", label: "Valid TID — lowercase accepted" },
  { input: "PP010101.0000.A00001", expectValid: true, expectNetwork: "Airtel Money", label: "Valid TID — minimum date/time" },
  { input: "PP991231.2359.Z99999", expectValid: true, expectNetwork: "Airtel Money", label: "Valid TID — max sensible date/time" },

  // ── Structurally malformed TIDs ─────────────────────────────
  { input: "PP12345",                   expectValid: false, expectMsg: INVALID_TID, label: "PP prefix only — too short" },
  { input: "PP261214.1442.04640",       expectValid: false, expectMsg: INVALID_TID, label: "Missing letter before 5 digits" },
  { input: "PP261214.1442.XX4640",      expectValid: false, expectMsg: INVALID_TID, label: "Two letters before digits" },
  { input: "PP261214.144.X04640",       expectValid: false, expectMsg: INVALID_TID, label: "Time segment 3 digits instead of 4" },
  { input: "PP26121.1442.X04640",       expectValid: false, expectMsg: INVALID_TID, label: "Date segment 5 digits instead of 6" },
  { input: "PP261214.1442.X04640EXTRA", expectValid: false, expectMsg: INVALID_TID, label: "Valid TID with extra chars appended" },
  { input: "PP261214-1442-X04640",      expectValid: false, expectMsg: INVALID_TID, label: "Hyphens instead of dots" },
  { input: "PP261214.1442X04640",       expectValid: false, expectMsg: INVALID_TID, label: "Missing second dot separator" },

  // ── Impossible date/time values ─────────────────────────────
  { input: "PP261300.1442.X04640", expectValid: false, expectMsg: INVALID_TID, label: "Month 13 — impossible" },
  { input: "PP261200.1442.X04640", expectValid: false, expectMsg: INVALID_TID, label: "Month 00 — impossible" },
  { input: "PP261232.1442.X04640", expectValid: false, expectMsg: INVALID_TID, label: "Day 32 — impossible" },
  { input: "PP261201.2400.X04640", expectValid: false, expectMsg: INVALID_TID, label: "Hour 24 — impossible" },
  { input: "PP261201.1460.X04640", expectValid: false, expectMsg: INVALID_TID, label: "Minute 60 — impossible" },
  { input: "PP991399.9999.X99999", expectValid: false, expectMsg: INVALID_TID, label: "All impossible date/time values" },
];

// ── Runner ────────────────────────────────────────────────────
export function runTests() {
  let passed = 0, failed = 0;
  const results = [];

  for (const t of TESTS) {
    const result = fullValidate(t.input);
    let ok = result.valid === t.expectValid;
    if (ok && !t.expectValid && t.expectMsg)     ok = result.msg     === t.expectMsg;
    if (ok && t.expectValid  && t.expectNetwork) ok = result.network === t.expectNetwork;

    if (ok) {
      passed++;
      results.push({ status: "PASS", label: t.label, input: t.input });
    } else {
      failed++;
      results.push({
        status:   "FAIL",
        label:    t.label,
        input:    t.input,
        expected: t.expectValid ? `valid, network="${t.expectNetwork}"` : `invalid, msg="${t.expectMsg}"`,
        got:      result.valid  ? `valid, network="${result.network}"`  : `invalid, msg="${result.msg}"`,
      });
    }
  }
  return { passed, failed, total: TESTS.length, results };
}
