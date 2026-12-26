# Google authentication

## Configuration required

Create an OAuth client of type **Web application** in Google Cloud / Google Auth Platform. Configure consent screen and test users if the app is in testing. Add the exact frontend origins, including development port, to **Authorized JavaScript origins** (localhost and 127.0.0.1 are different origins). Use HTTPS in production.

Set the same public client ID in:

- `back-end/.env`: `GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com`
- `front-end/.env`: `VITE_GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com`

Restart both servers; rebuild the frontend for deployment. No client secret is needed for the GIS credential callback flow. Empty keys have been added without changing existing environment values. Until configured, the UI clearly reports that Google sign-in is not configured.

Official references: [server verification](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token), [Google button](https://developers.google.com/identity/gsi/web/guides/display-button).

## Implementation

- `POST /api/auth/google`, body `{ "credential": "<Google ID token>" }`.
- Google library verifies signature, audience, issuer and expiry. Email must be verified. No identity/profile data is accepted from other request fields.
- Response uses the existing `{ success, message, data: { user, token } }` contract and existing JWT signing/storage.
- Google subject is checked first, email second. Existing linked identities cannot be overwritten. Existing local Gmail / verified Workspace accounts can link automatically; third-party email matches require password login and are not automatically linked. There is no separate manual linking flow in this change.
- Disabled accounts and admin accounts cannot enter via the public Google endpoint.
- `User.googleId` and `avatar` default to null; `provider` defaults to `local`. Only Google-created accounts may omit a password. Linked local accounts keep their password/provider. Password comparison safely rejects Google-only users.
- GIS renders its official localized sign-in/sign-up button in the existing auth layout. Closing the popup does not generate a red error. Script load failure has retry; submission failures display the server message. Logout disables automatic Google account selection.

## Compatibility

No data migration is required for existing local users; defaults apply when reading old documents. No existing passwords, roles, email addresses or finance records are changed. Google-only users cannot use the existing current-password change flow; setting a first local password would require a separately authenticated recovery/linking feature.

## Files

Created: `back-end/src/services/googleAuthService.js`, `back-end/scripts/verifyGoogleAuth.mjs`, `front-end/src/utils/googleIdentity.js`, this document.

Modified: `back-end/src/models/User.js`, `back-end/src/services/authService.js`, `back-end/src/controllers/authController.js`, `back-end/src/routes/authRoutes.js`, `back-end/package.json`, `back-end/package-lock.json`, `front-end/src/api/authApi.js`, `front-end/src/context/AuthContext.jsx`, `front-end/src/components/auth/SocialAuthButton.jsx`, `front-end/src/styles/auth.css`, both `.env` and `.env.example` files.

## Verification

Run `node scripts/verifyGoogleAuth.mjs` inside `back-end`. This uses real HTTP, MongoDB persistence and JWT verification. Google library verification remains active; only its certificate download is replaced in the test process by a freshly generated test public key. Test credentials never appear in production code. Temporary test accounts are deleted in `finally`.

Covered: malformed tokens, wrong signature/audience/issuer, expiry, unverified email; new/repeat Google account; JWT/profile access; client-supplied role/email ignored; local registration/login preserved; Gmail linking without password changes; unsafe third-party linking rejected; disabled/admin denial; local password requirement.

This automated test does **not** establish that an actual Google OAuth client/origin/consent screen is configured. Real Google popup, consent, logout/relogin and Google-to-dashboard browser checks remain pending until a valid client ID is supplied.
