# Consumer backend (working local demo)
Python 3.10+, standard library only. No Base44 UI changes. Single-user test service bound to loopback; never expose as a production API. No live credits or actual payout requests exist.
```sh
python3 -m unittest discover -s backend/tests -v
export DEMO_API_TOKEN="$(python3 -c 'import secrets; print(secrets.token_urlsafe(32))')"
python3 -m backend.server
```
Server URL http://127.0.0.1:8765. Base44 teammate can implement server-side calls using the contract in docs/backend-handoff.md. Hosted Base44 cannot reach a local loopback server: run local demo separately, or deploy a properly authenticated multi-user backend before connecting. Do NOT put demo token in frontend or expose single-user fixture controls publicly.
Oasis: configure private test room containing exactly one agent, set OASIS_API_KEY, OASIS_ROOM_ID, OASIS_AGENT_ID, OASIS_ENABLED=yes. The adapter sends only fixture catalog/profile and polls for nonce-correlated JSON. If unavailable, labeled deterministic fallback. Live run not yet tested.
Lootably: backend/catalog.py contains opt-in live inventory preview adapter using documented User API; requires approved placement, explicit currency conversion, user consent and trusted real user data. No live launch/credit route yet. Unknown duration/spend excludes offers from default time plan. Do not assume video category means paying for arbitrary playback.
Wallet: SQLite transaction locks, deduplication, pending/cleared/reserved/paid/reversed, user-scoped history and idempotent cashout. All test funds, local simulated receipt, NOT Tremendous sandbox receipt. Real callback verification, reporting, transactional multi-user auth, payout provider integration and compliance are production gates.
