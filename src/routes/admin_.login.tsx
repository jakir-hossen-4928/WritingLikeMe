import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/admin_/login")({
	head: () => ({ meta: [{ title: "Administration sign-in · WritingLikeMe" }] }),
	component: () => null,
});
