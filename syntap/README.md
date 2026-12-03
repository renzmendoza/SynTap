# SynTap

SynTap is a React/Vite digital business card platform backed by Supabase. It includes a public marketing site, administrator sign-in, protected profile management, published profile pages, QR code downloads, NFC URL guidance, and first-party profile view analytics.

Card editors support Light, Dark, and Liquid Glass appearances, Default or Large Profile layouts, per-card button appearance and shape, Default or Two-Column button layouts, and an optional six-photo Showcase gallery with per-photo titles and descriptions. The editor groups customization and profile details in a fixed order, followed by optional Payments and Gaming collections. Payment methods support account details, up to two methods per profile, optional QR images, and copyable public identifiers; gaming entries support game-specific labels and copyable player IDs. New cards default to a warm `#FFC107` accent, Solid Gradient buttons, rounded corners, and Large Profile; existing saved appearance choices are preserved. All public profile information is optional. Social profiles accept platform usernames or profile URLs, use official platform logos, and can use either the profile accent or platform brand colors. Company-logo uploads are no longer available, and Large Profile hides any saved cover photo without deleting it. The editor's live preview uses the same renderer as the public card. Large Profile presents the existing portrait as a full-width hero with the name, job, and company in a compact identity panel. The public Showcase is a horizontal, swipeable gallery with a click-to-enlarge viewer. Unfinished editor changes are automatically kept in session storage for the current browser session; uploaded images are stored in the private card-media bucket, while browser storage does not retain administrator credentials.

## Run locally

1. Create a Supabase project.
2. Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from **Project Settings → API**. The anon/publishable key is intended for browser use; never put a service-role key in this project.
3. Run the migrations in order in the Supabase SQL Editor: `supabase/migrations/202610250001_initial_schema.sql`, `supabase/migrations/202610270001_add_showcase_images.sql`, `supabase/migrations/202611290001_self_service_cards.sql`, `supabase/migrations/202612020001_customer_card_lifecycle.sql`, `supabase/migrations/202612020002_public_customer_portal_separation.sql`, `supabase/migrations/202612030001_customer_account_roles.sql`, `supabase/migrations/202612030002_card_editor_defaults.sql`, `supabase/migrations/202612030003_profile_contacts_and_showcase_details.sql`, `supabase/migrations/202612030004_optional_profile_social_colors.sql`, `supabase/migrations/202612040001_activation_code_validation.sql`, then `supabase/migrations/202612040002_profile_payments_and_gaming.sql`.
4. The checked-in `supabase/config.toml` disables email confirmations for Supabase CLI-managed configuration. Deploying the frontend or running SQL migrations does not change an existing hosted project's Auth settings: in that project's **Authentication → Providers → Email**, disable **Confirm email** so password signup returns a session without sending email. An `email rate limit exceeded` activation error means the hosted project is still attempting to send an Auth email; stop retrying until this setting is changed. In **Authentication → Users**, create the first administrator with a strong password.
5. In the SQL Editor, grant that account the administrator role:

   ```sql
   insert into public.admin_users (user_id)
   select id
   from auth.users
   where email = 'admin@example.com';
   ```

   Replace the email with the account you created. Adding an administrator is an explicit, trusted-operator action; there is no public registration page.
6. Install dependencies and start Vite:

   ```sh
   npm install
   npm run dev
   ```

## Security and data behavior

- Admin pages require both a Supabase session and membership in `public.admin_users`. Database row-level security enforces administrator access to management, analytics, and NFC data.
- To create a customer-claimable card, open **Card inventory** and choose **Create unclaimed card**. Do not use **Create admin-managed card** for this workflow. The new card starts as `self-service` / `unclaimed`; copy its one-time activation code from the result dialog and share it separately from the permanent public URL. The code cannot be retrieved after closing the dialog.
- Self-service activation codes use eight unambiguous uppercase letters/numbers displayed as `ABCD-7K9M`. Input is normalized to uppercase with formatting hyphens removed. Admins can view a code's status and reissue it while a card is still unclaimed; reissuing revokes the prior code. Five failed attempts for the same account/card pair trigger a 15-minute lockout.
- The permanent public URL is generated as `/<slug>` and is immutable for self-service cards. Previously programmed `/card/<slug>` links remain available. Customers change the display name in the customer editor without changing their NFC/QR URL.
- Customers sign in at `/login` (also available at `/account/login`) and manage cards from `/my-card`. The dashboard's **Edit My Card** action opens the existing editor; `/my-card/edit` resolves automatically when the account owns exactly one card. Account settings are available at `/account/settings`.
- Public profiles are served by a restricted database function that returns only published, active profile fields. Anonymous users cannot query customer card rows directly. Authenticated customers can read and update only their own cards; administrators retain full management access.
- Public profile fields are optional. Customers may publish a card with only social profiles, Showcase photos, or other selected details; the permanent URL slug and account security checks remain required.
- Payment and gaming entries are saved on their owning card. Payment account details become public only when that card is published; public QR media is available only for published profiles, while editor access remains owner-scoped. Customer QR uploads are restricted to the owner's card media path, and the database enforces the two-method limit.
- Customer activation requires Email sign-ups enabled and **Confirm email** disabled in Supabase Auth. With confirmations disabled, signup returns an authenticated session and activation continues without sending a confirmation email. Existing unverified accounts should use the existing-account sign-in option after applying the setting; do not register a duplicate account.
- Anonymous users can read only published digital cards. Profile media is stored in a private bucket and is signed only when an administrator or a published card is authorized to view it.
- The profile view RPC records only the card, timestamp, and explicit `direct`, `qr`, or `nfc` attribution; it does not store visitor IP addresses or identities.
- QR codes use each published card's actual deployment origin and URL. NFC tags are programmed separately with a compatible device; the site does not claim to write to hardware.
- Configure a single-page-app fallback to `index.html` with the hosting provider so routes such as `/alex-santos` and existing `/card/alex-santos` links work on direct visits.
- Configure Supabase Auth's allowed redirect URLs for the local and production origins before deployment.

## Available commands

- `npm run dev` — local development server
- `npm run build` — production build
- `npm run preview` — preview the production build
- `npm run lint` — Oxlint
