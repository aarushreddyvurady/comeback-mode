# Comeback Mode — Hevy developer app setup

Copy-paste values for https://developers.hevy.com/apps
(One app per developer account, so use these exact values.)

## App fields

- **Name:** Comeback Mode
- **Description:** Comeback Mode helps you ramp back into training after a break. It reads your Hevy workout history to see how long you've been away and what you were lifting, then builds a week-by-week comeback plan. It only creates a routine in Hevy after you approve it. Not affiliated with Hevy.
- **Scopes (tick only these four):**
  - `read-workout`
  - `read-routine`
  - `modify-routine`
  - `read-exercise`
- **Redirect URIs:**
  - `http://localhost:8000/oauth/callback` (local testing)
  - Production redirect URI to add once hosting is chosen, e.g.
    `https://<our-app-domain>/oauth/callback`
- **Webhook URL:** leave blank for now (optional; can add later)

## After creating the app

You will get a **client ID** and a **client secret**.

- Do NOT paste the client secret into chat, code, or the repo.
- It goes only into the hosting provider's environment-variable settings as
  `HEVY_CLIENT_SECRET`. The client ID goes in as `HEVY_CLIENT_ID`.
- Tell Muse only: "app created" + whether the form let you add the
  localhost redirect URI, and any field that looked different from this sheet.

## Why these scopes

- `read-workout`: find last workout date + pre-break working weights
- `read-routine`: see the user's usual split/routines
- `modify-routine`: create the approved comeback routine (only write)
- `read-exercise`: map exercises correctly when building the routine

No workout editing, no body measurements, no profile scope — least privilege.
