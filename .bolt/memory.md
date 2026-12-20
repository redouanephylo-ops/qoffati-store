# Project memory

## Product intent & audience

- Vite + React app with an admin panel; the admin manages site content/operations from a hidden gear-icon button in the top-left of the site.
- Public site is live at `https://redouanephylo-ops-qo-hbfw.bolt.host`; admin access opens a password prompt (modal/popup) after clicking the gear button.
- Owner (Arabic-speaking) manages the site; user-facing language appears to be Arabic.

## Brand personality & voice

- Not yet inferred; no visual/brand details surfaced yet.

## Visual design & UX direction

- Admin entry is intentionally discreet: a settings/gear icon in the top-left corner, not a visible login page — keep this pattern.
- Admin login uses a modal/popup password prompt rather than a dedicated route or page.

## Decisions, constraints & rationale

- **Admin auth is not stored in frontend code.** It was moved to an encrypted server-side secret store (Supabase Vault) and verified in backend functions so visitors cannot discover credentials in the client bundle. Any future credential changes must be made in the Vault, not in shipped code, followed by redeploying the backend functions.
- Admin authentication requirement: password entry is required to reach the admin panel; keep credential handling server-side.
- Changing the admin password requires the owner to supply the new secret; the assistant never invents or picks one on their behalf.

## Open questions & assumptions

- Exact project purpose/domain (beyond "ops" in the URL) not yet confirmed.
- Whether there is a session/tokens model or a simple password check on each admin entry is not yet known.
- The owner's pending request: a password change awaits the new secret, then a Vault update, function redeploy, and end-to-end build verification.
- ⚠️ Security note: prior conversation exposed the current admin password in plain text in chat. Recommend rotating it at the next change.