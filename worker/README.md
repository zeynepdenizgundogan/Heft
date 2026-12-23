# Heft's server

Runs on Cloudflare's free plan. It keeps the owner's account and passes podcast requests on to the private helper in `server/`. Its settings are in `wrangler.jsonc`, at the top of the repo.

## Setting it up

1. In Cloudflare: Workers & Pages, Create application, GitHub, this repository.
2. Name `heft`, deploy command `npx wrangler deploy`. Cloudflare then also tries every pull request, with an empty account and no secrets.
3. In the Worker's Settings, Variables and Secrets, add two secrets: `OWNER_EMAIL` (the only email that can sign up) and `HF_TOKEN` (Hugging Face).

After a forgotten password, add or change the secret `SIGN_UP_AGAIN` to any new text and sign up again.

## Requests

| Request | What it does |
| --- | --- |
| `POST /signup`, `POST /login` with `{email, password, stay}` | Answers `{token}` |
| `POST /logout` | Ends this device's session |
| `GET /podcast/stage` | Whether the helper is awake |
| `/podcast/call/...`, `/podcast/file=...` | Passed on to the helper |

Everything but the first line needs `Authorization: Bearer <token>`. A refusal is `{problem}`.
