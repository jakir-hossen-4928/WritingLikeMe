# Contributing to WritingLikeMe

Use the GitHub issue templates to report a bug or propose a feature. Include reproduction steps, expected behavior, and any useful screenshots with synthetic data. Report security vulnerabilities privately using the instructions in [SECURITY.md](SECURITY.md#reporting-a-vulnerability).

1. Start with the [local setup](README.md#run-locally). Use a separate Firebase project and a local D1 database if your change needs interactive sign-in.
2. Link your change to a GitHub issue or a requirement in the [roadmap](ROADMAP.md). Keep pull requests focused and use conventional commit messages, such as `fix(writer): preserve edited draft`.
3. Run the [project checks](README.md#test). Include the failure and command in your pull request if a check is blocked. For UI changes, include relevant desktop or mobile screenshots and exercise Arabic RTL when affected.
4. Open a pull request against `main` using the repository template. Keep credentials, local database files, and private writing out of commits, screenshots, and logs.

See [AGENTS.md](AGENTS.md) for repository engineering and release rules.
