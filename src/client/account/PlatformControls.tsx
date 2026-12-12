import { useState } from "react";
import type { PlatformSettings } from "../../shared/platform.ts";
import { Modal } from "../ui/Modal.tsx";
import { accountRequest } from "./session.ts";
import { reauthenticateGoogle } from "./firebase-auth.ts";

const flags = [
	["registration", "Public registration"],
	["generation", "AI generation"],
	["learning", "Personalized learning"],
	["history", "Save new history"],
	["workers_ai", "Workers AI and Gemma 4"],
	["gemini", "Personal Gemini keys and Gemini 3.5 Flash-Lite"],
	["maintenance", "Maintenance mode"],
] as const;
const limits = [
	["day_neurons", "Daily application Neuron budget", 1, 10_000],
	["month_budget_cents", "Monthly gross inference cap (USD cents, 0 disables)", 0, 10_000_000],
	["workers_daily", "Daily Workers AI calls (0 disables)", 0, 100_000],
	["gemini_daily", "Daily Gemini calls (0 disables)", 0, 100_000],
	["feature_daily", "Daily calls per feature per person (0 disables)", 0, 100_000],
	["monthly_requests", "Monthly provider calls per person (0 disables)", 0, 100_000],
	["daily_tokens", "Daily tokens per person (0 disables)", 0, 10_000_000],
	["concurrent_requests", "Concurrent provider calls per person", 1, 10],
	["max_input", "Max generation input characters", 1, 4000],
	["max_output", "Max generated tokens", 32, 1024],
] as const;

export function PlatformControls({
	view,
	settings,
	reload,
}: {
	view: string;
	settings: PlatformSettings;
	reload: () => void;
}) {
	const [draft, setDraft] = useState(settings);
	const [confirm, setConfirm] = useState(false);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState("");
	async function submit() {
		setBusy(true);
		setError("");
		try {
			await reauthenticateGoogle();
			await accountRequest("/api/v1/platform/admin/settings", "PATCH", draft);
			setConfirm(false);
			reload();
		} catch {
			setError("Could not save settings. Refresh to check for a newer revision, then retry.");
		} finally {
			setBusy(false);
		}
	}
	return (
		<section className="admin-sheet">
			<h2>
				{view === "limits"
					? "Usage limits"
					: view === "flags"
						? "Feature management"
						: "Platform settings"}
			</h2>
			<form
				className="admin-controls"
				onSubmit={(event) => {
					event.preventDefault();
					setConfirm(true);
				}}
			>
				{view !== "flags" && (
					<>
						<label className="account-check">
							<input
								type="checkbox"
								checked={draft.free_protection}
								onChange={(event) => setDraft({ ...draft, free_protection: event.target.checked })}
							/>
							Free Plan Protection
						</label>
						<p>
							Limits this application’s Workers AI reservations. Other applications may use the same
							Cloudflare allocation.
						</p>
						<div className="account-fields">
							{limits.map(([key, label, min, max]) => (
								<label key={key}>
									{label}
									<input
										type="number"
										min={min}
										max={max}
										required
										value={draft[key]}
										onChange={(event) => setDraft({ ...draft, [key]: event.target.valueAsNumber })}
									/>
								</label>
							))}
						</div>
					</>
				)}
				{view !== "limits" && (
					<div className="admin-flag-grid">
						{flags.map(([key, label]) => (
							<label key={key} className="account-check">
								<input
									type="checkbox"
									checked={draft[key]}
									onChange={(event) => setDraft({ ...draft, [key]: event.target.checked })}
								/>
								{label}
							</label>
						))}
					</div>
				)}
				<button
					className="control primary"
					disabled={busy || JSON.stringify(settings) === JSON.stringify(draft)}
				>
					Review changes
				</button>
			</form>
			<Modal
				open={confirm}
				onOpenChange={(open) => {
					if (!busy) setConfirm(open);
				}}
				title="Confirm platform changes"
				description="These changes apply to new requests. Google will ask you to confirm your identity."
			>
				<div className="modal-actions button-row">
					<button
						type="button"
						className="control"
						onClick={() => setConfirm(false)}
						disabled={busy}
					>
						Cancel
					</button>
					<button
						type="button"
						className="control primary"
						onClick={() => void submit()}
						disabled={busy}
					>
						{busy ? "Saving…" : "Confirm and save"}
					</button>
					{error && <p role="alert">{error}</p>}
				</div>
			</Modal>
		</section>
	);
}
