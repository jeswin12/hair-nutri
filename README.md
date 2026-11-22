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
- **Progress photos:** private photo log stored in Supabase Storage.
- **Freemium:** paywall and annual subscription via RevenueCat.
- **Auth:** Google Sign-In backed by Supabase Auth.

## Tech stack
| Layer | Choice |
|---|---|
| App | React Native 0.81, Expo SDK 54, Expo Router, TypeScript/JS |
| Backend | Supabase (Postgres, Auth, Storage) |
| AI | Anthropic Claude (Haiku 4.5) for plan generation and meal swaps |
| Payments | RevenueCat (Google Play Billing) |
| Build & release | EAS Build → Google Play Console |

## Architecture
```
 Android app (Expo)
   ├─ Quiz ──► Claude API ──► 7-day plan (cached on device + saved to Supabase)
   ├─ Supabase Auth (Google Sign-In)
   ├─ Supabase Postgres  (profiles, plans)
   ├─ Supabase Storage   (progress photos)
   └─ RevenueCat         (subscription entitlements)
```

## Engineering decisions & lessons
- **Food-first, evidence-led content.** Recommendations stay inside what the research supports; no supplement upsell, no medical diagnosis claims.
- **Structured LLM output.** The plan prompt asks for a fixed structure so the UI can render it reliably; responses are cached so the user isn't billed a regeneration on every open.
- **Secrets out of source.** Supabase config is read from environment variables (`.env` locally, EAS env for builds); see `.env.example`.
- **Known limitation, being fixed:** the Claude call currently runs from the client, which means the API key ships inside the app binary. The fix (in progress) moves generation into a Supabase Edge Function so the key lives server-side and calls can be rate-limited per user.

## Running locally
```bash
npm install
cp .env.example .env   # fill in your own Supabase + Anthropic keys
npx expo start
```
Google Sign-In and RevenueCat need a development build (`eas build --profile development`), not Expo Go.

## Roadmap
- [ ] Move Claude calls to a Supabase Edge Function (server-side key, per-user rate limit)
- [ ] Use the signed-in user's session token for storage writes instead of the anon key
- [ ] Public Play Store release
- [ ] Photo-based hair assessment (planned, not yet built)

## Disclaimer
Hair Nutri provides general nutrition information, not medical advice. Persistent or sudden hair loss should be assessed by a doctor or dermatologist.

---
Built by **Jeswin Joy** · [LinkedIn](https://www.linkedin.com/in/jeswin-joy-capm%C2%AE-1455891b1/) · [GitHub](https://github.com/jeswin12)
