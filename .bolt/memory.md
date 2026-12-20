# Project memory

## Product intent & audience

- Vite + React app with an admin panel; the admin manages site content/operations via a hidden gear-icon button in the top-left of the site.
- Public site is live at `https://redouanephylo-ops-qo-hbfw.bolt.host`; admin access opens a password prompt after clicking the gear button.
- Owner (Arabic-speaking) manages the site; user-facing UI is Arabic (admin panel labels like «صورة الواجهة» confirm this).
- The admin panel includes a hero/cover image tab («صورة الواجهة») — the owner updates site imagery (upload or URL).

## Brand personality & voice

- Not yet inferred; no visual/brand details surfaced yet.

## Visual design & UX direction

- Admin entry is intentionally discreet: a settings/gear icon in the top-left corner, not a visible login page — keep this pattern.
- Admin login uses a modal/popup password prompt rather than a dedicated route or page.
- Admin panel is tabbed; errors in a tab (e.g. image save failures) should surface inline within that tab, not as generic global toasts.
- Content changes (e.g. hero image) should reflect immediately on the public homepage for all visitors after save.

## Decisions, constraints & rationale

- **Admin auth is not stored in frontend code.** Credentials live in an encrypted server-side secret store (Supabase Vault) and are verified in backend functions; any credential changes must be made in the Vault, followed by redeploying backend functions.
- Changing the admin password requires the owner to supply the new secret; the assistant never invents one on their behalf.
- **Database write lockdown:** direct client-side writes to the settings table were revoked for security. Consequently, all admin content saves must go through authenticated server functions (edge functions) that verify admin credentials before writing — never direct table writes from the client.
- **Lesson learned:** silent save failures (button appears to do nothing, no error) are a symptom of revoked client permissions; fixes must both route writes through the secure server function and add explicit user-visible error messaging.
- Admin-side TypeScript types (e.g. `AdminOrder`) must be declared when referenced by new admin code.

## Open questions & assumptions

- Exact project purpose/domain (beyond "ops" in the URL) not yet confirmed.
- Whether admin auth uses sessions/tokens or a password check on each entry is not yet known.
- ⚠️ Security note: the admin password was previously exposed in plain text in chat. Rotation is pending — still awaiting the owner's new secret; once provided: Vault update → function redeploy → end-to-end build verification.
- Owner should verify the hero image now saves and displays correctly after the fix.