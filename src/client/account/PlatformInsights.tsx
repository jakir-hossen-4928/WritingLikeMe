import type { PlatformSettings } from "../../shared/platform.ts";
import type { ReactNode } from "react";

export type UsageRow = {
	label?: string | null;
	day?: number;
	requests: number;
	successful: number;
	failed: number;
	cancelled: number;
	latencyMs: number | null;
	firstTokenMs: number | null;
	inputTokens: number | null;
	outputTokens: number | null;
	neurons: number | null;
	unmeasured: number;
};
export type Insights = {
	checkedAt: number;
	resetAt: number;
	accounts: { newToday: number; newMonth: number; activeToday: number; activeMonth: number };
	generations: {
		total: number;
		today: number;
		successful: number;
		failed: number;
		latencyMs: number | null;
	};
	invocations: UsageRow;
	daily: UsageRow[];
	models: UsageRow[];
	features: UsageRow[];
	providers: UsageRow[];
	people: UsageRow[];
	learning: {
		enabled: number;
		profiles: number;
		corrections: number;
		suggestions: number;
		accepted: number;
		rejected: number;
	};
	languages: { language: string; corrections: number }[];
	billing: {
		pricing: {
			model: string;
			source: string;
			version: string;
			inputPerMillion: number;
			outputPerMillion: number;
			dailyFree: number;
			dollarsPerThousand: number;
			subscriptionFloor: number;
		};
		neuronsToday: number;
		unknownToday: number;
		freeRemainingToday: number;
		grossCostToday: number;
		overageToday: number;
		overageMonth: number;
		overageLastMonth: number;
		previousMonthNeurons: number;
		projected: number;
		days: (UsageRow & { estimatedOverage: number })[];
	};
};
export type CloudflareHealth =
	| { status: "available"; checkedAt: number; requests: number; errors: number }
	| { status: "not-configured" | "unavailable" };

export function AdminMetrics({ rows }: { rows: readonly (readonly [string, ReactNode])[] }) {
	return (
		<dl className="admin-metrics">
			{rows.map(([key, value]) => (
				<div key={key}>
					<dt>{key}</dt>
					<dd>{value}</dd>
				</div>
			))}
		</dl>
	);
}

