# Requirements: Islamic Dream Interpretation

**Defined:** 2026-01-22
**Core Value:** Structured, scholarly-grounded dream interpretation that respects Islamic traditions and tracks spiritual growth over time.

## v1 Requirements

Requirements for initial premium launch. Each maps to roadmap phases.

### Authentication & Onboarding

- [ ] **AUTH-01**: User can sign up with email and password
- [ ] **AUTH-02**: User receives email verification after signup
- [ ] **AUTH-03**: User can reset password via email link
- [ ] **AUTH-04**: User can sign in with Google OAuth
- [ ] **AUTH-05**: User session persists across browser refresh
- [ ] **ONBD-01**: New user sees welcome flow introducing the app
- [ ] **ONBD-02**: User selects school of thought during onboarding
- [ ] **ONBD-03**: User gets one free interpretation to experience value before paywall

### Payments & Monetization

- [ ] **PAY-01**: User can purchase single interpretation via Apple Pay (web)
- [ ] **PAY-02**: User can purchase single interpretation via StoreKit (iOS)
- [ ] **PAY-03**: User can purchase single interpretation via Google Play Billing (Android)
- [ ] **PAY-04**: Payment confirmation shown before purchase
- [ ] **PAY-05**: Purchase receipt/history available to user
- [ ] **PAY-06**: RevenueCat tracks entitlements across platforms

### Dream Submission & Interpretation

- [ ] **DREAM-01**: User can submit dream with text description
- [ ] **DREAM-02**: User can add optional context to dream
- [ ] **DREAM-03**: User can select school of thought for interpretation
- [ ] **DREAM-04**: User receives AI interpretation with citations
- [ ] **DREAM-05**: Interpretation shows fidelity score (verified/scholarly/interpreted/speculative)
- [ ] **DREAM-06**: User can view sources cited in interpretation

### Premium Features

- [ ] **PREM-01**: Scholar review available as paid add-on
- [ ] **PREM-02**: Scholar-reviewed interpretations show verified badge
- [ ] **PREM-03**: User notified when scholar review complete

### Retention & Engagement

- [ ] **RET-01**: User sees dream streak (consecutive days logged)
- [ ] **RET-02**: Streak protection available (miss a day without breaking streak)
- [ ] **RET-03**: User sees pattern insights (recurring themes/symbols)
- [ ] **RET-04**: User can enable daily reminder notifications
- [ ] **RET-05**: User sees progress visualization (dream count, themes over time)
- [ ] **RET-06**: User can search and filter dream history

### Growth & Referrals

- [ ] **GROW-01**: User can generate referral code
- [ ] **GROW-02**: Referred user gets free interpretation credit
- [ ] **GROW-03**: Referrer gets free interpretation credit when referral converts
- [ ] **GROW-04**: User can share interpretation to social media
- [ ] **GROW-05**: User can invite friends via shareable link

### Dictionary

- [ ] **DICT-01**: User can browse dream symbols by category
- [ ] **DICT-02**: User can search for symbols
- [ ] **DICT-03**: Symbol detail shows interpretations from multiple schools
- [ ] **DICT-04**: Symbol detail shows Arabic/Urdu translations

### Professional Pages

- [ ] **LEGAL-01**: Terms of Service page exists and is complete
- [ ] **LEGAL-02**: Privacy Policy page exists and is complete
- [ ] **LEGAL-03**: About page with mission, story, team
- [ ] **LEGAL-04**: Contact/Support page with help options

### UI/UX Polish

- [ ] **UI-01**: Visual design matches Calm/Headspace quality bar
- [ ] **UI-02**: Smooth animations throughout (Lottie/Reanimated)
- [ ] **UI-03**: Dark mode available
- [ ] **UI-04**: Loading states use skeleton loaders
- [ ] **UI-05**: Error states show user-friendly messages with retry options
- [ ] **UI-06**: RTL support for Arabic/Urdu fully working

### Technical Foundation

- [ ] **TECH-01**: Test coverage for authentication flows
- [ ] **TECH-02**: Test coverage for payment flows
- [ ] **TECH-03**: Test coverage for dream submission flow
- [ ] **TECH-04**: Error logging and monitoring in place
- [ ] **TECH-05**: TypeScript strict mode, no `any` types in new code
- [ ] **TECH-06**: Mobile app builds via EAS Build (not Expo Go)

