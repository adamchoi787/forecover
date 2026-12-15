# Forecover

**Protection that sees what's coming.** An AI-native protection subscription for people traditional insurance never reaches: people who distrust insurance, have low or unstable income, won't read complex products, or won't commit to an annual policy. Small monthly plans protect what they actually care about, at the moment it matters, and give value even when nothing goes wrong. Gig workers are the first use case, not the whole market.

Built by team **Fable6.7** for the HKAI Summit, bolttech track: *Reinventing insurance for an AI-native world*.

## What the MVP shows

| Scene | What happens |
| --- | --- |
| 1. Questionnaire | The user picks the areas they care about (work, devices, health, travel, events, home, money, getting around, pets, or "something else" in their own words). Only questions for those areas are asked; many allow several answers, every one has "Not sure" and "Other", and "Ask me more" brings AI-chosen follow-ups. Typed answers the AI can't confidently read are confirmed, never guessed. Then a plan, a bundle, and **Customise** or **Edit answers**. |
| 2. Bundle | Live cover, cover amounts, live HKO warning status, Protection Score. |
| 3. Rebalance | AI suggests next month's split. The user adjusts it in HK$5 steps, with the AI suggestion marked on every cover, and confirms. Nothing changes without a tap. |
| 4. Prevention | The AI writes prevention actions for the user's upcoming plans (worked examples sit alongside). A verified action raises the Protection Score and earns a reward the user chooses, with an AI recommendation: extra cover next month, a partner perk (often spare partner capacity, e.g. hotel upgrade, mobile data) or points. Loyalty points for no-claim months. |
| 5. Signal 8 | HKO Signal 8 / Black Rainstorm during working hours triggers an automatic payout. No claim form. An MTR disruption works the same way. |
| 6. Device claim | Photo of the damage, AI assessment and estimate. AI can approve or refer to a human, never decline. The user chooses cash or a partner repair with a loaner phone; random human audits and appeals are shown. |
| 7. Partner app | Forecover embedded in "DashGo", a fictional delivery platform. |
| 8. Traveller | Mary, a concert-goer and frequent traveller. In April she holds event cover for a concert (HK$1,000 ticket) plus device, MTR and scam cover; for her May concert trip to Tokyo she adds travel and flight delay. Press `E` to simulate the organiser cancelling (HK$250 paid automatically). |

