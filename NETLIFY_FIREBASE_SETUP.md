# Deploy & Firebase Auth Setup Guide (Netlify + Mobile PWA)

AttendPulse works out of the box in **Local Offline Mode**, and unlocks **Google OAuth + Email/Password + Forgot Password + Magic Recovery Links + Multi-device Cloud Sync** as soon as you connect a free Firebase project.

## 1. Create a Free Firebase Project (2 mins)
1. Go to [Firebase Console](https://console.firebase.google.com/) → **Add project** (e.g., `attendpulse`).
2. In the left sidebar, open **Build → Authentication → Get started**:
   - Under **Sign-in method**, enable **Google** (pick your support email).
   - Enable **Email/Password** AND toggle on **Email link (passwordless sign-in)** for emergency account recovery!
3. Open **Build → Firestore Database → Create database** (start in **Production mode**, choose the region closest to you).
4. In **Firestore → Rules**, paste these security rules so every user can only read/write their own account data:
   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /users/{userId}/{document=**} {
         allow read, write: if request.auth != null && request.auth.uid == userId;
       }
     }
   }
   ```
5. Open **Project Settings (gear icon) → Your apps → Web (`</>`)** and copy the config values.

## 2. Configure Locally (`.env`)
Copy `.env.example` to `.env` and fill in your 6 `VITE_FIREBASE_*` keys:
```env
VITE_FIREBASE_API_KEY=...
VITE_FIREBASE_AUTH_DOMAIN=...
VITE_FIREBASE_PROJECT_ID=...
VITE_FIREBASE_STORAGE_BUCKET=...
VITE_FIREBASE_MESSAGING_SENDER_ID=...
VITE_FIREBASE_APP_ID=...
```

## 3. Deploy to Netlify
1. Push this repo to GitHub (or drag-and-drop `dist` after `npm run build`, or deploy via Netlify CLI).
2. In **Netlify → Site configuration → Environment variables**, add all 6 `VITE_FIREBASE_*` variables and redeploy.
3. **CRITICAL for Google OAuth**: In **Firebase Console → Authentication → Settings → Authorized domains**, click **Add domain** and add your Netlify URL (e.g. `your-app.netlify.app` and any custom domain).

## 4. Install on Mobile Chrome as an App
1. Open your Netlify URL in **Chrome on Android** (or Safari on iOS).
2. Tap the **Install App** banner inside AttendPulse, or Chrome menu (`⋮`) → **Add to Home screen / Install app**.
3. It installs as a standalone app with offline caching (`vite-plugin-pwa`) + automatic Firestore cloud sync whenever online.
