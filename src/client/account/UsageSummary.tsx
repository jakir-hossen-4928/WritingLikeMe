import { useEffect, useState } from "react";
import { usePreferences } from "../ui/Preferences.tsx";
import { accountRequest } from "./session.ts";

type Quota = {
	dailyLimit: number;
	requests: number;
	completed: number;
	remaining: number;
	resetAt: number;
};
export function UsageSummary() {
	const { locale } = usePreferences();
	const [quota, setQuota] = useState<Quota | null>(null);
	const [error, setError] = useState(false);
	const ar = locale === "ar";
	useEffect(() => {
		const request = new AbortController();
		void accountRequest<Quota>("/api/v1/me/usage", "GET", undefined, request.signal)
			.then((value) => {
				if (!request.signal.aborted) setQuota(value);
			})
			.catch(() => {
				if (!request.signal.aborted) setError(true);
			});
		return () => request.abort();
	}, []);
	return (
		<section className="settings-section">
			<h2>{ar ? "الاستخدام" : "Usage"}</h2>
			{error ? (
				<p role="status">
					{ar ? "بيانات الاستخدام غير متاحة حاليًا." : "Usage statistics are currently unavailable."}
				</p>
			) : quota ? (
				<p>
					{ar ? "الرسائل المكتملة" : "Messages completed"} {quota.completed} ·{" "}
					{ar ? "الطلبات المتبقية" : "Requests remaining"} {quota.remaining}/{quota.dailyLimit} ·{" "}
					{ar ? "إعادة الضبط التالية" : "Next reset"}{" "}
					{new Date(quota.resetAt).toLocaleString(locale, { timeZoneName: "short" })}
				</p>
			) : (
				<p role="status">{ar ? "جارٍ تحميل الاستخدام…" : "Loading usage…"}</p>
			)}
			<p>
				{ar
					? "تُخصم طلبات الإنشاء من الحد اليومي عند بدء الطلب."
					: "Generation attempts count toward the daily limit when submitted."}
			</p>
		</section>
	);
}
