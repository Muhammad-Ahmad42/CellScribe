# ADR 0022 · Workspaces, account and administration (batch 3.6)

- **Status:** accepted on 27 Nov 2026 ("Approve all"), with P235 to P242 as recommended (02c §16).
- **Scope:** I1, I2, J1 to J4, J6 to J8, J10 to J14, J20 and J21 on mock data, with O13's new openers (I2, J3, J13, J20).
- **Way of working:** the fast mode the user set on 27 Nov 2026 (ADR 0021). The contract was written in three parts, so builders started as each part landed; one Sonnet builder per screen, up to seven at once; production builds queued one at a time behind a lock (`.next-agents/lead-pw/builder-build.mjs`). The user switched the main thread to Sonnet 5.5 during the batch. 10 §4 names Opus for J10, J11 and J14; Sonnet built them, as the fast mode asks.

## Decisions

1. **The contract adds every read and write the 16 pages need, additively,** in three parts (`reviews/3.6/contract.md`). The column map, rejected rows, a list's members and an audit event each have their own path; `logo_url` points at a versioned `/branding/logo?version=n`, which closes P230.
2. **A fresh two-step check is the API's answer, never the web's.** Following ADR 0010, adding someone, changing a role, ending access and "Add me as its admin" answer 403 `MfaRequired` (10 minutes), as do granting and extending support access (5 minutes) and turning reviewer first off (10 minutes). The web shows one shared banner (`components/feedback/fresh-check-banner.tsx`) whose "Verify again" keeps what the person chose and goes to sign-in with `returnTo`. A step-up sign-in route waits for Phase 4 (B78).
3. **O13 opens only where a spec names it:** I2's remove, J3's deactivate and withdraw, J13's retire, J20's logo removal. J10's sender removal, J11's withdraw, J12's pause and J21's grant actions act at once, with Undo where the spec gives one (P85).
4. **G2's report head moves to `components/ui/report-brand-head.tsx`,** shared by G2 and J20's preview (02b §3, P39). `BrandMark` shows the name alone when its image fails.
5. **Each settings page keeps its copy in `messages/en/settings/<page>.json`** (namespace `settings.<page>`), and its switcher variants in its own file, so parallel builders never write the same file.
6. **`logo_url` is held to our own logo path** in the contract and in the web's Zod checks; deactivating your own account or an organisation admin has its own 409 (security review S4, S5).
