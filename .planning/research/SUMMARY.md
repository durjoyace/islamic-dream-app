# Project Research Summary

**Project:** Islamic Dream Interpretation Platform (Premium Milestone)
**Domain:** Premium spiritual/wellness app with payments (Islamic niche)
**Researched:** 2026-01-22
**Confidence:** HIGH

## Executive Summary

Building a Calm/Headspace-quality Islamic dream interpretation app requires a unified cross-platform payment architecture centered on **RevenueCat** for subscription/entitlement management with **Stripe** for web payments and **native StoreKit/Play Billing** for mobile. This stack minimizes platform fees (2.9% web vs 30% app store), handles the complexity of receipt validation and cross-platform sync, and integrates cleanly with the existing Supabase infrastructure. The key architectural decision is making RevenueCat the single source of truth for entitlements, with Supabase Edge Functions processing webhooks and enforcing feature gating via RLS policies.

The critical risks for this project are uniquely domain-specific: (1) **AI-generated Islamic content must be verified** - fabricated hadiths or misattributed Quran references will permanently destroy trust in the tight-knit Muslim community; (2) **Apple Pay cannot be used for digital goods** - the app must use StoreKit IAP for interpretations or face App Store rejection; (3) **Payment processor discrimination** is documented against Islamic businesses (LaunchGood was dropped by three processors), making StoreKit the safer primary path. Scholar review is not a "nice to have" premium feature - it is essential infrastructure for content credibility.

The recommended approach is to build the entitlement infrastructure and payment webhooks first (Phase 1), then implement subscription flows (Phase 2), followed by the pay-per-use credit system for scholar reviews (Phase 3), referral system (Phase 4), and premium UX polish including paywall optimization (Phase 5). This order respects technical dependencies (entitlements must exist before subscriptions can grant them) and prioritizes the revenue-generating features that fund further development.

## Key Findings

### Recommended Stack

