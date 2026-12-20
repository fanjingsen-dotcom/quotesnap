# QuoteSnap 秒报价

**Instant bilingual quotes and booking links for local service businesses in New Zealand.**

Built for the **AWS Amplify Your Ideas** competition — category **Commercial Potential** (`#commercial-potential`).

## The problem

A lawn-mowing, cleaning or handyman business in New Zealand wins or loses a job in the first text-message exchange. For the many migrant-owned local businesses, that exchange happens in a second language, over 15–20 messages: *"How big is the lawn?" "Does that include GST?" "When can you come?"* Slow, unclear quotes lose jobs to whoever replies first with a clear price.

## The solution

QuoteSnap turns that exchange into one link:

1. **Price it** — pick a service (lawn & garden / house cleaning / handyman), drag the job size, tick extras. A transparent price breakdown updates live, including travel, urgency loading and NZ GST (15%).
2. **Send one link** — generate a shareable quote link plus a ready-made message in English or 中文, ready to paste into WhatsApp, WeChat or SMS.
3. **Customer accepts in one tap** — they open the link, see the exact same breakdown, and accept. No app download, no account, no sign-up.

The owner gets a simple jobs dashboard (new → accepted → done) with quote count, accepted jobs and accepted revenue.

### Why the quote lives in the link

The whole quote is encoded in the URL hash (`#q=…`). That means the customer view works with **zero backend and zero sign-up** — the link *is* the quote. (A URL hash is never sent to the server.) Trade-off, stated honestly: anyone holding the link can read the quote, so the demo warns against putting sensitive details in notes. The production roadmap below moves quotes into Amplify's database behind short IDs.

## Features in this prototype

- Three service pricing engines (area-based, per-bedroom, per-hour) with extras, travel fees beyond a free radius, urgency multipliers, and GST-inclusive/exclusive modes
- Full English / 中文 UI toggle, including the customer message template
- Time-slot picker (next 4 days, some slots shown as booked)
- Shareable quote links with a customer accept flow
- Jobs dashboard persisted in `localStorage`, sample-data loader, status workflow
- Print/PDF-friendly quote view, responsive layout, no external assets (works offline once loaded)
- Pure pricing logic separated from the DOM and unit-tested (`tests/pricing.test.js`)

## Run locally

Zero dependencies. Either open `index.html` directly in a browser, or serve it:

```bash
cd aws-app
python3 -m http.server 8000
# open http://localhost:8000
```

Run the pricing tests (Node 18+):

```bash
node --test tests/pricing.test.js
```

Try the full loop: fill in a customer name, pick a slot, click **Generate quote link**, copy the link, and open it in a private/incognito window — you'll land in the customer view with the **Accept this quote** banner.

## Deploy to AWS Amplify

> **Status: AWS account ready, deployment pending Amplify quota.** The owner's AWS account is on the free plan with a US$1 monthly budget alert set. The Amplify app quota in the assigned region is currently 0, so app creation is refused; a free AWS Support case has been submitted requesting at least one app, and deployment will proceed as soon as the quota is released. Nothing in this repo contains credentials.

### Remaining steps only Jingsen (account owner) can do

1. ~~Create an AWS account and verify a payment card~~ — done by Jingsen personally on 2026-12-21 (free plan, US$1 budget alert set).
2. **Sign in to GitHub** and create the public repository, then push this folder. This can be done now, in parallel with the quota wait — the submission needs the public repo link regardless of deployment route.
3. **Authorize Amplify ↔ GitHub** (OAuth consent) if using the console Git flow, or run `aws login` if using the CLI flow.
4. **Approve production deployment** when the Amplify skill asks for confirmation (the skill has human-in-the-loop gates for production deploys).
5. **Publish the Builder Center article + demo video** under his own builder.aws.com profile.

### Step 0 — Install the AWS Amplify skill (Agent Toolkit) and keep proof

The competition requires proof the Amplify skill in the AWS Agent Toolkit was installed and used:

```bash
# Option A (AWS CLI, v2.43+ so amplifygen3 commands exist):
aws agent-toolkit add-skill --skill-name aws-amplify

# Option B (skills installer):
npx skills add aws/agent-toolkit-for-aws/skills --skill aws-amplify
```

Restart the coding agent so it loads the skill. Save proof (screenshot of the installed skill + the agent session log showing the skill being used for the deploy) into `docs/agent-toolkit-proof/` in the repo and link it from the submission article. **Do not fabricate proof** — capture it during the real deploy.

### Step 1 — Push to a public GitHub repo

```bash
cd aws-app
git init && git add . && git commit -m "QuoteSnap: bilingual instant quotes for local services"
git branch -M main
git remote add origin https://github.com/<your-username>/quotesnap.git
git push -u origin main
```

### Step 2A — Deploy with the new Amplify CLI (preferred)

With the Amplify skill loaded, ask the agent to deploy, or run:

```bash
aws login                       # Jingsen signs in himself
aws amplifygen3 create --name quotesnap   # writes amplify.jsonc
aws amplifygen3 deploy          # preview environment; prints a live URL
# verify the preview URL in a browser, then, only with Jingsen's explicit yes:
aws amplifygen3 deploy --env production
```

QuoteSnap v1 is static (no backend), so no local database/auth init is needed for the first deploy. Follow the skill's guidance if the CLI prompts for project type — choose the static/front-end option.

### Step 2B — Or deploy from the Amplify console (Git flow)

1. AWS Console → **Amplify** → *Create new app* → *Deploy with GitHub*.
2. Authorize GitHub (Jingsen), pick the `quotesnap` repo and `main` branch.
3. Build settings: this repo ships `amplify.yml` (no build step; publishes `index.html`, `styles.css`, `app.js`). Confirm the detected settings match.
4. *Save and deploy*. Amplify builds and serves the app at an `*.amplifyapp.com` / `*.amplify.app` URL.

