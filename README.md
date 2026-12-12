# WritingLikeMe

WritingLikeMe turns rough notes into messages you can review, edit, and copy. It uses your saved writing preferences and any corrections you approve to adapt drafts to your voice.

[Try WritingLikeMe](https://writinglikeme-prod.almukhtaritech-sa.workers.dev/) · [Run locally](#run-locally) · [Contribute](CONTRIBUTING.md) · [MIT license](LICENSE)

![WritingLikeMe desktop workspace with a sample message and editable draft](public/landing/workspace.webp)

## What you can do

- Draft in English, Bengali, or Arabic, with Modern Standard and Saudi Arabic options. The interface supports English, Arabic RTL, and light and dark themes.
- Watch drafts stream in, stop generation, and edit or copy the result. Ask for improvements, tone changes, or translations.
- Set a writing guide in Style Studio. Opt in to learning and review suggested preferences before they affect future drafts.
- Keep a searchable draft history if you enable it. History and correction learning are off by default.
- Sign in with Google. Use Cloudflare Workers AI by default, or add your own Gemini key in your profile.

### Screenshots

<table>
  <tr>
    <th scope="col">Style Studio</th>
    <th scope="col">Learning Center</th>
  </tr>
  <tr>
    <td><img src="public/landing/style-studio.webp" alt="Style Studio showing saved writing preferences" width="460"></td>
    <td><img src="public/landing/learning.webp" alt="Learning Center showing correction review and retention settings" width="460"></td>
  </tr>
</table>

Screenshots use synthetic examples. See the [Arabic workspace on mobile](public/landing/mobile.webp).

## Run locally

Use Node.js 26.13.0, the version pinned in CI, and npm.

```sh
npm ci
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) to explore the landing page and its interactive examples. The landing page and automated tests work without a Firebase account or AI credentials.

For interactive Google sign-in, use a Firebase project you control and an isolated local D1 database. See [Local sign-in and drafting](DEPLOYMENT.md#local-sign-in-and-drafting).

## Test

```sh
npm run check
npm run test:unit
npm run test:integration
npx playwright install chromium
npm run test:e2e
npm run build
```

Playwright starts the local server automatically when run outside CI. Stop any unrelated server on port 5173 before running it.

## Project documentation

| Guide | Covers |
| --- | --- |
| [Architecture](ARCHITECTURE.md) | TanStack Start, React, TypeScript, Cloudflare Workers, D1, and Firebase Auth |
| [API](API.md) and [database](DATABASE.md) | HTTP contracts, ownership, and migrations |
| [Deployment](DEPLOYMENT.md) | Local sign-in, model providers, and hosted environments |
| [Security and privacy](SECURITY.md) | Data handling and vulnerability reporting |
| [Testing](TESTING.md) and [roadmap](ROADMAP.md) | Test coverage, release gates, and planned work |
| [Contributing](CONTRIBUTING.md) and [changelog](CHANGELOG.md) | Submit changes and see what's new |

## License

Released under the [MIT License](LICENSE).
