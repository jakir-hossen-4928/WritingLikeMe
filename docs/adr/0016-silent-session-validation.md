# ADR 0016 — Silent session validation

The browser previously used the last verified Firebase ID token expiry as a timer to clear the entire application session. Losing the session snapshot unmounted the protected shell and destroyed local form and stream state. The same could occur when verification failed after the stored expiry during a temporary outage.

The root provider retains the last verified session while the same Firebase user is renewing credentials or encountering a recoverable failure. A single token observer, a foreground timer and resume events share one validation request. Recoverable failures back off. The Worker remains responsible for validating every private request.

The client shares credential renewal across concurrent requests. It retries a rejected safe read once and leaves side-effecting requests for the user to retry explicitly. Confirmed invalid credentials or suspension clear the provider and send users to the landing page. User switches and logout abort the old identity's requests and discard private UI state. Unsent drafts remain in memory so the browser cannot recover them from another session or account.
