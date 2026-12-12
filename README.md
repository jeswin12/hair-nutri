<p align="center"><img src="docs/banner.jpg" width="100%"/></p>

# Hair Nutri

**Food-first nutrition plans for hair thinning and shedding.**
An Android app that turns a short quiz into a personalised 7-day meal plan aimed at the nutrient gaps most often linked to hair loss — built and shipped solo, from idea to Google Play closed testing.

> Status: Google Play **closed testing** · React Native (Expo) · Supabase · Claude API · RevenueCat

<p align="center">
  <img src="docs/screenshots/1-home.jpg" width="250"/>
  <img src="docs/screenshots/2-plan-ready.jpg" width="250"/>
  <img src="docs/screenshots/3-7-day-plan.jpg" width="250"/>
</p>
<p align="center">
  <img src="docs/screenshots/4-myth-vs-fact.jpg" width="250"/>
  <img src="docs/screenshots/5-encyclopedia.jpg" width="250"/>
  <img src="docs/screenshots/6-paywall.jpg" width="250"/>
</p>

---

## The problem
Most hair-loss products push supplements, often with claims the evidence doesn't support. For many people with diet-related shedding, the better first step is food: identify likely gaps (iron, protein, zinc, vitamin D, etc.) and eat to close them.

## What the app does
- **Quiz → profile:** a questionnaire captures diet, lifestyle and hair-loss pattern.
- **AI-generated 7-day plan:** an LLM turns the profile into a personalised, food-based meal plan with explanations, plus one-tap meal swaps.
- **Grocery list:** generated from the plan.
- **Daily nudges & reminders:** push notifications to keep users on plan.
- **Science library & encyclopedia:** myth-vs-fact explainers and a searchable library of 59 hair-relevant foods.
- **Freemium:** paywall and annual subscription via RevenueCat.
- **Auth:** Google Sign-In backed by Supabase Auth.

## Tech stack
| Layer | Choice |
|---|---|
| App | React Native 0.81, Expo SDK 54, Expo Router, TypeScript/JS |
| Backend | Supabase (Postgres, Auth, Storage, Edge Functions) |
| AI | Anthropic Claude (Haiku 4.5) via a Supabase Edge Function |
| Payments | RevenueCat (Google Play Billing) |
| Build & release | EAS Build → Google Play Console |

## Architecture
```
 Android app (Expo)
   ├─ Quiz ──► Supabase Edge Function "hair-ai" ──► Claude API
   │             • builds every prompt server-side
   │             • allergen safety check + retry
   │             • per-device and global daily limits
   │           ◄── 7-day plan (cached on device + saved to Supabase)
   ├─ Supabase Auth (Google Sign-In)
   ├─ Supabase Postgres  (profiles, plans, usage limits)
   └─ RevenueCat         (subscription entitlements)
```
The Claude API key lives only in Supabase secrets. It is never shipped in the app.

## Engineering decisions & lessons
- **Server-side AI.** All Claude calls run in a Supabase Edge Function, so the API key never ships inside the app, prompts can be fixed without an app update, and usage is capped per device and per day to protect against abuse.
- **Don't trust the AI alone for safety.** Testing showed the model sometimes ignored allergies (e.g. fish for a seafood allergy). Every plan and swap is now scanned in code for allergens; unsafe output is regenerated, and if it can't be made safe the user gets an error instead of an unsafe plan.
- **Resolve conflicting inputs explicitly.** Contradictions such as "pescatarian + seafood allergy" are detected and converted to a safe diet, with a notice to the user.
- **Food-first, evidence-led content.** Recommendations stay inside what the research supports; no supplement upsell, no medical diagnosis claims.
- **Structured LLM output.** Prompts require a fixed JSON structure so the UI renders reliably; responses are cached so plans aren't regenerated on every open.
- **Secrets out of source.** App config is read from environment variables; see `.env.example`.

## Running locally
```bash
npm install
cp .env.example .env   # fill in your own Supabase keys
npx expo start
```
Google Sign-In and RevenueCat need a development build (`eas build --profile development`), not Expo Go.

Server side: run `supabase/ai_usage.sql` once, set the `ANTHROPIC_API_KEY` secret, and deploy `supabase/functions/hair-ai`.

## Roadmap
- [x] Move Claude calls to a Supabase Edge Function (server-side key, usage limits)
- [x] Code-level allergen safety checks for plans and swaps
- [ ] Progress photos (private, per-user storage with row-level security)
- [ ] Public Play Store release
- [ ] Photo-based hair assessment (planned, not yet built)

## Disclaimer
Hair Nutri provides general nutrition information, not medical advice. Persistent or sudden hair loss should be assessed by a doctor or dermatologist.

---
Built by **Jeswin Joy** · [LinkedIn](https://www.linkedin.com/in/jeswinjoy-ai/) · [GitHub](https://github.com/jeswin12)
