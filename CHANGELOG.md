# Changelog

## 3.0.0 (Nov 2026)
**Access control and administration**
- Strict RBAC: one platform role per user (+ one role per company); `core/rbac.py` is the single readable map; only the Super Admin holds `*`.
- `/auth/me/` returns `role_label`, `effective_role`, `permissions` and per-company permissions; the website shows only what a role may use.
- Super Admin: create users, reset passwords, disable accounts, onboard a partner + owner (`POST admin/companies/`), system settings (`admin/settings/`, public `site/`), "support mode" to act inside any partner company (audit-logged as `support.acted`).
- The last active Super Admin cannot be removed or disabled; disabling or resetting a password ends all sessions.
- Partner applications can be closed from Settings.

**Bug fixes**
- Django superusers could not sign in on the website (they were never in the website's user table): now mirrored automatically (`api/signals.py`), plus `sync_admins`.
- Accounts created in the Django admin site had no usable password: proper add/change forms.
- Provider listing editor offered values the server rejects (e.g. difficulty "hard", vehicle "tuk_tuk", activity "nightlife", local "salon"), so saving failed with a 400: lists now match the server.
- Support agents could open admin pages that only returned errors: the layout and guard now limit them to the support desk.
- After sign-in people now land on their own home (admin, support desk, provider dashboard).

**Frontend redesign**
- Soft warm neutrals with one accent, Fraunces + Instrument Sans, Tailwind tokens, Bootstrap Icons, Framer Motion (reduced-motion aware), sidebar dashboards for partners and the Super Admin.
- New pages: Super Admin Settings and Audit log; Users (create account, reset password) and Partners (add a partner, support mode).

**Upgrade:** run `makemigrations` for all apps then `migrate` (new fields and `core.SiteSetting`), `npm install` (adds framer-motion and bootstrap-icons).