After the bundle is proposed there is an identity-check placeholder (HKID or passport, plus the helper's document when helper cover is chosen). It is simulated and collects no ID data; production would hand off to the insurer's licensed eKYC provider.

`/partner` is the partner console: KPIs, plans, seasonal cover mix, unit economics, an interactive prevention test, responsible-AI controls, and a per-cover pricing check ("Do the numbers work?"). Figures are illustrative.

## Edge cases handled

- **Payouts:** one per cover per day (a signal changing direction, upgrading to No. 9/10, or Signal 8 then Black Rain doesn't pay twice), at most 3 a month per cover, working hours that cross midnight, and MTR payouts only for the user's own lines.
- **Anti-gaming:** no new or increased weather cover while a cyclone signal is in force; event cover needs 14 days' notice; new device, pet and contents cover have waiting periods.
- **Claims:** any claim-based cover, with the right evidence for each. Rules run first: cover not held, before cover started or in the future is blocked; waiting-period and possible duplicate claims go to a person; amounts above the limit are capped. AI approves or refers, never declines; random audits and appeals.
- **Plans over time:** billing cycles run month after month; users add, edit and cancel their own plans (dates validated, history kept), and the AI re-suggests protection, prevention and rewards.
- **Open-ended input:** "Can't find it? Tell us" maps needs to the closest cover or records unmet demand for partners; users can propose their own prevention actions; "More ideas" asks the AI for further actions.
- **ID check placeholder:** the demo panel switches between verified, too blurry, expired and name mismatch (manual review). No ID data is collected.

## Plans

| Plan | Price | Covers | For |
| --- | --- | --- | --- |
| Starter | HK$40/month | up to 2 | Students and part-timers |
| Essential | HK$70/month or HK$17/week | up to 3 | Gig workers and renters |
| Plus | HK$100/month | up to 4 | Young professionals and travellers |
| Max | HK$150/month | up to 5, priority claims | Families and frequent travellers |

Prices are fixed per plan (never set per person). The AI recommends a plan from the questionnaire answers and splits it across covers; the user chooses the plan and can change it any month (`src/lib/plans.ts`).

## Covers

| Cover | Type | Pays |
| --- | --- | --- |
| Weather income | Automatic | HKO Signal 8+ or Black Rainstorm in working hours; priced by season |
| Device | Claim | Screen or accidental damage, photo-assessed |
| Personal accident | Claim | Accidental death, disability and medical |
| Travel | Claim | Medical treatment abroad |
| Flight delay | Automatic | Delay of 3 hours or more |
| Bicycle theft & damage | Claim | Locked theft (police report) or damage |
| Domestic helper | Claim | Statutory employees' compensation plus helper medical |
| MTR disruption | Automatic | 30 min+ disruption on your line at commute time (simulated feed) |
| Scam & e-wallet fraud | Claim | Unauthorised transactions and reported scams |
| Home contents & liability | Claim | Theft, fire and water damage, plus liability; works for renters |
| Pet medical | Claim | Vet treatment for illness or injury |
| Hospital cash | Claim | A fixed amount per day in hospital |
| Outpatient & clinic | Claim | Doctor visits and medicine |
| Concert & event tickets | Automatic | Organiser cancels or postpones: 25% of ticket cover for non-refundable fees and travel. Can't attend (hospital, Signal 8 at showtime, transport suspended): full ticket value. Bought 14+ days ahead, cost spread over the months before the show |

Each cover is priced so expected claims (claims per month × average paid) are 50–60% of premium at a typical premium. Covers whose claim cost doesn't shrink with the limit (device, travel, bicycle, helper) have a minimum premium. `src/lib/covers.test.ts` enforces 40–70% at the typical premium and at most 70% at the minimum.

## How it works

- **The optimiser sets numbers, the AI explains them.** `src/lib/optimiser.ts` splits the plan price in proportion to risk weight (HK$5 steps, with per-cover minimums), up to the plan's cover count. It is deterministic and unit-tested. The AI never sets prices or amounts.
- **AI (Kimi, OpenAI-compatible API)** handles the questionnaire, free-text interpretation, rebalance rationale, prevention photo checks and claim assessment through one server route, `src/app/api/ai/route.ts`. Every reply is validated with zod. A saved reply is used if the AI is slow, fails or is forced off.
- **Trigger engine.** `src/app/api/weather/route.ts` proxies the HKO open-data warning summary (`warnsum`). The client polls it every minute. Simulated warnings use HKO's exact JSON format and the same parser (`src/lib/hko.ts`).
- **Points and rewards.** Only verified actions earn points, capped at 25 a month so reward cost stays below the claims avoided. Points redeem for cash coupons (credited to the wallet) and merchant co-funded vouchers (`src/lib/rewards.ts`).
- **State.** Demo state lives in the browser (zustand + localStorage) and can be reset at any time.

## Run locally

```bash
npm install
cp .env.example .env.local   # then set KIMI_API_KEY
npm run dev                  # http://localhost:3000
```

```bash
npm test          # optimiser unit tests
npm run lint
npm run build
```

## Demo mode cheat sheet

On a laptop the app shows in a phone frame with presenter controls beside it. On a phone the app is full screen; **long-press the logo** to open the controls.

| Key | Action |
| --- | --- |
| `1`–`8` | Jump to a scene |
| `T` | Simulate Standby Signal No. 1 (locks new weather cover) |
| `S` / `B` / `M` / `E` | Simulate Signal 8 / Black Rainstorm / MTR disruption on the user's line / event cancellation |
| `C` | Clear simulations (back to the live HKO feed) |
| `R` | Reset the current persona |
| `H` | Hide the controls (for clean recording) |

- The **Force saved AI replies** toggle runs everything offline from saved replies. Use it if Wi-Fi is unreliable.
- A badge shows whether each reply was **Live AI** or a **Saved reply**.
- Scene 5 starts the May (typhoon season) cycle so the payout uses the rebalanced cover.
- Photos: on a phone the rear camera opens; on a laptop a file picker opens. For the prevention task, use a real photo of a phone in its case.

## Deploy to Vercel

1. Import `adamchoi787/forecover` at [vercel.com/new](https://vercel.com/new). The framework is detected as Next.js.
2. Add the environment variable `KIMI_API_KEY` under Project → Settings → Environment Variables. `KIMI_BASE_URL` and `KIMI_MODEL` are optional.
3. Deploy. Open the site once before going on stage so the first AI reply is warm.

The API key stays on the server and is never sent to the browser.

`/api/ai` is rate-limited so the public endpoint can't run up the Kimi bill: 15 requests a minute and 150 a day per visitor, and 1,000 a day across all visitors per server instance. Over the limit it returns `429` and the app uses saved replies. Override with `AI_RATE_PER_MINUTE`, `AI_RATE_PER_DAY` and `AI_RATE_GLOBAL_PER_DAY` (`src/lib/rateLimit.ts`).

## Project structure

```
src/
  app/            page, partner console, API routes (ai, weather)
  components/     app shell, screens, phone frame, demo panel, partner embed
  lib/            optimiser, covers, personas, prevention, HKO parser, AI contracts, store
```
