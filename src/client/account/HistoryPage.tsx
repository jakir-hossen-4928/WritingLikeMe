import { Modal } from "../ui/Modal.tsx";
import { History, Search } from "lucide-react";
import { SavedDraft } from "../ui/SearchDialog.tsx";
import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { DraftHistoryItem } from "../../shared/account.ts";
import { usePreferences } from "../App.tsx";
import { accountRequest, useAccount } from "./session.ts";

export function HistoryPage() {
	const { locale } = usePreferences();
	const { session } = useAccount();
	const [query, setQuery] = useState("");
	const [opened, setOpened] = useState<DraftHistoryItem | null>(null);
	const [messages, setMessages] = useState<DraftHistoryItem[] | null>(null);
	const [failed, setFailed] = useState(false);
	const [more, setMore] = useState(false);
	const [loadingMore, setLoadingMore] = useState(false);
	const [confirm, setConfirm] = useState<{ id: string } | { all: true } | null>(null);
	const [deleting, setDeleting] = useState(false);
	const [deleteFailed, setDeleteFailed] = useState(false);
	const actorId = session?.actor.id;
	useEffect(() => {
		if (!actorId) return;
		const abort = new AbortController();
		void accountRequest<DraftHistoryItem[]>("/api/v1/me/history", "GET", undefined, abort.signal)
			.then((items) => {
				if (!abort.signal.aborted) {
					setMessages(items);
					setMore(items.length === 50);
				}
			})
			.catch(() => {
				if (!abort.signal.aborted) setFailed(true);
			});
		return () => abort.abort();
	}, [actorId]);
	const ar = locale === "ar";
	async function deleteDrafts() {
		if (!confirm || deleting || loadingMore) return;
		setDeleting(true);
		setDeleteFailed(false);
		try {
			await accountRequest("/api/v1/me/history", "DELETE", confirm);
			setConfirm(null);
			window.dispatchEvent(new Event("wlm-history-changed"));
			if ("all" in confirm) {
				setMessages([]);
				setMore(false);
			} else {
				const remaining = messages?.filter((item) => item.id !== confirm.id) ?? [];
				setMessages(remaining);
				if (!remaining.length && more) {
					try {
						const items = await accountRequest<DraftHistoryItem[]>("/api/v1/me/history");
						setMessages(items);
						setMore(items.length === 50);
					} catch {
						setFailed(true);
					}
				}
			}
		} catch {
			setDeleteFailed(true);
		} finally {
			setDeleting(false);
		}
	}
	async function loadOlder() {
		if (!messages) return;
		const last = messages.at(-1);
		if (!last || loadingMore) return;
		setLoadingMore(true);
		setFailed(false);
		try {
			const before = encodeURIComponent(`${last.createdAt}:${last.id}`);
			const items = await accountRequest<DraftHistoryItem[]>(`/api/v1/me/history?before=${before}`);
			setMessages([...messages, ...items]);
			setMore(items.length === 50);
		} catch {
			setFailed(true);
		} finally {
			setLoadingMore(false);
		}
	}
	const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: "long" });
	const groups = new Map<string, DraftHistoryItem[]>();
	const normalized = query.trim().toLocaleLowerCase(locale);
	for (const item of messages ?? []) {
		if (
			!item.text.toLocaleLowerCase(locale).includes(normalized) &&
			!item.input?.toLocaleLowerCase(locale).includes(normalized)
		)
			continue;
		const day = dateFormat.format(item.createdAt);
		const group = groups.get(day);
		if (group) group.push(item);
		else groups.set(day, [item]);
	}
	return (
		<section className="tool-page history-page">
			<div className="tool-heading">
				<span className="tool-symbol">
					<History size={24} />
				</span>
				<h1>{ar ? "سجل الرسائل" : "Message History"}</h1>
			</div>
			<div className="history-filters">
				<label className="history-search">
					<Search size={18} />
					<input
						type="search"
						aria-label={ar ? "البحث في المسودات" : "Search saved messages"}
						placeholder={ar ? "ابحث في المسودات المحفوظة" : "Search saved drafts"}
						value={query}
						onChange={(event) => setQuery(event.target.value)}
					/>
				</label>
			</div>
			{session?.profile?.historyEnabled ? (
				<p>
					{ar
						? "تتوفر مدخلاتك والمسودات المكتملة هنا لمدة ٣٠ يومًا."
						: "Inputs and completed drafts are available here for 30 days."}
				</p>
			) : (
				<Link className="control" to="/account" hash="message-history-preferences">
					{ar ? "فعّل الحفظ التلقائي" : "Enable automatic history"}
				</Link>
			)}
			{!messages && !failed && <p role="status">{ar ? "جارٍ تحميل السجل…" : "Loading history…"}</p>}
			{failed && <p role="alert">{ar ? "تعذّر تحميل السجل." : "Could not load history."}</p>}
			{Boolean(messages?.length) && (
				<button
					className="control"
					type="button"
					disabled={deleting || loadingMore}
					onClick={() => {
						setDeleteFailed(false);
						setConfirm({ all: true });
					}}
				>
					{ar ? "امسح السجل" : "Clear history"}
				</button>
			)}
			{confirm && (
				<Modal
					open
					onOpenChange={(open) => {
						if (!open && !deleting) setConfirm(null);
					}}
					title={
						"all" in confirm
							? ar
								? "امسح السجل"
								: "Clear history"
							: ar
								? "احذف المسودة"
								: "Delete draft"
					}
					description={
						"all" in confirm
							? ar
								? "هل تريد حذف جميع المسودات المحفوظة؟"
								: "Delete all saved drafts?"
							: ar
								? "هل تريد حذف هذه المسودة؟"
								: "Delete this saved draft?"
					}
				>
					<div className="modal-actions button-row">
						<button
							className="control"
							type="button"
							disabled={deleting}
							onClick={() => setConfirm(null)}
						>
							{ar ? "إلغاء" : "Cancel"}
						</button>
						<button
							className="control danger"
							type="button"
							disabled={deleting}
							onClick={() => void deleteDrafts()}
						>
							{ar ? "أكّد الحذف" : "Confirm deletion"}
						</button>
						{deleteFailed && (
							<p role="alert">
								{ar ? "تعذّر الحذف. حاول مرة أخرى." : "Could not delete drafts. Try again."}
							</p>
						)}
					</div>
				</Modal>
			)}
			{messages?.length === 0 && (
				<p>
					{session?.profile?.historyEnabled
						? ar
							? "لا توجد مسودات محفوظة."
							: "No saved drafts."
						: ar
							? "سجل الرسائل متوقف"
							: "History is off"}
				</p>
			)}
			{normalized && messages?.length !== 0 && groups.size === 0 && (
				<p>{ar ? "لا توجد نتائج في الرسائل المعروضة." : "No matches in the loaded drafts."}</p>
			)}
			{Array.from(groups, ([day, items]) => (
				<section key={day} className="history-day">
					<h2>{day}</h2>
					{items.map((item) => (
						<article key={item.id} className="employee-row">
							<button
								type="button"
								className="saved-result"
								dir="auto"
								onClick={() => setOpened(item)}
							>
								{item.text}
							</button>
							<button
								className="text-button"
								type="button"
								disabled={deleting || loadingMore}
								onClick={() => {
									setDeleteFailed(false);
									setConfirm({ id: item.id });
								}}
							>
								{ar ? "احذف المسودة" : "Delete draft"}
							</button>
						</article>
					))}
				</section>
			))}
			<SavedDraft item={opened} close={() => setOpened(null)} />
			{more && Boolean(messages?.length) && (
				<button
					className="control"
					type="button"
					disabled={loadingMore || deleting || Boolean(confirm)}
					onClick={() => void loadOlder()}
				>
					{ar ? "اعرض الرسائل الأقدم" : "Load older drafts"}
				</button>
			)}
		</section>
	);
}
