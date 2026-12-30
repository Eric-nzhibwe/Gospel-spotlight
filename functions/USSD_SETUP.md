# Gospel Spotlight 2027 — USSD Setup Guide (Airtel Zambia Direct)

## What users can do via USSD (any Airtel phone, no internet needed)

```
Dial short code
├── 1. Check my registration status
├── 2. Get payment instructions
└── 3. About the competition
    ├── 1. Prizes
    └── 2. Eligibility
```

---

## Part A — Business application to Airtel Zambia

This is an offline process. You do it once.

### Documents to prepare

1. **PACRA certificate** — company/organisation registration for Fame Creative Media
2. **Application letter** addressed to:
   > Airtel Zambia Enterprise Solutions
   > Describing: "USSD short code for Gospel Spotlight 2027 competition
   > registration and status check service"
3. **USSD menu flow document** — use the menu above as your spec
4. **Your callback URL** — the Firebase Cloud Function URL (see Part B)

### Who to contact

- Walk into **Airtel Zambia Head Office**, Cairo Road, Lusaka
- Ask for the **Enterprise Solutions** or **Value Added Services (VAS)** department
- Email: **enterprise@zm.airtel.com**

### What Airtel will give you

- A dedicated short code (e.g. `*321*5#`) valid on the Airtel network
- Technical spec for their USSD gateway request format
- A test environment before going live

### Timeline

Typically **1–3 weeks** from application to live short code.

---

## Part B — Technical setup (do this while waiting for Airtel approval)

### Step 1 — Upgrade Firebase to Blaze plan

Cloud Functions require Blaze (pay-as-you-go).
> https://console.firebase.google.com → your project → Upgrade
> Stays free under ~125,000 calls/month.

### Step 2 — Install Firebase CLI

```bash
npm install -g firebase-tools
firebase login
```

### Step 3 — Install function dependencies

```bash
cd functions
npm install
```

### Step 4 — Deploy the Cloud Function

```bash
# From the project root
firebase deploy --only functions
```

After deploying, your callback URL will be:
```
https://us-central1-gospel-spotlight.cloudfunctions.net/ussd
```

Give this URL to Airtel in your application.

### Step 5 — Give Airtel the callback URL

Airtel's gateway will POST to your function every time someone dials your code.
The function already handles Airtel's request format (`MSISDN`, `INPUT`, `SESSIONID`).

---

## Part C — What to update in the code

### 1. Airtel payment number
In `functions/index.js`, find and replace:
```
Number: 0971234567
```
with the real Airtel Money recipient number.

### 2. Short code (documentation only)
Update `AT_USSD_CODE` in `.env .example` with your assigned code.

---

## Airtel gateway request format

Airtel Zambia sends a POST request to your callback URL with:

| Field | Description | Example |
|---|---|---|
| `MSISDN` | Caller's phone number | `260971234567` |
| `INPUT` | User's menu selection | `1` |
| `SESSIONID` | Unique session identifier | `ATUid_abc123` |
| `MSISDN_TYPE` | Number type | `NORMAL` |

Your function responds with plain text:
- `CON Your message here` — shows message, waits for input (continue)
- `END Your message here` — shows message, closes session (end)

---

## Testing before Airtel approval

You can test the full logic using the **Africa's Talking sandbox** (free, instant):
1. Create account at africastalking.com
2. Set callback URL to your function URL
3. Use their USSD simulator — no real phone needed

The function handles both Airtel and Africa's Talking formats automatically.
