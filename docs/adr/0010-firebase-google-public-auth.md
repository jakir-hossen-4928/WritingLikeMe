# ADR 0010 — Firebase Google authentication and public workspaces

Status: Accepted | Supersedes ADR 0002 and ADR 0009's identity decisions

WritingLikeMe accepts public Google registration through Firebase Authentication. The browser uses the modular Firebase SDK for session persistence, token refresh, popup sign-in, reauthentication, and sign-out. Firebase is used only for identity. Workers, D1, Workers AI, and observability remain on Cloudflare.

TanStack Start renders a public shell containing no authenticated data. Every private API verifies the Firebase bearer token against Google rotating signing keys, the fixed issuer and audience, and the verified Google identity. Firebase account lookup checks revocation, then D1 enforces account status and role. Browser route guards control the visible UI.

Public accounts are keyed by Firebase UID and start as User. Migration 0003 adds a personal workspace and platform role without assigning roles to public users or merging legacy accounts by email. Team authorization continues to use the existing organization membership relation. Platform administrator changes require a separate privileged provisioning procedure.

Cloudflare remains the only application data store. User exports are bounded. Deletion requires a recent Google sign-in, atomically removes private D1 content, and requests deletion of the Firebase identity. An anonymized D1 tombstone prevents old tokens from recreating an account.
