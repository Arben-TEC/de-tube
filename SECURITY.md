# Security Policy

## Supported versions

| Version | Supported |
| --- | --- |
| 0.1.x | Yes |
| Older / unversioned builds | No |

Only the latest release receives security fixes.

## Reporting a vulnerability

**Do not open a public issue for a vulnerability.**

Use GitHub's private vulnerability reporting:

1. Open <https://github.com/Arben-TEC/de-tube/security/advisories/new>.
2. Describe the issue with enough detail to reproduce it.

If private reporting is unavailable, open a minimal public issue asking for a private channel and **do not include any detail about the vulnerability** in it.

Please include:

- affected version (`0.1.0`, commit or release);
- Windows and WebView2 versions;
- impact and attack scenario;
- steps to reproduce or a minimal proof of concept;
- any suggested fix;
- whether you want to be credited.

Never include real credentials, cookies, account emails or other people's data.

## What to expect

- **Acknowledgement:** best effort within 7 days.
- **Triage:** confirmation, severity assessment and a proposed timeline.
- **Fix:** a patch release or a documented mitigation. Timelines depend on complexity.
- **Disclosure:** coordinated. Please give reasonable time for a fix before publishing details.
- **Credit:** given in the release notes if you want it.

This is a personal project maintained on a best-effort basis. There is no bug bounty.

## Scope

In scope:

- the Rust host (`src-tauri/`) and its commands;
- the cover (`src/`) and the ad-block script (`src/adblock.js`);
- the Tauri configuration, CSP, capabilities and installer settings;
- dependency vulnerabilities that affect De-Tube in a realistic way.

Out of scope:

- YouTube, Google accounts and Google services;
- account restrictions or bans caused by using the app;
- the content or legality of ads;
- vulnerabilities in third-party dependencies that do not affect De-Tube (report them upstream);
- missing code signing or SmartScreen warnings (known limitation);
- social engineering, physical access or attacks that require an already compromised machine.

## Safe harbor

Good-faith research is welcome if you:

- only test against accounts and data you own;
- do not access, modify or exfiltrate other people's data;
- do not degrade the service for others (no DoS, spam or mass automation);
- do not use social engineering against the maintainer;
- report the issue privately and give time for a fix.

## Security design

- Strict Content Security Policy on the cover window.
- External links are limited to a PayPal allowlist in the Rust command.
- The two app commands are declared in the Tauri app manifest (`build.rs`) and granted only to the local cover window. The remote YouTube window has no capability and cannot invoke them.
- Chrome DevTools Protocol is compiled in only for debug builds and is never exposed in release.
- No telemetry, analytics, backend or third-party servers.
- The Google session stays in the local WebView2 profile.

See [Development](docs/en/development.md#security-invariants) for the rules contributors must preserve.

---

[Versión en español](SECURITY.es.md)
