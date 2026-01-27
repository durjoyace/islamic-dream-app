# Roadmap: Islamic Dream Interpretation Premium Launch

## Overview

Transform the existing functional Islamic dream interpretation platform into a premium, App Store-ready product. This journey fixes broken features first (authentication, legal pages), then builds payment infrastructure (RevenueCat + Stripe), implements user-facing payment flows with onboarding, adds premium scholar review features, creates engagement and growth mechanics, and finishes with Calm/Headspace-quality UI polish before launch.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3, 4, 5, 6): Planned milestone work
- Decimal phases (e.g., 2.1, 2.2): Urgent insertions if needed (marked INSERTED)

- [x] **Phase 1: Foundation & Stability** - Fix broken auth, add legal pages, establish technical foundation
- [x] **Phase 2: Payment Infrastructure** - RevenueCat setup, database tables, webhook handlers
- [x] **Phase 3: Payment Flows & Onboarding** - Web + mobile payments, free trial onboarding
- [x] **Phase 4: Scholar Review** - Premium add-on with scholar verification
- [x] **Phase 5: Engagement & Growth** - Streaks, patterns, referrals, sharing
- [x] **Phase 6: Premium Polish & Launch** - Calm/Headspace quality UI, mobile builds

## Phase Details

### Phase 1: Foundation & Stability
**Goal**: Fix all broken features and establish a stable, professional foundation before building new capabilities
**Depends on**: Nothing (first phase)
**Requirements**: AUTH-02, AUTH-03, AUTH-04, LEGAL-01, LEGAL-02, LEGAL-03, LEGAL-04, TECH-04, TECH-05, FIX-01, FIX-02, FIX-03, FIX-04
**Success Criteria** (what must be TRUE):
  1. User can sign in with Google OAuth and maintain session
  2. User can reset forgotten password via email link
  3. User can access Terms of Service, Privacy Policy, About, and Contact pages from footer
  4. Errors display user-friendly messages with retry options (not just console logs)
  5. TypeScript strict mode enabled with no `any` types in modified code
**Plans**: 3 plans (Wave 1: 01-01, 01-02 parallel | Wave 2: 01-03)

Plans:
- [x] 01-01-PLAN.md - Authentication fixes (Google OAuth, password reset, email verification)
- [x] 01-02-PLAN.md - Legal and professional pages (Terms, Privacy, About, Contact)
- [x] 01-03-PLAN.md - Technical foundation (error handling, TypeScript, monitoring)

### Phase 2: Payment Infrastructure
**Goal**: Establish the backend infrastructure that all payment flows depend on
**Depends on**: Phase 1
**Requirements**: PAY-06, TECH-01, TECH-02
**Success Criteria** (what must be TRUE):
  1. RevenueCat webhook receives and processes subscription events
  2. User entitlements table correctly reflects subscription status
  3. Test coverage exists for authentication and payment webhook flows
**Plans**: 2 plans (Wave 1: 02-01 | Wave 2: 02-02)

Plans:
- [x] 02-01-PLAN.md - Database schema and webhook handler (entitlements table, RevenueCat webhook, useEntitlements hook)
- [x] 02-02-PLAN.md - Test coverage (Vitest setup, auth tests, entitlements tests, webhook tests)

### Phase 3: Payment Flows & Onboarding
**Goal**: Users can purchase interpretations on web and mobile, with a compelling onboarding experience
**Depends on**: Phase 2
**Requirements**: PAY-01, PAY-02, PAY-03, PAY-04, PAY-05, ONBD-01, ONBD-02, ONBD-03, TECH-03
**Success Criteria** (what must be TRUE):
  1. User can purchase single interpretation via Stripe on web
  2. User can purchase single interpretation via StoreKit on iOS
  3. User can purchase single interpretation via Google Play Billing on Android
  4. New user sees welcome flow and selects school of thought
  5. New user receives one free interpretation before seeing paywall
  6. User can view purchase history and receipts
**Plans**: 6 plans (Wave 1: 03-01, 03-03, 03-04 parallel | Wave 2: 03-02, 03-05 | Wave 3: 03-06 gap closure)

Plans:
- [x] 03-01-PLAN.md - Database & Stripe webhook (purchases table, Stripe webhook handler)
- [x] 03-02-PLAN.md - Web payment flow (Stripe checkout, success/cancel pages)
- [x] 03-03-PLAN.md - Mobile payment flow (RevenueCat SDK, purchase screen)
- [x] 03-04-PLAN.md - Onboarding enhancement (welcome flow, free credit trigger)
- [x] 03-05-PLAN.md - Purchase history & tests (history page, webhook tests)
- [x] 03-06-PLAN.md - Gap closure: Wire navigation and credit enforcement (VERIFICATION gaps)

