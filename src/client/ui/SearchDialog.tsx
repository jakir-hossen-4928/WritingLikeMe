import { Search, History } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Modal } from "./Modal.tsx";
import { usePreferences } from "./Preferences.tsx";
import { accountRequest, useAccount } from "../account/session.ts";
import type { DraftHistoryItem } from "../../shared/account.ts";

export function SearchDialog({
	open,
	setOpen,
	openDraft,
}: {
	open: boolean;
	setOpen: (open: boolean) => void;
	openDraft: (draft: DraftHistoryItem) => void;
}) {
	const { locale } = usePreferences();
	const ar = locale === "ar";
	const { session } = useAccount();
	const [query, setQuery] = useState("");
	const normalized = query.trim().toLocaleLowerCase(locale);
	const [result, setResult] = useState<{
		term: string;
		items: DraftHistoryItem[];
		error: boolean;
	} | null>(null);
	useEffect(() => {
		if (!open || !session?.profile) {
			setResult(null);
			return;
		}
		const abort = new AbortController();
		async function loadHistory() {
			const items: DraftHistoryItem[] = [];
			let cursor = "";
			while (!abort.signal.aborted) {
				const page = await accountRequest<DraftHistoryItem[]>(
					"/api/v1/me/history" + cursor,
					"GET",
					undefined,
					abort.signal,
				);
				items.push(
					...page.filter(
						(item) =>
							item.text.toLocaleLowerCase(locale).includes(normalized) ||
							item.input?.toLocaleLowerCase(locale).includes(normalized),
					),
				);
				const last = page.at(-1);
				if (!last || page.length < 50 || !normalized || items.length >= 50) break;
				const next = "?before=" + encodeURIComponent(last.createdAt + ":" + last.id);
				if (next === cursor) break;
				cursor = next;
			}
			if (!abort.signal.aborted)
				setResult({ term: normalized, items: items.slice(0, 50), error: false });
		}
		const timer = window.setTimeout(
			() => {
				void loadHistory().catch(() => {
					if (!abort.signal.aborted) setResult({ term: normalized, items: [], error: true });
				});
			},
			normalized ? 180 : 0,
		);
		return () => {
			window.clearTimeout(timer);
			abort.abort();
		};
	}, [open, session?.profile, normalized, locale]);
	const current = result?.term === normalized ? result : null;

	return (
		<Modal
			open={open}
			onOpenChange={setOpen}
			title={ar ? "البحث في الرسائل" : "Search messages"}
			description={ar ? "ابحث في المسودات المحفوظة." : "Search your saved drafts."}
			className="search-dialog"
		>
			<label className="search-input">
				<Search size={19} />
				<input
					type="search"
					aria-label={ar ? "البحث في السجل" : "Search history"}
					placeholder={ar ? "ابحث في الرسائل…" : "Search your messages…"}
					value={query}
					maxLength={200}
					onChange={(e) => setQuery(e.target.value)}
				/>
			</label>
			<div className="search-results">
				{!session?.profile ? (
					<p>{ar ? "سجّل الدخول لعرض السجل." : "Sign in to search your history."}</p>
				) : !current ? (
					<p role="status">{ar ? "جارٍ البحث…" : "Searching…"}</p>
				) : current.error ? (
					<p role="alert">{ar ? "تعذّر تحميل السجل." : "Could not load history."}</p>
				) : current.items.length ? (
					<ul>
						{current.items.map((item) => (
							<li key={item.id}>
								<button
									className="saved-result"
									dir="auto"
									onClick={() => {
										setOpen(false);
										openDraft(item);
									}}
								>
									{item.text}
								</button>
							</li>
						))}
					</ul>
				) : (
					<div className="empty-state">
						<History size={26} />
						<p>
							{query
								? ar
									? "لا توجد نتائج"
									: "No matching messages"
								: ar
									? "لا توجد مسودات محفوظة"
									: "No saved drafts"}
						</p>
					</div>
				)}
			</div>
			{session?.profile && (
				<footer className="search-footer">
					<Link to="/$section" params={{ section: "history" }} onClick={() => setOpen(false)}>
						{ar ? "افتح سجل الرسائل" : "Open message history"}
					</Link>
				</footer>
			)}
		</Modal>
	);
}

export function SavedDraft({ item, close }: { item: DraftHistoryItem | null; close: () => void }) {
	const { locale } = usePreferences();
	const ar = locale === "ar";
	return (
		<Modal
			open={!!item}
			onOpenChange={(open) => {
				if (!open) close();
			}}
			title={ar ? "مسودة محفوظة" : "Saved draft"}
			description={item ? new Date(item.createdAt).toLocaleString(locale) : ""}
		>
			<div className="saved-draft">
				{item?.input && (
					<section>
						<h3>{ar ? "المدخلات" : "Your input"}</h3>
						<p dir="auto">{item.input}</p>
					</section>
				)}
				<section>
					<h3>{ar ? "الرسالة المولّدة" : "Generated message"}</h3>
					<p dir="auto">{item?.text}</p>
				</section>
			</div>
		</Modal>
	);
}
