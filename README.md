<div align="center">

<img src="docs/banner.png" alt="JoinSignal. Tell Meta who really joined your Telegram channel. Of 100 clicks, 57 became members, and Meta only hears about the 57." width="100%">

### Reports real Telegram joins from Meta ads to the Conversions API, instead of button clicks

[![CI](https://github.com/P-Khodadust/joinsignal/actions/workflows/ci.yml/badge.svg)](https://github.com/P-Khodadust/joinsignal/actions/workflows/ci.yml)
![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-3178c6?style=flat-square)
![Meta Conversions API](https://img.shields.io/badge/Meta-Conversions_API-0866ff?style=flat-square)
![Telegram Bot API](https://img.shields.io/badge/Telegram-Bot_API-26a5e4?style=flat-square)
[![MIT](https://img.shields.io/badge/license-MIT-lightgrey?style=flat-square)](LICENSE)

**[Live demo](https://joinsignal-app.vercel.app)** · **[Setup guide](docs/setup-guide.md)** · [What it does](#-what-it-does) · [How it works](#-how-it-works) · [Run it locally](#-run-it-locally) · [Deploy](#-deploy)

</div>

---

Channels that advertise on Facebook and Instagram usually tell Meta that a click on "Join" is a result. Many of those people never join. Meta then looks for more people who click, and the budget follows the wrong ads.

JoinSignal waits until Telegram confirms that the person is in the channel, finds the ad that brought them, and reports that join to Meta.

![The overview: 1,030 of 1,816 clicks became members](docs/screenshots/overview.png)

## ✨ What it does

| | |
|---|---|
| **Counts members, not clicks** | Every visitor gets a personal invite link, so a join can be traced back to one visit, campaign and ad click. |
| **Reports to Meta** | Each confirmed join is sent once through the Conversions API. If Meta doesn't answer, JoinSignal keeps trying for 4 to 8 hours. |
| **Shows what works** | Funnel, daily chart and a table per campaign, including who is still in the channel after 7 days. |
| **Live log** | Visits, clicks, joins, leaves and Meta's literal answers, updated every 5 seconds. |
| **Fits any website** | One snippet and one link. Works on [Wix, Webflow, WordPress](docs/setup-guide.md#2-add-joinsignal-to-your-website) or plain HTML, or use the ready-made landing page. |
| **Fails safely** | The join button is a normal channel link. If JoinSignal is down, people still get in. |
| **Respects privacy** | Telegram IDs are stored as keyed hashes. IP addresses, browser types and click IDs are erased after a period you choose. |

| Live log | Campaigns |
|---|---|
| ![Live log, where only real joins have a solid green marker](docs/screenshots/log.png) | ![Campaigns sorted by confirmed joins](docs/screenshots/campaigns.png) |
| **Setup** | **Dark mode** |
| ![The three setup steps](docs/screenshots/setup.png) | ![The overview in dark mode](docs/screenshots/overview-dark.png) |

All screenshots show the sample project, which has made-up data. Dark mode follows your system.

## 🔧 How it works

```mermaid
sequenceDiagram
  autonumber
  actor P as Visitor
  participant W as Website + snippet
  participant J as JoinSignal
  participant T as Telegram
  participant M as Meta

  P->>W: Opens the page from an ad
  W->>J: Visit: page address, UTM tags, fbclid, _fbc, _fbp
  J-->>W: Personal join address
  P->>J: Clicks the join button
  J->>T: createChatInviteLink, named after the visit, for one person
  T-->>J: Invite link
  J-->>P: Redirect to the invite link
  P->>T: Joins the channel
  T->>J: chat_member update with that invite link
  J->>J: Matches link and visit, saves join and event together
  J->>M: Event with event_id, click ID and hashed member ID
  M-->>J: events_received: 1
  Note over J,M: No answer? Tries again, up to 10 times
```

```mermaid
flowchart LR
  site["Website<br>with the snippet"] -- visits --> api
  tg[Telegram] -- webhooks --> api
  browser([Browser]) --> web
  subgraph vercel [Vercel]
    web["Dashboard<br>Next.js"]
  end
  subgraph railway [Railway]
    api["API<br>Fastify"]
    worker["Workers<br>BullMQ"]
    redis[(Redis)]
    db[(Postgres)]
  end
  web -- "/api" --> api
  api --> db
  api -- jobs --> redis --> worker
  worker --> db
  worker -- "Conversions API" --> meta[Meta]
```

**Decisions worth knowing**

- **The invite link is made on the click, not on page load.** Most visitors never click, and Telegram limits how fast a bot may create links. If Telegram is slow or refuses, the visitor gets the channel's shared link after 3 seconds. That join still counts as a member, but not for an ad.
- **One visit counts for one member.** A friend who receives a forwarded link isn't an ad result, and someone who leaves and comes back isn't a second one.
- **Nothing is counted twice or lost.** The join and its event are saved in one database write. The event's ID is also Meta's `event_id`, so a repeated send is ignored. Postgres knows what is still unsent, so events survive the loss of the queue.
- **`event_time` is when the person joined**, not when the event was sent.
- **Secrets are encrypted** with AES-256-GCM, and never sent back to the browser. Webhooks are checked against a secret per project.

### Stack

| | |
|---|---|
| **API** | Node 24, TypeScript, Fastify 5, Prisma 7, Postgres 18, BullMQ, Redis 8, grammY, Better Auth, Zod |
| **Dashboard** | Next.js 16, React 19, Tailwind CSS 4, shadcn/ui on Base UI, Recharts, Motion |
| **Shared** | A `contract` package with the types and checks both sides use |
| **Checks** | Vitest, ESLint, GitHub Actions |

```
apps/api           API, webhooks, snippet and background jobs
apps/web           Dashboard, home page and ready-made landing page
packages/contract  What the two agree on
```

## 📦 Run it locally

You need Docker.

```bash
cp .env.example .env
# fill in BETTER_AUTH_SECRET and ENCRYPTION_KEY, each with: openssl rand -base64 32
docker compose up --build
```

Open <http://localhost:3000>. The sample project is there from the first start.

To work on the code, you also need Node 24 and pnpm. Run only the databases in Docker:

```bash
docker compose up --detach --wait db redis
pnpm install
pnpm db:generate && pnpm db:migrate
pnpm dev
```

A real bot needs a public HTTPS address, because Telegram has to reach the API. Use a tunnel to port 4000 and set `API_URL` to its address.

| Variable | Needed | What it is |
|---|---|---|
| `DATABASE_URL` | Always | Postgres connection string |
| `REDIS_URL` | Always | Redis connection string |
| `API_URL` | Always | Public address of the API. The dashboard needs it too, when it is built and when it runs. |
| `WEB_URL` | Always | Public address of the dashboard |
| `BETTER_AUTH_SECRET` | Always | At least 32 characters. Signs login sessions. |
| `ENCRYPTION_KEY` | Always | 32 bytes in base64. Encrypts tokens and keys the member hashes. Changing it makes saved tokens unreadable. |
| `CLIENT_IP_HEADER` | Behind a proxy | The header with the visitor's real IP address. On Railway: `x-real-ip` |
| `SEED_DEMO` | Optional | `true` creates the sample project and refreshes it every night |

## 🧪 Tests

```bash
pnpm lint && pnpm typecheck && pnpm test
```

The API tests use a real Postgres and Redis, with stand-ins for Telegram and Meta. One of them follows a whole journey: ad click, visit, invite link, join, event accepted. [CI](.github/workflows/ci.yml) also starts everything with `docker compose up` and opens the sample project through the dashboard.

## 🚀 Deploy

The free plans of Railway and Vercel are enough for a demo. The live demo runs on them.

**API, Postgres and Redis on Railway**, with the [Railway CLI](https://docs.railway.com/cli):

```bash
railway init --name joinsignal
railway add --database postgres
railway add --image redis:8-alpine --service redis
railway add --service joinsignal-api
railway domain --service joinsignal-api --port 4000
```

Set these variables on `joinsignal-api`:

| Variable | Value |
|---|---|
| `RAILWAY_DOCKERFILE_PATH` | `apps/api/Dockerfile` |
| `PORT` | `4000` |
| `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` |
| `REDIS_URL` | `redis://${{redis.RAILWAY_PRIVATE_DOMAIN}}:6379?family=0` |
| `API_URL` | `https://${{RAILWAY_PUBLIC_DOMAIN}}` |
| `WEB_URL` | The dashboard's address on Vercel |
| `CLIENT_IP_HEADER` | `x-real-ip` |
| `BETTER_AUTH_SECRET`, `ENCRYPTION_KEY` | A new secret for each |
| `SEED_DEMO` | `true` for a sample project |

Set the health check path to `/health` in the service's settings, then upload. Database migrations run at every start.

```bash
railway up --service joinsignal-api
```

**Dashboard on Vercel**

1. Import the repository and set the root directory to `apps/web`.
2. Set `API_URL` to the API's address. Redeploy whenever you change it.
3. Choose a function region close to the API.

For real campaigns, use a paid Railway plan. Free services may sleep when idle and stop when the month's credit runs out. The join button keeps working then, but those joins aren't counted.

## ⚠️ Known limits

- Not yet tried with a real channel and pixel. So far, the tests use stand-ins for Telegram and Meta.
- Redis keeps its queue in memory. If it restarts, unsent Meta events are queued again from Postgres, but a Telegram update that was waiting at that moment is lost.
- Days in the reports are UTC days.
- There is no consent banner. In some countries you need the visitor's consent before the snippet may run.

## 🧭 What I'd do next

- **Password reset and email confirmation**, which need an email service.
- **Team accounts**, so an agency can share a project with its client.
- **A consent hook** in the snippet, to wait for the website's cookie banner.
- **Cost per member**, by reading ad spend from the Marketing API.
- **A separate worker service** once one process can't keep up.

## Credits

Icons are from [Lucide](https://lucide.dev). The fonts are [Familjen Grotesk](https://fonts.google.com/specimen/Familjen+Grotesk), [Geist and Geist Mono](https://vercel.com/font). The animated lines on the home page started from [Magic UI](https://magicui.design)'s Animated Beam, and the components from [shadcn/ui](https://ui.shadcn.com).
