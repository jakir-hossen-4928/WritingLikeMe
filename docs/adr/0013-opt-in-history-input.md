# ADR 0013 — Input in opt-in draft history

A saved draft previously contained just the generated text. History now preserves the input associated with a completed generation, under the existing opt-in preference. The rest of the request and provider configuration remain outside the saved record.

A nullable column in saved_outputs keeps input and output subject to the same owner scope, retention, deletion and export. A null value represents a draft saved before migration or by an earlier Worker version. The UI and privacy notice disclose the expanded history contents. No input is retained by this flow if history is disabled or generation fails.

Apply 0006_history_input.sql before deploying a Worker version that reads this column. The previous Worker can still write rows without it during rollback.
