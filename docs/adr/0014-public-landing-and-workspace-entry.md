# ADR 0014 — Public landing page and workspace entry

Use the root route for a server-rendered, public product page. Route sign-in through /login and writing through /workspace. The Firebase observer and authenticated session endpoint still determine where the browser goes after sign-in. The older /sign-in route remains an entry alias in the application.

Public SSR does not assume a Firebase session. Split authentication and workspace code from the public entry, and serve only illustrative landing examples and public assets. Backend API authorizers and ownership checks continue to enforce access. Private responses carry noindex, and the sitemap lists only the public index.
