# Contributing to De-Tube

Thanks for your interest. De-Tube is a small project, so clear and focused contributions are the most useful.

## Before you start

1. Search existing [issues](https://github.com/Arben-TEC/de-tube/issues) and pull requests.
2. For a bug, open an issue with the [bug template](.github/ISSUE_TEMPLATE/bug_report.yml).
3. For a new feature, open an issue first so we can agree on scope.
4. For security problems, follow [SECURITY.md](SECURITY.md) instead of opening a public issue.

## Development setup

See [Installation](docs/en/installation.md#build-from-source) and [Development](docs/en/development.md).

```powershell
git clone https://github.com/Arben-TEC/de-tube.git
cd de-tube
npm install
npm run dev
```

## Branches and commits

Enable the local guard once per clone:

```powershell
npm run hooks:install
```

The pre-commit hook blocks staged `.env` files, private keys and high-confidence secret patterns. Continuous integration runs the same idea in [`.github/workflows/security.yml`](.github/workflows/security.yml) with gitleaks, `npm audit` and `cargo audit`.

- Branch from `main`: `feat/tray-icon`, `fix/ad-resume`, `docs/install-guide`.
- Use [Conventional Commits](https://www.conventionalcommits.org/):

```text
feat: add tray icon
fix: restore volume after mid-roll ads
docs: translate troubleshooting guide
chore: bump tauri to 2.14
```

- Keep commits small and focused. One logical change per commit.
- Do not rewrite published history or force-push shared branches.

## Pull requests

A good pull request:

- explains **what** changes and **why**, in English or Spanish;
- links the related issue;
- keeps the diff focused and avoids unrelated formatting;
- includes manual test notes (and automated tests when possible);
- updates **both** language versions of the docs and README when behavior changes;
- updates `CHANGELOG.md` and `CHANGELOG.es.md` for user-facing changes;
- contains **no secrets, personal data or desktop screenshots**.

Use the [pull request template](.github/pull_request_template.md).

## Code guidelines

- **Rust:** run `cargo fmt` and, when available, `cargo clippy`. Keep the release profile (`lto`, `panic = "abort"`, `strip`).
- **JavaScript:** vanilla ES2022, no bundler and no framework. Avoid new dependencies unless strictly necessary; explain why in the PR.
- **UI language:** Spanish. Code identifiers: English. Comments may be Spanish, matching the existing code.
- **Security invariants:** read [Development → Security invariants](docs/en/development.md#security-invariants) before touching windows, commands, CSP or capabilities.
- **Docs:** changes must exist in `docs/en/` and `docs/es/`, plus `README.md` and `README.es.md`.

## Manual testing

The ad-block script depends on live YouTube. Before opening a PR that touches it, test at least:

- [ ] a video with a pre-roll ad;
- [ ] a long video with a mid-roll ad;
- [ ] normal playback, pause/resume and volume;
- [ ] a feed with ads;
- [ ] minimized playback;
- [ ] that a **release** build does not expose port 9222.

Add the result to the PR description.

## Reporting data

When sharing logs or screenshots, remove:

- your Google email, name and avatar;
- cookies, tokens or session data;
- local paths with your Windows user name;
- other open windows and notifications.

If a screenshot is needed, capture only the De-Tube window, never the whole desktop.

## License

By contributing, you agree that your contribution is licensed under the [MIT License](LICENSE), the same license as the project.

---

[Versión en español](CONTRIBUTING.es.md)
