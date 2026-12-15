# Security policy
<!-- sec-baseline -->

## Reporting a problem
Found a security problem in bridge-lords? Email security@haigasystems.com. Please don't open a public issue.

Tell us what you found, how to reproduce it and what an attacker could do with it. We reply within 3 working days and tell you when it is fixed.

We won't take action against good-faith research that avoids privacy violations, data destruction and service disruption.

## Supported versions
Only the latest version of the main branch gets security fixes.

## How this project is protected
- Every pull request: Semgrep code scan, gitleaks secret scan, and npm audit / pip-audit (a HIGH or CRITICAL vulnerable package fails the check). File: `.github/workflows/security.yml`.
- Dependabot opens weekly update PRs (`.github/dependabot.yml`).
- A local pre-commit hook blocks commits that contain a secret (`~/bin/sec-baseline` installs it).
- Threat model: `docs/security/THREATS.md`.