### Step 3 — Verify like a judge

- Open the public URL in a private window (no AWS login): the app must load and a full quote → link → accept loop must work.
- Check the URL on a phone-sized viewport.
- Keep the app live through the judging window (do not delete the Amplify app after submitting).

### What it costs to run

On the Amplify free Basic plan: **US$0/month** for this app's scale (static files, well inside free transfer/request allowances). There is no database or server in v1. The article should state this plainly and re-check current plan limits at deploy time, since AWS pricing pages change.

## Roadmap (post-competition, monetization)

| Phase | What | Why / revenue |
|---|---|---|
| v1 (this repo) | Static quote links + local dashboard | Free tier: 10 quotes/month |
| v2 | Amplify auth + PostgreSQL: accounts, quote sync across devices, short quote IDs, customer accept writes back to the owner | **Pro NZ$19/month** per business |
| v3 | SMS/email reminders, Stripe payment links / deposits, review requests | Pro add-on; reduces no-shows |
| v4 | More trades + languages (e.g. Hindi, Korean, Tagalog), team seats | NZ/AU expansion |

Unit economics sketch (assumptions, not promises): at NZ$19/month, 100 paying businesses ≈ NZ$1,900/month recurring; the free tier is the acquisition channel (every quote link advertises QuoteSnap to a customer).

## Demo video script (under 3 minutes)

Record screen + voiceover (simple English, subtitles burned in). Target 2:30.

Competition disclosure rules (official rules, checked 2026-12-21): the video must **verbally mention the AWS Amplify Your Ideas Competition**, the video description must **begin with `#AWSAmplifyCompetition`**, and it must be publicly visible on YouTube, Vimeo, Facebook Video or Youku, with no third-party trademarks or copyrighted music. Opening line therefore becomes: *"This is QuoteSnap, built for the AWS Amplify Your Ideas Competition."*

| Time | Screen | Narration |
|---|---|---|
| 0:00–0:20 | Phone-style text thread mock / problem title card | "A customer asks: how much to mow my lawn? Twenty messages later, they book someone else. For migrant-owned local businesses in New Zealand, quoting in a second language loses jobs." |
| 0:20–0:45 | QuoteSnap home, toggle EN→中文→EN | "QuoteSnap fixes this. One link. Two languages. Quote in sixty seconds." |
| 0:45–1:20 | Build a lawn quote live: drag size, tick edges + green waste, pick slot | "Pick the service, drag the lawn size, tick the extras. The price updates live — travel, urgency, even GST, all shown clearly." |
| 1:20–1:45 | Generate link, copy message, paste into a chat window | "One tap creates the link and a ready-made message. Paste it into WhatsApp or WeChat." |
| 1:45–2:10 | Open link in fresh window, customer banner, tap Accept | "The customer opens it — no app, no sign-up — sees the same breakdown, and accepts in one tap." |
| 2:10–2:30 | Dashboard: job appears as accepted, revenue stat; closing card | "The job lands in your dashboard. Built on AWS Amplify, free to start. QuoteSnap — quote in sixty seconds, booked in one tap." |

## Article outline (500+ words, target ~800, for AWS Builder Center)

Tag: `#commercial-potential`. Must cover the competition's required points:

1. **Hook / problem (~120 words)** — the 20-message quote thread; migrant-owned tradies in NZ losing jobs on speed and clarity, not quality.
2. **What I built (~150 words)** — QuoteSnap walkthrough, screenshot, live URL, repo link, category tag.
3. **How it works (~150 words)** — pricing engines per trade, GST handling, the quote-in-the-URL-hash design and why zero-sign-up matters for customers; honest trade-off (link holders can read the quote).
4. **Building with Amplify + Agent Toolkit (~120 words)** — installing the `aws-amplify` skill, what the agent did, preview → production flow, proof link. *(Write this from the real deploy session.)*
5. **"Aha" moment (~80 words)** — e.g. realizing the link could carry the whole quote, removing the backend from the critical path. *(Replace with the real moment if different.)*
6. **Tip / community resource (~60 words)** — the Builder Center Amplify guides / skill recipes that helped.
7. **What I'd do differently + roadmap (~80 words)** — auth + database sync, reminders, payment links, more languages.
8. **Cost to run (~40 words)** — US$0 on the free Basic plan at current scale; what would trigger a paid plan.

## Competition submission checklist

- [x] AWS account created by Jingsen (card on file) + US$1 billing alert set (2026-12-21)
- [ ] Amplify skill installed via Agent Toolkit; proof saved to `docs/agent-toolkit-proof/` (capture during the real deploy session)
- [ ] Public GitHub repo pushed (this folder) — can be done while waiting for quota
- [ ] App deployed on Amplify free tier; public URL verified in a private window (blocked on Amplify app quota = 0; support case submitted 2026-12-21)
- [ ] Demo video < 3 minutes recorded and uploaded publicly (YouTube/Vimeo/Facebook/Youku), verbal competition mention + description starting `#AWSAmplifyCompetition`
- [ ] Article 500+ words published on AWS Builder Center with `#commercial-potential`
- [ ] Submission completed before **2027-01-15 23:59 PT**; app kept live through judging

## Project structure

```
index.html          UI markup (EN/中文 via data-i18n)
styles.css          Responsive styling + print view
app.js              Pricing engines, quote-link encoding, UI logic
tests/pricing.test.js   Node unit tests for pricing + encoding
amplify.yml         Classic Amplify Hosting build spec (static publish)
docs/               Agent Toolkit proof goes here at deploy time
```

## License

MIT — see `LICENSE` if present; otherwise treat as MIT for the competition repo.
