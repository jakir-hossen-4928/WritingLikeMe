import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import type { DraftHistoryItem } from "../../shared/account.ts";
import { usePreferences } from "../App.tsx";
import { accountRequest, useAccount } from "./session.ts";

export function HistoryPage() {
	const { locale } = usePreferences();
	const { session } = useAccount();
	const [messages, setMessages] = useState<DraftHistoryItem[] | null>(null);
	const [failed, setFailed] = useState(false);
	const [more, setMore] = useState(false);
	const [loadingMore, setLoadingMore] = useState(false);
	const [confirm, setConfirm] = useState<{ id: string } | { all: true } | null>(null);
	const [deleting, setDeleting] = useState(false);
	const [deleteFailed, setDeleteFailed] = useState(false);
	const confirmButton = useRef<HTMLButtonElement>(null);
	useEffect(() => {
		if (confirm) confirmButton.current?.focus();
	}, [confirm]);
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
	return (
		<section className="panel section-panel account-panel">
			<h1>{ar ? "سجل الرسائل" : "Message History"}</h1>
			{session?.profile?.historyEnabled ? (
				<p>
					{ar
						? "المسودات المكتملة متاحة هنا تلقائيًا لمدة ٣٠ يومًا."
						: "Completed drafts are automatically available here for 30 days."}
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
				<div className="button-row">
					<p>
						{"all" in confirm
							? ar
								? "هل تريد حذف جميع المسودات المحفوظة؟"
								: "Delete all saved drafts?"
							: ar
								? "هل تريد حذف هذه المسودة؟"
								: "Delete this saved draft?"}
					</p>
					<button
						ref={confirmButton}
						className="control"
						type="button"
						disabled={deleting}
						onClick={() => void deleteDrafts()}
					>
						{ar ? "أكّد الحذف" : "Confirm deletion"}
					</button>
					<button
						className="control"
						type="button"
						disabled={deleting}
						onClick={() => setConfirm(null)}
					>
						{ar ? "إلغاء" : "Cancel"}
					</button>
					{deleteFailed && (
						<p role="alert">
							{ar ? "تعذّر الحذف. حاول مرة أخرى." : "Could not delete drafts. Try again."}
						</p>
					)}
				</div>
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
			{messages?.map(({ id, text, createdAt }) => (
				<article key={id} className="employee-row">
					<p dir="auto" className="whitespace-pre-wrap">
						{text}
					</p>
					<time dateTime={new Date(createdAt).toISOString()}>
						{new Date(createdAt).toLocaleString(locale)}
					</time>
					<button
						className="text-button"
						type="button"
						disabled={deleting || loadingMore}
						onClick={() => {
							setDeleteFailed(false);
							setConfirm({ id });
						}}
					>
						{ar ? "احذف المسودة" : "Delete draft"}
					</button>
				</article>
			))}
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
