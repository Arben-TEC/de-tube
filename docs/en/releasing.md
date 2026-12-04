# Releasing

De-Tube uses [Semantic Versioning](https://semver.org/) and [Keep a Changelog](https://keepachangelog.com/).

- `MAJOR` — incompatible changes for users (for example, a new profile format that signs everyone out).
- `MINOR` — new features, backwards compatible.
- `PATCH` — fixes only.

## 1. Bump the version

The version appears in three files and must match everywhere:

| File | Field |
| --- | --- |
| `package.json` | `"version"` |
| `src-tauri/Cargo.toml` | `[package] version` |
| `src-tauri/tauri.conf.json` | `"version"` |

Then refresh the lockfiles:

```powershell
npm install --package-lock-only
cd src-tauri
cargo check
cd ..
```

`Cargo.lock` should show the new version for the `detube` package and no unrelated changes.

Search for the old version and update user-facing references:

```powershell
Select-String -Path README.md,README.es.md,docs -Pattern "0\.1\.0" -Recurse
```

Installer filenames in the README and installation guides include the version.

## 2. Update the changelogs

Add a section to **both** `CHANGELOG.md` and `CHANGELOG.es.md`:

```markdown
## [0.2.0] - 2026-01-15

### Added
- ...

### Fixed
- ...
```

Keep entries short, user-facing and free of personal data or internal URLs.

## 3. Run the security checks

```powershell
# Rust dependencies (in src-tauri)
cargo audit

# Node dependencies
npm audit --package-lock-only

# Secret/PII scan (once gitleaks is available)
gitleaks detect --no-git --source .

# Manual patterns
Select-String -Path . -Pattern "password\s*=" -Recurse -Include *.rs,*.js,*.json,*.md
```

The only accepted advisory is documented in `src-tauri/.cargo/audit.toml`. Anything new must be fixed or explicitly accepted with a written reason before publishing.

## 4. Build and test

```powershell
npm run build
```

Artifacts:

- `src-tauri/target/release/detube.exe`
- `src-tauri/target/release/bundle/nsis/De-Tube_<version>_x64-setup.exe`

Run the [manual QA checklist](development.md#manual-qa-checklist). Do not publish a build that fails any item.

## 5. Generate checksums

```powershell
Get-FileHash .\src-tauri\target\release\detube.exe -Algorithm SHA256
Get-FileHash .\src-tauri\target\release\bundle\nsis\De-Tube_<version>_x64-setup.exe -Algorithm SHA256
```

Paste both hashes into the release notes.

## 6. Commit and tag

```powershell
git add -A
git commit -m "chore(release): v0.2.0"
git tag -a v0.2.0 -m "De-Tube v0.2.0"
git push origin main --follow-tags
```

Never force-push `main` and never rewrite a published tag.

## 7. Publish the GitHub release

Use the web UI or `gh`:

```powershell
gh release create v0.2.0 `
  .\src-tauri\target\release\bundle\nsis\De-Tube_0.2.0_x64-setup.exe `
  .\src-tauri\target\release\detube.exe `
  --title "De-Tube v0.2.0" `
  --notes-file release-notes.md
```

The release notes should be bilingual (English first, Spanish below) and include:

- a short summary of the changes;
- the Windows and WebView2 requirements;
- the installer name and SHA-256 hashes;
- a reminder that builds are unsigned and SmartScreen may warn;
- the upgrade note (session is preserved).

## 8. Verify the release

1. Download the assets from the public release page in a clean folder.
2. Recompute the hashes and compare them with the notes.
3. Install the new version over the old one and confirm the Google session is preserved.
4. Check that the repository landing page shows the new version, license and description.

## Rollback

If a release is broken:

1. Publish a patch release with the fix. This is the default.
2. If the artifact is malicious or leaks data, **ask the owner before** deleting the release or tag. Deleting published releases, tags or branches is an irreversible action that requires explicit confirmation.

## Repository settings that must stay on

- Secret scanning and push protection.
- Dependabot alerts and security updates.
- Branch protection on `main` (pull request + status checks once CI exists).
- Private repository until the owner explicitly approves making it public.
