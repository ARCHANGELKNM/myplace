This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://github.com/vercel/next.js/tree/canary/packages/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.js`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Authentication (Kinde)

Auth uses `@kinde-oss/kinde-auth-nextjs`. Copy `.env.example` to `.env.local` and fill in the
Kinde values, and allow `http://localhost:3000/api/auth/kinde_callback` as a redirect URL in
the Kinde dashboard.

- `/api/auth/*` — Kinde route handler (login, register, logout, callback)
- `src/proxy.js` — optimistic protection for `/dashboard` and `/landlord/dashboard`
- `src/app/dashboard/page.js` — server-side verification via `requireRole()` in `src/lib/auth.js`
- `KindeProvider` in `src/app/layout.js` powers `useKindeBrowserClient()` in client components
  (`Nav`, `ViewingForm`, `PlanCta`, `FooterAuth`, shortlist) and the `LoginLink` / `RegisterLink`
  / `LogoutLink` components

Public pages (`/`, `/tenant`, `/tenant/[id]`) stay browsable without an account. The landlord
dashboard requires sign-in; viewing bookings and the shortlist use the signed-in user when
available (prefilled details, per-account shortlist/storage) and still work anonymously.

## Roles (Kinde)

Role keys used by the app (see `src/lib/roles.js`): `tenant`, `landlord`. A landlord is an
individual user, not an organization — anyone can pick the landlord role themselves. There is no
app-level `admin` role and no in-app admin interface: administration happens in Kinde itself
(see "Admin" below).

The landlord dashboard (`/dashboard`, `/landlord/dashboard`) requires the `landlord` role.
Enforcement is server-side via `requireRole()` in `src/lib/auth.js` (reading `getRoles()`), with
Nav/Hero/Plans showing role badges and routing non-landlords to `/onboarding`.

Roles come from two sources, merged by `getCurrentRoleKeys()`:

1. **Self-serve (default):** on `/onboarding` the signed-in user picks "I'm a tenant" or "I'm a
   landlord" themselves — no approval or organization needed. The choice is stored in the
   `nestora-user-role` cookie (set by the `chooseRole` server action) and unlocks the dashboard
   immediately for landlords. It's remembered on that browser. Register links can also record
   intent before redirecting to Kinde (landlord CTAs in Nav/Plans, tenant account creation in
   the viewing form set the short-lived `nestora-intended-role` cookie); after account creation
   the user lands on `/onboarding` with that choice pre-highlighted to confirm, and confirming
   clears the intent cookie.
2. **Kinde-assigned (authoritative):** roles created in the Kinde dashboard and assigned to a
   user are read from the access token and always honored. To use these: **Settings → User
   management → Roles → Add role** with keys `tenant`/`landlord`; **Settings → Applications →
   your app → Tokens** → switch on the **Roles** claim for access tokens; **Users → select a
   user → Roles** → switch on `landlord` (the user must belong to an organization there).
   Applies from the next sign-in.

## Admin (Kinde, not in-app)

There is deliberately no admin UI in this app — Kinde's built-in surfaces cover it:

- **Kinde dashboard** (`app.kinde.com`) is the admin console: view/suspend/delete users,
  assign roles, manage organizations and applications. Anyone with team access to the Kinde
  business can do this there; no Nestora code involved.
- **Kinde portal** is the user-facing account area: the account menu's **Manage account** link
  (`PortalLink` → `/api/auth/portal`) sends signed-in users to their Kinde-hosted portal to
  manage their profile/account instead of a custom profile page. Enable the portal for the app
  in Kinde (**Settings → Applications → your app → Portal / self-service portal**) for the link
  to land somewhere useful.

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
