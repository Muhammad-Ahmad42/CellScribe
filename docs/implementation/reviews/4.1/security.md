# Batch 4.1 · security review · 8 Dec 2026

By the `security-reviewer` (Opus 5.5), read-only. No critical or high findings: no secrets, no default credentials, published ports on 127.0.0.1, no privileged containers, images pinned by digest (the four digests checked against their registries).

| # | Level | Finding | Outcome |
| --- | --- | --- | --- |
| M1 | Medium | With no environment set, the API ran as development with its docs open | **Fixed:** the environment is required, docs are off unless asked |
| M2 | Medium | The proxy passed on forgeable headers and any host name | **Fixed in the proxy and proven by running it** on 9 Dec 2026 (forged headers dropped, unknown host refused). The API side is B93, in 4.3 |
| L1 | Low | The proxy can reach the web app only if it listens beyond this machine | **Fixed** by P278: the proxy shares the machine's network and the web app listens on 127.0.0.1 (the proxy ran healthy on the machine's network) |
| L2 to L6 | Low | Docs page loads outside script; trace ID taken from the client; long validation answers; framework error text passed through; missing response headers | B93, 4.3 |
| L7 | Low | A 500's trace ID is not logged | B94 |
| L8 | Low | Thin container hardening | Restart policy fixed; the rest is B95 |
| L9 | Low | The test inbox has no sign-in | Accepted while mail is synthetic; B93 |
| L10 | Low | Gaps in ADR 0027's record | **Fixed** |

For batch 4.2: the only database account today is the superuser, which ignores row-level security. The API must connect as a separate, ordinary role (B92).
