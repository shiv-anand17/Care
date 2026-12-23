<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Care structure
- Demo data lives in `src/data/mock.ts`; data that changes during a demo goes through the in-memory store in `src/lib/demo-store.ts`. Why: there is no backend yet, and one store lets the patient and doctor previews show the same records.
- Sign-in is simulated in `src/components/auth/AuthForm.tsx` with rules in `src/lib/auth-schemas.ts`. Why: the user asked for a front-end-only preview; swap in real accounts when a backend is added.
- Navigation uses TanStack Router file routes (`patient.*.tsx`, `doctor.*.tsx` under layout routes), not React Router. Why: the router is fixed by the stack.
- The app name, tagline and contact email live in `src/lib/brand.ts`, and the logo is drawn only by `src/components/Logo.tsx`. Why: one place to change branding for every page and portal.
- Each portal is a layout route with its own `<role>.*.tsx` pages wrapped in `DashboardShell`; new portals follow the same shape. Why: patient, doctor and later admin portals stay separate and consistent.
