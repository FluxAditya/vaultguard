# Explaining your project

Start with the problem: a transfer must debit one account and credit another exactly once. Show a successful UI transfer, then the API duplicate-request test and its final balance assertion.

- Why integer cents? To avoid using fractional floating point values to store balances.
- Why unique customers? To isolate test data when workers run in parallel.
- Why page objects? To centralize repeated UI actions while scenarios describe behavior.
- Why both UI and API tests? UI proves customer journeys; API tests cover payload edge cases and concurrency directly.
- Why idempotency? A client may retry after losing a response even though the server already committed the transfer.
- What makes failures diagnosable? Report attachments, screenshots, videos and Playwright traces.
- What would production need? Durable transactions, concurrency control, session expiry and additional security controls.

Demonstrate one failing assertion by changing an expected balance temporarily; inspect the trace, restore it and run again. Be honest about the simulator's scope and which improvements you implemented yourself.
