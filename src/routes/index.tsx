import { createFileRoute } from "@tanstack/react-router";
import { LandingPage } from "../client/public/LandingPage.tsx";

const url = "https://writinglikeme-prod.almukhtaritech-sa.workers.dev";
const title = "WritingLikeMe — AI That Writes Like You";
const description =
	"Create personalized multilingual messages with WritingLikeMe, an AI writing assistant that adapts to your writing style, tone, vocabulary, and preferences.";
const image = url + "/landing/social.png";

export const Route = createFileRoute("/")({
	head: () => ({
		meta: [
			{ title },
			{ name: "description", content: description },
			{ name: "robots", content: "index, follow" },
			{ property: "og:type", content: "website" },
			{ property: "og:site_name", content: "WritingLikeMe" },
			{ property: "og:title", content: title },
			{ property: "og:description", content: description },
			{ property: "og:url", content: url + "/" },
			{ property: "og:image", content: image },
			{ property: "og:image:alt", content: "WritingLikeMe — AI that writes like you" },
			{ name: "twitter:card", content: "summary_large_image" },
			{ name: "twitter:title", content: title },
			{ name: "twitter:description", content: description },
			{ name: "twitter:image", content: image },
		],
		links: [{ rel: "canonical", href: url + "/" }],
		scripts: [
			{
				type: "application/ld+json",
				children: JSON.stringify({
					"@context": "https://schema.org",
					"@type": "WebApplication",
					name: "WritingLikeMe",
					url: url + "/",
					applicationCategory: "ProductivityApplication",
					operatingSystem: "Web",
					description,
					image,
				}),
			},
		],
	}),
	component: LandingPage,
});