const featureLabels: Record<string, string> = {
	standard: "Draft",
	rewrite: "Rewrite",
	shorter: "Shorten",
	longer: "Expand",
	translate: "Translate",
	tone: "Tone adjustment",
	improve: "Improve",
	learning: "Learning analysis",
	regenerate: "Regenerate",
};
export function PlatformInsights({
	view,
	data,
	cloudflare,
	aiConfigured,
	geminiConfigured,
	locale,
	settings,
}: {
	view: string;
	data: Insights;
	cloudflare: CloudflareHealth | null;
	aiConfigured: boolean;
	geminiConfigured: boolean;
	locale: string;
	settings?: PlatformSettings | null;
}) {
	const digits = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
	const dollars = new Intl.NumberFormat(locale, {
		style: "currency",
		currency: "USD",
		maximumFractionDigits: 4,
	});
	const time = new Intl.DateTimeFormat(locale, {
		dateStyle: "medium",
		timeStyle: "short",
		timeZone: "UTC",
	});
	const n = (value: number | null) => (value === null ? "Unavailable" : digits.format(value));
	const ms = (value: number | null) => (value === null ? "Unavailable" : n(value) + " ms");
	const b = data.billing;
	const pricing = b.pricing;
	const budget = settings?.free_protection ? settings.day_neurons : null;
	const usedPercent = budget ? (b.neuronsToday / budget) * 100 : 0;
	const threshold = [100, 90, 75, 50].find((value) => usedPercent >= value);

	function chart(title: string, rows: UsageRow[], money = false) {
		const max = Math.max(1, ...rows.map((row) => (money ? (row.neurons ?? 0) : row.requests)));
		return (
			<section className="admin-subsection">
				<h3>{title}</h3>
				{rows.length === 0 ? (
					<p>No metered events in this period.</p>
				) : (
					<ol className="admin-chart">
						{rows.map((row) => {
							const value = money ? (row.neurons ?? 0) : row.requests;
							return (
								<li key={row.day}>
									<span>
										{row.day === undefined
											? ""
											: new Intl.DateTimeFormat(locale, {
													month: "short",
													day: "numeric",
													timeZone: "UTC",
												}).format(row.day)}
									</span>
									<span className="admin-chart-track" aria-hidden="true">
										<i style={{ width: (value / max) * 100 + "%" }} />
									</span>
									<b>{n(value)}</b>
								</li>
							);
						})}
					</ol>
				)}
			</section>
		);
	}
	function breakdown(title: string, rows: UsageRow[]) {
		return (
			<section className="admin-subsection">
				<h3>{title}</h3>
				{rows.length === 0 ? (
					<p>No metered events in this period.</p>
				) : (
					<div className="admin-table-wrap">
						<table className="admin-table">
							<thead>
								<tr>
									<th scope="col">Group</th>
									<th scope="col">Calls</th>
									<th scope="col">Success</th>
									<th scope="col">Failed</th>
									<th scope="col">Input</th>
									<th scope="col">Output</th>
									<th scope="col">Est. Neurons</th>
									<th scope="col">Est. gross cost</th>
									<th scope="col">Mean time</th>
								</tr>
							</thead>
							<tbody>
								{rows.map((row) => (
									<tr key={row.label ?? "deleted"}>
										<th scope="row">
											{row.label ? (featureLabels[row.label] ?? row.label) : "Deleted account"}
										</th>
										<td>{n(row.requests)}</td>
										<td>{n(row.successful)}</td>
										<td>{n(row.failed)}</td>
										<td>{n(row.inputTokens)}</td>
										<td>{n(row.outputTokens)}</td>
										<td>{n(row.neurons)}</td>
										<td>
											{row.label === "gemini" || row.label?.startsWith("gemini-")
												? "User-funded"
												: row.neurons === null
													? "Unavailable"
													: dollars.format((row.neurons / 1000) * pricing.dollarsPerThousand)}
										</td>
										<td>{ms(row.latencyMs)}</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				)}
			</section>
		);
	}
	if (view === "overview")
		return (
			<section className="admin-sheet">
				<h2>Platform activity</h2>
				<AdminMetrics
					rows={[
						["New today (UTC)", n(data.accounts.newToday)],
						["New this month", n(data.accounts.newMonth)],
						["Active today", n(data.accounts.activeToday)],
						["Active this month", n(data.accounts.activeMonth)],
						["All generations", n(data.generations.total)],
						["Generations today", n(data.generations.today)],
						["Successful in range", n(data.generations.successful)],
						["Failed in range", n(data.generations.failed)],
						["Mean generation time", ms(data.generations.latencyMs)],
						["App Neurons today", n(b.neuronsToday)],
						["Est. free remaining", n(b.freeRemainingToday)],
						["Est. overage today", dollars.format(b.overageToday)],
						["Est. overage this month", dollars.format(b.overageMonth)],
					]}
				/>
				<p>
					Activity uses the most recent sign-in and recorded generation attempts. Periods use UTC.
					Estimates cover this application.
				</p>
				{chart("Daily provider calls", data.daily)}
			</section>
		);
	if (view === "usage")
		return (
			<section className="admin-sheet">
				<h2>AI usage</h2>
				<AdminMetrics
					rows={[
						["Provider calls", n(data.invocations.requests)],
						["Successful", n(data.invocations.successful)],
						["Failed", n(data.invocations.failed)],
						["Cancelled", n(data.invocations.cancelled)],
						["Input tokens", n(data.invocations.inputTokens)],
						["Output tokens", n(data.invocations.outputTokens)],
						["Mean provider time", ms(data.invocations.latencyMs)],
						["Mean time to first token", ms(data.invocations.firstTokenMs)],
					]}
				/>
				<p>
					Token totals and first-token timing include calls that reported those measurements. Gemini
					calls use personal keys.
				</p>
				{chart("Daily provider calls", data.daily)}
				{breakdown("Providers", data.providers)}
				{breakdown("Models", data.models)}
				{breakdown("Features", data.features)}
				{breakdown("Users by internal ID", data.people)}
			</section>
		);
	if (view === "costs")
		return (
			<section className="admin-sheet">
				<h2>Costs &amp; billing</h2>
				{budget && (
					<p role="status">
						Free Plan Protection · {n(b.neuronsToday)} of {n(budget)} estimated daily Neurons used (
						{n(usedPercent)}%).{" "}
						{threshold !== undefined
							? "Reached the " + threshold + "% threshold."
							: "Below the first usage threshold."}
					</p>
				)}

				<AdminMetrics
					rows={[
						["Cloudflare plan", "Unverified"],
						["Free daily allocation", n(pricing.dailyFree)],
						["App Neurons today", n(b.neuronsToday)],
						["Est. free remaining", n(b.freeRemainingToday)],
						["App share of allocation", n((b.neuronsToday / pricing.dailyFree) * 100) + "%"],
						["Est. billable Neurons today", n(Math.max(0, b.neuronsToday - pricing.dailyFree))],
						["Est. overage today", dollars.format(b.overageToday)],
						["Est. overage this month", dollars.format(b.overageMonth)],
						["Est. gross inference today", dollars.format(b.grossCostToday)],
						["Est. previous month", dollars.format(b.overageLastMonth)],
						["Previous month Neurons", n(b.previousMonthNeurons)],
						["Projected month", dollars.format(b.projected)],
						["Calls using reservations today", n(b.unknownToday)],
						["Next reset (UTC)", time.format(data.resetAt)],
					]}
				/>
				<p>
					Estimates use WritingLikeMe activity. Unmeasured platform calls use their reserved
					estimate. Daily overages are added across the month.
				</p>
				<p>
					Workers Paid starts at {dollars.format(pricing.subscriptionFloor)} per month. Standard
					overage uses {dollars.format(pricing.dollarsPerThousand)} per 1,000 Neurons.{" "}
					<a href={pricing.source}>Cloudflare pricing</a> · Verified {pricing.version}
				</p>
				{chart("Daily estimated Neurons", b.days, true)}
				{breakdown("Estimated usage by model", data.models)}
				{breakdown("Estimated usage by feature", data.features)}
			</section>
		);
	if (view === "models")
		return (
			<section className="admin-sheet">
				<h2>AI models</h2>
				<h3>Gemma 4 26B · Workers AI</h3>
				<p>
					{pricing.model} · Streaming · Eligible for standard free allocation. Binding{" "}
					{aiConfigured ? "configured" : "unavailable"}.
				</p>
				<p>
					{n(pricing.inputPerMillion)} input and {n(pricing.outputPerMillion)} output Neurons per
					million tokens.
				</p>
				<h3>Gemini 3.5 Flash-Lite · Google Gemini</h3>
				<p>
					gemini-3.5-flash-lite · Streaming · User-funded key. Key storage{" "}
					{geminiConfigured ? "configured" : "unavailable"}.
				</p>
				<p>
					Each provider uses its reviewed model. Provider failures never switch to another provider.
				</p>
				{breakdown("Recorded model usage", data.models)}
			</section>
		);
	if (view === "learning") {
		const l = data.learning;
		return (
			<section className="admin-sheet">
				<h2>Learning analytics</h2>
				<AdminMetrics
					rows={[
						["Learning enabled", n(l.enabled)],
						["Writing profiles", n(l.profiles)],
						["Submitted corrections", n(l.corrections)],
						["Suggested preferences", n(l.suggestions)],
						["Accepted", n(l.accepted)],
						["Rejected", n(l.rejected)],
						[
							"Acceptance rate",
							l.accepted + l.rejected
								? n((l.accepted / (l.accepted + l.rejected)) * 100) + "%"
								: "No decisions",
						],
					]}
				/>
				<ul>
					{data.languages.map((row) => (
						<li key={row.language}>
							{new Intl.DisplayNames([locale], { type: "language" }).of(row.language)} ·{" "}
							{n(row.corrections)}
						</li>
					))}
				</ul>
				<p>Counts include correction records still retained by the application.</p>
			</section>
		);
	}
	if (view === "health")
		return (
			<section className="admin-sheet">
				<h2>System health</h2>
				<AdminMetrics
					rows={[
						["D1 connectivity", "Query succeeded"],
						["Checked (UTC)", time.format(data.checkedAt)],
						["Workers AI binding", aiConfigured ? "Configured" : "Unavailable"],
						["Gemini key storage", geminiConfigured ? "Configured" : "Unavailable"],
						["Recorded failed AI calls", n(data.invocations.failed)],
						["Recorded cancelled AI calls", n(data.invocations.cancelled)],
						["Mean provider time", ms(data.invocations.latencyMs)],
					]}
				/>
				<h3>Cloudflare Worker requests · last 24 hours</h3>
				{cloudflare?.status === "available" ? (
					<AdminMetrics
						rows={[
							["Requests", n(cloudflare.requests)],
							["Errors", n(cloudflare.errors)],
							["Checked (UTC)", time.format(cloudflare.checkedAt)],
						]}
					/>
				) : (
					<p>
						{cloudflare?.status === "unavailable"
							? "Cloudflare analytics did not return a usable response."
							: "Cloudflare analytics credentials are not configured."}
					</p>
				)}
				<p>
					Provider configuration is checked without an inference request. Firebase and provider
					uptime are not measured by this page.
				</p>
			</section>
		);
	return null;
}