### Bug Fixes (Existing Issues)

- [ ] **FIX-01**: Google OAuth implemented (button exists, not working)
- [ ] **FIX-02**: Forgot password flow implemented (link exists, page missing)
- [ ] **FIX-03**: Privacy/Terms links in footer work (currently 404)
- [ ] **FIX-04**: Settings page type mismatch fixed

## v2 Requirements

Deferred to future release. Tracked but not in current roadmap.

### Community Features

- **COMM-01**: Community prayer/dua requests
- **COMM-02**: Community challenges (Ramadan, special occasions)
- **COMM-03**: Small groups for families/friends

### Advanced Features

- **ADV-01**: Islamic calendar integration
- **ADV-02**: Sleep/bedtime content (Quran recitations)
- **ADV-03**: Offline access to past dreams
- **ADV-04**: Family plans
- **ADV-05**: Multiple language voices for content

### Partnerships

- **PART-01**: Mosque partnerships for distribution
- **PART-02**: Scholar Q&A direct access

## Out of Scope

Explicitly excluded. Documented to prevent scope creep.

| Feature | Reason |
|---------|--------|
| Subscription model | User wants pay-per-use only for v1. May add later based on data. |
| Credit packs | Keep pricing simple with single interpretation purchase |
| Real-time chat with scholars | Too complex, async review sufficient for v1 |
| Social features beyond sharing | Not core to value prop, adds complexity |
| Offline mode | Research showed it's table stakes, but user deferred to v2 |
| Multiple subscription tiers | Keep simple for launch |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| AUTH-01 | — | Existing |
| AUTH-02 | TBD | Pending |
| AUTH-03 | TBD | Pending |
| AUTH-04 | TBD | Pending |
| AUTH-05 | — | Existing |
| ONBD-01 | TBD | Pending |
| ONBD-02 | TBD | Pending |
| ONBD-03 | TBD | Pending |
| PAY-01 | TBD | Pending |
| PAY-02 | TBD | Pending |
| PAY-03 | TBD | Pending |
| PAY-04 | TBD | Pending |
| PAY-05 | TBD | Pending |
| PAY-06 | TBD | Pending |
| DREAM-01 | — | Existing |
| DREAM-02 | — | Existing |
| DREAM-03 | — | Existing |
| DREAM-04 | — | Existing |
| DREAM-05 | — | Existing |
| DREAM-06 | TBD | Pending |
| PREM-01 | TBD | Pending |
| PREM-02 | TBD | Pending |
| PREM-03 | TBD | Pending |
| RET-01 | TBD | Pending |
| RET-02 | TBD | Pending |
| RET-03 | TBD | Pending |
| RET-04 | TBD | Pending |
| RET-05 | TBD | Pending |
| RET-06 | TBD | Pending |
| GROW-01 | TBD | Pending |
| GROW-02 | TBD | Pending |
| GROW-03 | TBD | Pending |
| GROW-04 | TBD | Pending |
| GROW-05 | TBD | Pending |
| DICT-01 | — | Existing |
| DICT-02 | — | Existing |
| DICT-03 | TBD | Pending |
| DICT-04 | — | Existing |
| LEGAL-01 | TBD | Pending |
| LEGAL-02 | TBD | Pending |
| LEGAL-03 | TBD | Pending |
| LEGAL-04 | TBD | Pending |
| UI-01 | TBD | Pending |
| UI-02 | TBD | Pending |
| UI-03 | TBD | Pending |
| UI-04 | TBD | Pending |
| UI-05 | TBD | Pending |
| UI-06 | TBD | Pending |
| TECH-01 | TBD | Pending |
| TECH-02 | TBD | Pending |
| TECH-03 | TBD | Pending |
| TECH-04 | TBD | Pending |
| TECH-05 | TBD | Pending |
| TECH-06 | TBD | Pending |
| FIX-01 | TBD | Pending |
| FIX-02 | TBD | Pending |
| FIX-03 | TBD | Pending |
| FIX-04 | TBD | Pending |

**Coverage:**
- v1 requirements: 52 total
- Already existing: 10
- To build: 42
- Mapped to phases: 0 (pending roadmap creation)

---
*Requirements defined: 2026-01-22*
*Last updated: 2026-01-22 after initial definition*