RevenueCat serves as the unified subscription and entitlement layer across iOS, Android, and web platforms. It handles the notorious complexity of receipt validation, subscription state management, and cross-platform sync. Stripe processes web payments through RevenueCat Web Billing (taking advantage of the May 2025 ruling allowing US iOS users to use external checkout without Apple's 30% cut). For premium UI animations befitting a Calm-quality app, React Native Reanimated and Lottie provide native-thread performance.

**Core technologies:**
- **RevenueCat SDK** (9.7.1+): Mobile IAP and web subscriptions - unified entitlement management across all platforms
- **Stripe** (API 2025-12): Web payments at 2.9% + 30c vs 15-30% app store fees
- **Supabase Edge Functions**: Webhook handlers and entitlement sync - direct database access, reduced attack surface
- **React Native Reanimated** (3.x): High-performance animations on native thread for premium feel
- **Lottie** (6.x): Premium loading and success state animations

**What NOT to use:**
- `expo-in-app-purchases` - DEPRECATED as of August 2023
- `react-native-iap` without backend - no receipt validation = security vulnerability
- Apple Pay for digital goods - App Store rejection guaranteed
- Stripe for non-US mobile subscriptions - violates App Store rules

### Expected Features

**Must have (table stakes):**
- Unlimited dream submissions for premium tier
- Full interpretation library (content depth is primary differentiator)
- Streak tracking with protection (retention mechanic)
- Offline access (mobile users expect this)
- Dream history/journal (foundation for personalization)
- Daily reminders/notifications (habit formation)
- Progress visualization (sense of accomplishment)

**Should have (competitive differentiation):**
- Community prayer/dua requests (social proof, retention)
- AI-personalized insights and pattern recognition
- Sleep/bedtime content (Quran recitations, nasheeds)
- Community challenges (Ramadan, special occasions - Hallow's Pray40 got 2M participants)
- Islamic calendar integration (contextualize dreams during blessed nights)

**Defer (v2+):**
- Scholar Q&A direct access (requires partnerships)
- Family plans (B2B expansion)
- Mosque partnerships (distribution channel)
- Multiple guide voices (requires content production)

**Pricing benchmark:** $9.99/month, $59.99/year, $299.99 lifetime (competitive for niche market)

### Architecture Approach

The architecture follows a hub-and-spoke model with RevenueCat as the entitlement hub. Payment events from App Store, Google Play, and Stripe all flow to RevenueCat, which sends webhooks to Supabase Edge Functions. These functions update the `user_entitlements` table, and RLS policies enforce feature access. This centralizes payment logic server-side (not client-side) and provides a single source of truth that syncs across platforms.

**Major components:**
1. **RevenueCat Layer** - Single source of truth for subscriptions and entitlements across all platforms
2. **Supabase Edge Functions** - Webhook handlers, credit operations, referral processing (CRITICAL: payment logic lives here, not client-side)
3. **Entitlement Database** - `user_entitlements`, `credit_ledger`, `referral_codes`, `referral_conversions` tables with RLS
4. **FeatureGate Component** - Wrapper pattern for clean feature gating in UI (no scattered billing checks)
5. **Credit System** - Ledger pattern with PostgreSQL atomic functions to prevent race conditions

### Critical Pitfalls

1. **Apple Pay vs StoreKit confusion** - Digital goods (interpretations) MUST use StoreKit IAP, not Apple Pay. Using Apple Pay causes immediate App Store rejection (rule 3.1.1). Prevention: Use RevenueCat SDK which handles StoreKit correctly.

2. **AI-generated fabricated hadiths** - LLMs hallucinate Islamic sources; Muslim community will detect and never trust app again. Prevention: Never display raw AI output. Implement citation verification, partner with scholars, add confidence scoring, make scholar review essential infrastructure (not optional premium feature).

3. **Payment processor discrimination** - Documented against Islamic businesses (LaunchGood dropped by 3 processors). Prevention: Use StoreKit as primary payment (Apple handles processing). Have backup processor relationship ready.

4. **Missing StoreKit transaction listener** - Purchases complete but app doesn't recognize them. Users pay but don't receive content. Prevention: Set up `Transaction.updates` listener on app launch, not just in purchase flow.

5. **Wrong paywall timing** - Pre-paywall shows 1% conversion; post-first-session shows 20%. Prevention: Let user submit one free interpretation to experience value, THEN show paywall.

## Implications for Roadmap

Based on research, suggested phase structure:

### Phase 1: Payment Foundation
**Rationale:** All premium features depend on entitlement infrastructure. Database schema and webhook handlers must exist before any payment flow can work. RevenueCat and Stripe accounts must be configured first.
**Delivers:** Database tables (`user_entitlements`, `credit_ledger`, `subscription_events`), RevenueCat webhook handler, Stripe webhook handler, entitlement verification functions
**Addresses:** Foundation for unlimited dreams, premium content access
**Avoids:** Pitfall #4 (transaction listener missing), Pitfall #9 (StoreKit configuration)

### Phase 2: Subscription Flows
**Rationale:** Subscriptions are the primary revenue driver. Must work on web (lower fees) and mobile (where users are) with cross-platform sync.
**Delivers:** Web subscription via RevenueCat Web Billing, mobile subscription via RevenueCat SDK, subscription management UI, Apple Pay on web
**Uses:** RevenueCat SDK, Stripe, Supabase Edge Functions from Phase 1
**Avoids:** Pitfall #1 (Apple Pay vs StoreKit), Pitfall #3 (processor discrimination via StoreKit insulation)

### Phase 3: Credit System & Scholar Review
**Rationale:** Pay-per-use credits for scholar review require the ledger system. Scholar review is essential for content credibility, not optional.
**Delivers:** Credit purchase flow, credit balance display, credit consumption for scholar review, scholar review request flow
**Implements:** Credit ledger with atomic PostgreSQL functions to prevent race conditions
**Avoids:** Pitfall #2 (fabricated content - scholar review provides verification layer), Pitfall #6 (consumable architecture mistakes), Pitfall #8 (hidden fees - clear pricing display)

### Phase 4: Referral System
**Rationale:** Can be built in parallel with Phase 3 since it only depends on Phase 1 database. Drives organic growth once premium features exist.
**Delivers:** Referral code generation, referral link handling, double-sided rewards (both referrer and referred get credits)
**Implements:** Referral tables and qualification tracking
**Addresses:** Growth mechanism with credits as incentive

### Phase 5: Premium UX Polish
**Rationale:** Paywall timing and UI polish require working payment flows to test against. This is iteration, not foundation.
**Delivers:** Optimized paywall timing, streak protection UI, Lottie animations, accessibility improvements, regional pricing
**Avoids:** Pitfall #5 (wrong paywall timing), Pitfall #7 (aggressive streak guilt), Pitfall #11 (accessibility), Pitfall #12 (regional pricing)

### Phase 6: App Store Submission
**Rationale:** Final phase after all features are tested. Religious apps get extra scrutiny.
**Delivers:** App Store and Play Store submissions with proper sandbox testing credentials
**Avoids:** Pitfall #13 (religious content guidelines), Pitfall #14 (IAP issues - #3 most common rejection reason)

### Phase Ordering Rationale

- **Dependency chain:** Entitlements (Phase 1) -> Subscriptions (Phase 2) -> Credits (Phase 3). Each phase requires the previous.
- **Revenue first:** Subscription flow (Phase 2) generates revenue before credit system complexity (Phase 3).
- **Parallel work possible:** Phase 4 (referrals) can run in parallel with Phase 3 since both only depend on Phase 1.
- **Polish last:** UX optimization (Phase 5) requires working payment flows to A/B test against real user behavior.
- **Islamic content verification:** Scholar review (Phase 3) is prioritized because it addresses the critical trust pitfall.

### Research Flags

Phases likely needing deeper research during planning:
- **Phase 3 (Credits/Scholar):** Complex multi-step flow. Need to research scholar queue management, notification to scholars, and review completion workflow.
- **Phase 5 (UX Polish):** Paywall timing needs A/B testing framework. Regional pricing requires market research on Muslim-majority countries.

Phases with standard patterns (skip research-phase):
- **Phase 1 (Foundation):** Well-documented RevenueCat/Supabase webhook patterns.
- **Phase 2 (Subscriptions):** Standard RevenueCat implementation with extensive documentation.
- **Phase 4 (Referrals):** Simple code-based tracking with credits as rewards.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | RevenueCat is industry standard for cross-platform IAP. Verified with official docs and recent GitHub releases. |
| Features | HIGH | Based on analysis of Calm, Headspace, Hallow, Pray.com, Muslim Pro. Clear patterns emerge. |
| Architecture | HIGH | RevenueCat + Supabase Edge Functions is a documented pattern. Makerkit and Supabase official examples verify approach. |
| Pitfalls | MEDIUM-HIGH | Payment pitfalls verified via Apple docs. Islamic content pitfalls based on research + Muslim community articles. Some processor discrimination sources are news articles. |

**Overall confidence:** HIGH

### Gaps to Address

- **Scholar recruitment:** Research did not cover how to find and onboard qualified Islamic scholars. This is a business/partnership question, not technical.
- **Content verification system:** How exactly to verify hadith citations against authenticated databases needs implementation research. No off-the-shelf solution found.
- **Regional pricing specifics:** Research identified need for regional pricing but did not research specific price points for Indonesia, Pakistan, Egypt, Turkey markets.
- **Notification timing:** "Respect Islamic prayer times" mentioned but specific implementation (which prayer times, which timezones) needs user research.

## Sources

### Primary (HIGH confidence)
- [RevenueCat React Native SDK](https://github.com/RevenueCat/react-native-purchases) - v9.7.1 January 2026
- [RevenueCat Web Billing](https://www.revenuecat.com/docs/web/web-billing/overview) - Official documentation
- [Stripe React Native SDK](https://github.com/stripe/stripe-react-native/releases) - v0.57.3 January 2026
- [Apple In-App Purchase Guidelines](https://developer.apple.com/in-app-purchase/)
- [Supabase Stripe Webhooks](https://supabase.com/docs/guides/functions/examples/stripe-webhooks)
- [App Store Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)

### Secondary (MEDIUM confidence)
- [Calm Premium Offerings](https://support.calm.com/hc/en-us/articles/360008536834)
- [Headspace Subscription Pricing](https://help.headspace.com/hc/en-us/articles/115015331867)
- [Hallow Business Breakdown](https://research.contrary.com/company/hallow)
- [StoreKit 2 Implementation Guide](https://medium.com/@dhruvinbhalodiya752/mastering-storekit-2-in-swiftui)
- [Headspace Gamification Case Study](https://trophy.so/blog/headspace-gamification-case-study)

### Tertiary (LOW confidence - needs validation)
- [Islamic Apps Payment Processor Issues](https://wisconsinmuslimjournal.org/https-www-theguardian-com-technology-2025-jan-01-muslim-friendly-websites-apps/) - News article about LaunchGood
- [AI Impact on Islam](https://medium.com/@unfilteredreasoning/ais-impact-on-islam) - Blog post on fabricated hadiths
- [Anti-Muslim Bias in LLMs](https://www.tandfonline.com/doi/full/10.1080/17579961.2025.2469351) - Academic research on model bias

---
*Research completed: 2026-01-22*
*Ready for roadmap: yes*
