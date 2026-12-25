# Deploy Guide

This app is a single-file PWA (`index.html`) backed by Firebase Firestore.  
No build step required — just serve the files over HTTPS.

---

## Files

```
index.html             — entire app (HTML + CSS + JS)
manifest.json          — PWA manifest
logo.svg               — browser-tab / loading icon
apple-touch-icon.png   — iPhone home-screen icon (180×180) — must be uploaded!
sw.js                  — offline support (keeps the app usable without internet)
icons/
  icon-192.png         — PWA icon (192×192)
  icon-512.png         — PWA icon (512×512)
```

> After changing the icon on iPhone: delete the old home-screen shortcut, open the site in Safari, then Share → Add to Home Screen. iOS only reads the icon when the shortcut is created.

> **Icons** are included (generated from `logo.svg`). Upload all of the files above —  
> if `apple-touch-icon.png` is missing on the server, iPhone shows a page screenshot instead of the icon.

---

## Option 1 — GitHub Pages (free, recommended)

1. Push the files to a GitHub repo (e.g. `cheungcm/budget`).
2. Go to **Settings → Pages → Source** → select `main` branch, `/ (root)`.
3. Your app is live at `https://cheungcm.github.io/budget/`.

```bash
git init
git add index.html manifest.json logo.svg apple-touch-icon.png sw.js icons/
git commit -m "init"
git remote add origin https://github.com/cheungcm/budget.git
git push -u origin main
```

---

## Option 2 — Netlify (drag & drop)

1. Go to [netlify.com](https://netlify.com) → **Add new site → Deploy manually**.
2. Drag the `files/` folder onto the drop zone.
3. Done — Netlify gives you a `*.netlify.app` URL instantly.

---

## Option 3 — Firebase Hosting (same project as Firestore)

```bash
npm install -g firebase-tools
firebase login
firebase init hosting   # public dir = . (current folder), SPA = no
firebase deploy
```

---

## Firebase Setup

1. Go to [console.firebase.google.com](https://console.firebase.google.com).
2. Create a project → add a **Web App** → copy the config JSON.
3. **Firestore** → Create database.
4. **Authentication** → Sign-in method → turn on **Google** and **Anonymous** (guests). Under Settings → Authorized domains, add the domain the app is served from, e.g. `<user>.github.io`.
5. Put the config in `FIREBASE_CONFIG` in `index.html` (it is an address, not a password), so nobody has to paste it. Open the app and sign in with Google.
6. The app shows the security rules with your account id filled in: copy them, paste them in **Firestore → Rules** over the old ones, **Publish**, go back to the app and continue. Data from before accounts existed is sorted into each ledger at this point; the old copies stay under `ledgers/shared-ledger/meta/config`.

### Who can see what

- Anyone can sign in, or use the app as a guest, but sees nothing until they start a ledger or use an invitation code.
- Anyone in a ledger can make an invitation link (any number of people, 7 days or until cancelled; removing a member cancels all of that ledger's links). Opening the link signs in as a guest and asks for a name. Members can add, change and delete records.
- Assets are private to each account (`users/{uid}/data/assets`).
- The config JSON is only an address, not a key: the rules decide who gets in. They are in `accessRules()` in `index.html`.

---

## PWA Install (iOS)

1. Open the app URL in Safari.
2. Tap **Share → Add to Home Screen**.
3. The app runs fullscreen with offline support from the local cache.

---

## Gemini AI Scan

AI features use Firebase AI Logic (Gemini Developer API), so no Gemini key is stored in the app.

1. Firebase console → **AI Logic** → finish the setup.
2. Google Cloud console → create a score-based **Web** reCAPTCHA Enterprise key for the site's domain (not `localhost`).
3. Firebase console → **App Check → Apps** → register the web app with that key.
4. Put the same key in `RECAPTCHA_SITE_KEY` in `index.html`.
5. Tap the 📷 camera button in the tab bar to scan receipts.

---

## Daily stock prices

Investment holdings on the **Balance** tab are valued at each ticker's last closing price.
The app fetches prices itself: when it opens or comes back to the foreground, and hourly while open,
it refreshes any price older than 20 hours and saves it into Firestore
(`users/{uid}/data/assets` → `prices`), which all of your devices read.

It tries Yahoo Finance (direct, then public proxies). If those fail and a Twelve Data key is set in
**Settings → Twelve Data**, it uses that as a backup. The key is saved in your own account
(`users/{uid}/data/keys`), so it reaches all of your devices and no other member can read it.