### Phase 4: Scholar Review
**Goal**: Premium users can request and receive verified scholar reviews of their interpretations
**Depends on**: Phase 3
**Requirements**: PREM-01, PREM-02, PREM-03
**Success Criteria** (what must be TRUE):
  1. User can purchase scholar review as add-on during or after interpretation
  2. Scholar-reviewed interpretations display verified badge
  3. User receives notification when scholar review is complete
**Plans**: 3 plans (Wave 1: 04-01 | Wave 2: 04-02 | Wave 3: 04-03 gap closure)

Plans:
- [x] 04-01-PLAN.md - Scholar review purchase flow (database migration, Stripe webhook extension, checkout API, entitlements hook)
- [x] 04-02-PLAN.md - Notification system and verified badge (database trigger, realtime notifications, ScholarVerifiedBadge component)
- [x] 04-03-PLAN.md - Gap closure: Wire purchase flow to dream detail page UI (VERIFICATION gaps)

### Phase 5: Engagement & Growth
**Goal**: Users stay engaged through streaks and patterns, and help grow the platform through referrals
**Depends on**: Phase 3 (needs credits for referral rewards)
**Requirements**: RET-01, RET-02, RET-03, RET-04, RET-05, RET-06, GROW-01, GROW-02, GROW-03, GROW-04, GROW-05
**Success Criteria** (what must be TRUE):
  1. User sees current dream streak and can protect streak from breaking
  2. User sees pattern insights showing recurring themes and symbols
  3. User can enable daily reminder notifications
  4. User can search and filter their dream history
  5. User can generate referral code and share invite link
  6. Both referrer and referred user receive free interpretation credit
  7. User can share interpretation summary to social media
**Plans**: 5 plans (Wave 1: 05-01, 05-03, 05-04 parallel | Wave 2: 05-02, 05-05)

Plans:
- [x] 05-01-PLAN.md - Dream streaks and streak protection (RET-01, RET-02)
- [x] 05-02-PLAN.md - Pattern insights and progress visualization (RET-03, RET-05)
- [x] 05-03-PLAN.md - Notifications and dream history search/filter (RET-04, RET-06)
- [x] 05-04-PLAN.md - Referral system with double-sided rewards (GROW-01, GROW-02, GROW-03, GROW-05)
- [x] 05-05-PLAN.md - Social sharing (GROW-04)

### Phase 6: Premium Polish & Launch
**Goal**: Achieve Calm/Headspace quality bar and prepare for App Store submission
**Depends on**: Phase 5
**Requirements**: UI-01, UI-02, UI-03, UI-04, UI-05, UI-06, DICT-03, DREAM-06, TECH-06
**Success Criteria** (what must be TRUE):
  1. Visual design meets premium wellness app quality bar (Calm/Headspace tier)
  2. Smooth animations throughout using Lottie/Reanimated
  3. Dark mode fully functional
  4. Loading states use skeleton loaders consistently
  5. RTL support works correctly for Arabic/Urdu
  6. User can view interpretation sources with citation details
  7. Symbol details show interpretations from multiple schools
  8. Mobile app builds successfully via EAS Build (not Expo Go)
**Plans**: 5 plans (Wave 1: 06-01 | Wave 2: 06-02, 06-03 parallel | Wave 3: 06-04, 06-05 parallel)

Plans:
- [x] 06-01-PLAN.md - Visual design overhaul (NativeWind v4 upgrade, design system tokens, typography)
- [x] 06-02-PLAN.md - Animations and loading states (Reanimated, Moti skeletons, Lottie)
- [x] 06-03-PLAN.md - Dark mode and RTL polish (ThemeProvider, I18nManager, persistence)
- [x] 06-04-PLAN.md - Dictionary and sources improvements (school-grouped interpretations, expandable citations)
- [x] 06-05-PLAN.md - EAS Build and App Store preparation (eas.json, build profiles, metadata)

## Progress

**Execution Order:**
Phases execute in numeric order: 1 -> 2 -> 3 -> 4 -> 5 -> 6

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Foundation & Stability | 3/3 | **Complete** | 2026-01-23 |
| 2. Payment Infrastructure | 2/2 | **Complete** | 2026-01-23 |
| 3. Payment Flows & Onboarding | 6/6 | **Complete** | 2026-01-23 |
| 4. Scholar Review | 3/3 | **Complete** | 2026-01-25 |
| 5. Engagement & Growth | 5/5 | **Complete** | 2026-01-25 |
| 6. Premium Polish & Launch | 5/5 | **Complete** | 2026-01-27 |

**Total Plans:** 24
**Plans Complete:** 24/24 (100%)
**Requirements Coverage:** 48/48 new requirements mapped (100%)

---
*Roadmap created: 2026-01-23*
*Last updated: 2026-01-27 - MILESTONE COMPLETE - All 24 plans executed*
