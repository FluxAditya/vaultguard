# Test strategy

| Risk | Check | Layer |
| --- | --- | --- |
| Customer cannot register or sign in | New account and login journeys | UI |
| Transfer changes the wrong balance | Exact source/destination values and reload | UI/API |
| Double submission debits twice | Replay and concurrent identical requests | API |
| Another customer's funds are reachable | Foreign account ID rejected | API |
| Invalid amounts corrupt balances | Negative, zero, fractional cents, string and null | API |
| Overdraft occurs | Insufficient funds leaves balances unchanged | UI |
| Outage prevents recovery | One simulated 503 followed by retry | UI |
| Logout retains authenticated access | Reload shows sign-in screen | UI |

Tests use unique randomly generated emails and API setup, avoid fixed sleeps, and assert business outcomes. Browser projects reuse scenarios on Chromium, Firefox and mobile emulation. Retry evidence should be investigated rather than accepted as proof of reliability.

Limitations: no database persistence checks, visual snapshots, accessibility audit, real device, load tests or external payment integration. The concurrency case exercises a single Node process, not a distributed ledger. Manual exploration: keyboard navigation, narrow viewport, refresh, and a full $1,000 transfer. Treat any unexpected behavior as a defect and include reproducible steps in an issue.
