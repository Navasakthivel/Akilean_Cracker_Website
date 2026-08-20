# Firebase & Netlify Setup

Everything here must be done by hand in the Firebase and Netlify consoles. The
code is already written and expects exactly the variable names below.

Budget about 20 minutes. Do the steps in order — step 6 needs the UID from step 5.

---

## 1. Create the Firebase project

1. Go to <https://console.firebase.google.com> and sign in with a Google account.
2. **Add project** → name it `akilen-cracker` → Continue.
3. Google Analytics is not used by this project. Turn it off unless you want it.
4. Wait for provisioning, then **Continue**.

## 2. Create the Firestore database

1. Left sidebar → **Build → Firestore Database** → **Create database**.
2. Choose **Start in production mode**. This denies all access by default, which
   is correct — the rules in `firestore.rules` will open exactly what's needed.
3. Location: **asia-south1 (Mumbai)** for the lowest latency from Tamil Nadu.
   **This cannot be changed later.**
4. **Enable**.

## 3. Register the web app (gives you six public values)

1. **Project settings** (gear icon, top left) → **General** tab.
2. Scroll to **Your apps** → click the **web** icon `</>`.
3. Nickname: `Akilen Storefront`. Do **not** tick Firebase Hosting — the site
   stays on Netlify.
4. **Register app.** You'll see a `firebaseConfig` block. Keep this tab open.

Map its values to environment variables:

| firebaseConfig key | Environment variable |
| --- | --- |
| `apiKey` | `FIREBASE_API_KEY` |
| `authDomain` | `FIREBASE_AUTH_DOMAIN` |
| `projectId` | `FIREBASE_PROJECT_ID` |
| `storageBucket` | `FIREBASE_STORAGE_BUCKET` |
| `messagingSenderId` | `FIREBASE_MESSAGING_SENDER_ID` |
| `appId` | `FIREBASE_APP_ID` |

> These six are **not secrets.** Google publishes them in every Firebase web
> app; the API key identifies your project rather than authorising anything.
> Your security comes from `firestore.rules` and Firebase Auth. They live in
> environment variables so you can change projects without editing code.

## 4. Enable Email/Password authentication

1. **Build → Authentication** → **Get started**.
2. **Sign-in method** tab → **Email/Password** → toggle **Enable** → **Save**.
3. Leave "Email link (passwordless sign-in)" off.

## 5. Create the owner account

1. **Authentication → Users** tab → **Add user**.
2. Enter the owner's email and a strong password. This is the `/admin` login.
3. **Add user**, then copy the **User UID** from the list — a long string like
   `kJ3nR9xQ2aVbT7...`. You need it in the next step.

## 6. Grant that account admin rights

The rules check for a document in `admins` matching the signed-in UID. Without
this, login succeeds but no orders are visible.

1. **Firestore Database → Data** tab → **Start collection**.
2. Collection ID: `admins` → **Next**.
3. **Document ID: paste the UID from step 5.** Do not use auto-ID.
4. Add one field: `role` (string) = `owner`.
5. **Save**.

## 7. Generate the service account key (the real secret)

1. **Project settings → Service accounts** tab.
2. **Generate new private key** → **Generate key**. A `.json` file downloads.
3. **Never commit this file.** `.gitignore` already blocks `serviceAccount*.json`
   and `*-firebase-adminsdk-*.json`, but the safest place for it is outside the
   project folder entirely.
4. Open it in a text editor and **flatten it to a single line** — remove every
   line break so it starts with `{"type":"service_account",...}` and ends with
   `}`. That one line is the value of `FIREBASE_SERVICE_ACCOUNT`.

> This key bypasses all security rules and can read or delete your entire
> database. Treat it like a password. If it ever leaks, return to this screen
> and revoke it.

## 8. Deploy the security rules

The rules file is version-controlled at `firestore.rules`. Deploy it with either
method:

**Firebase CLI (recommended):**

```bash
npm install -g firebase-tools
firebase login
firebase use --add            # pick your project
firebase deploy --only firestore:rules
```

**Or paste manually:** Firestore Database → **Rules** tab → replace everything
with the contents of `firestore.rules` → **Publish**.

Verify afterwards that the Rules tab shows `allow read: if isAdmin();` under
`orders`. If it still shows the default production rules, the deploy didn't land.

## 9. Set the environment variables in Netlify

Netlify → your site → **Site configuration → Environment variables** →
**Add a variable** for each of these eight:

```
FIREBASE_API_KEY
FIREBASE_AUTH_DOMAIN
FIREBASE_PROJECT_ID
FIREBASE_STORAGE_BUCKET
FIREBASE_MESSAGING_SENDER_ID
FIREBASE_APP_ID
FIREBASE_SERVICE_ACCOUNT       <- the single-line JSON from step 7
OWNER_WHATSAPP_NUMBER          <- e.g. 919345557536 (country code, no +)
```

Then **redeploy** — Netlify only picks up new variables on the next build.

## 10. Local development

Netlify Functions do not run under a plain static server, so `/api/*` will
404 with Live Server or `python -m http.server`.

```bash
npm install                    # installs firebase-admin
npm install -g netlify-cli
cp .env.example .env           # then fill in the same eight values
netlify dev                    # serves the site AND the functions
```

`.env` is gitignored. Never commit it.

---

## Verifying it works

1. Add items to the cart, go to the invoice page, fill in name and phone.
2. Click **Place Order**. WhatsApp should open in a new tab with the full order.
3. Firebase console → Firestore → `orders` should show one document with a real
   invoice number like `AK-20260820-0001`.
4. There should also be a `counters/invoice-20260820` document with `seq: 1`.
5. Visit `/admin`, sign in with the step 5 account, and confirm the order appears.

## Troubleshooting

| Symptom | Cause |
| --- | --- |
| `/admin` says "Could not load configuration" | Env vars missing, or the site wasn't redeployed after adding them |
| Login works but no orders show | Step 6 skipped, or the UID in `admins` doesn't match |
| `SERVER_MISCONFIGURED` on checkout | `FIREBASE_SERVICE_ACCOUNT` missing, or not valid single-line JSON |
| `/api/*` returns 404 locally | Using a static server instead of `netlify dev` |
| Orders save but `/admin` shows nothing | `firestore.rules` never deployed (step 8) |
| Missing-index error in the browser console | Follow the link in the error; Firestore builds it in about a minute |
