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
- [x] **PAY-06**: RevenueCat tracks entitlements across platforms

### Dream Submission & Interpretation

- [ ] **DREAM-01**: User can submit dream with text description
- [ ] **DREAM-02**: User can add optional context to dream
- [ ] **DREAM-03**: User can select school of thought for interpretation
- [ ] **DREAM-04**: User receives AI interpretation with citations
- [ ] **DREAM-05**: Interpretation shows fidelity score (verified/scholarly/interpreted/speculative)
- [x] **DREAM-06**: User can view sources cited in interpretation

### Premium Features

- [x] **PREM-01**: Scholar review available as paid add-on
- [x] **PREM-02**: Scholar-reviewed interpretations show verified badge
- [x] **PREM-03**: User notified when scholar review complete

### Retention & Engagement

- [x] **RET-01**: User sees dream streak (consecutive days logged)
- [x] **RET-02**: Streak protection available (miss a day without breaking streak)
- [x] **RET-03**: User sees pattern insights (recurring themes/symbols)
- [x] **RET-04**: User can enable daily reminder notifications
- [x] **RET-05**: User sees progress visualization (dream count, themes over time)
- [x] **RET-06**: User can search and filter dream history

### Growth & Referrals

- [x] **GROW-01**: User can generate referral code
- [x] **GROW-02**: Referred user gets free interpretation credit
- [x] **GROW-03**: Referrer gets free interpretation credit when referral converts
- [x] **GROW-04**: User can share interpretation to social media
- [x] **GROW-05**: User can invite friends via shareable link

### Dictionary

- [ ] **DICT-01**: User can browse dream symbols by category
- [ ] **DICT-02**: User can search for symbols
- [x] **DICT-03**: Symbol detail shows interpretations from multiple schools
- [ ] **DICT-04**: Symbol detail shows Arabic/Urdu translations

### Professional Pages

- [ ] **LEGAL-01**: Terms of Service page exists and is complete
- [ ] **LEGAL-02**: Privacy Policy page exists and is complete
- [ ] **LEGAL-03**: About page with mission, story, team
- [ ] **LEGAL-04**: Contact/Support page with help options

### UI/UX Polish

- [x] **UI-01**: Visual design matches Calm/Headspace quality bar
- [x] **UI-02**: Smooth animations throughout (Lottie/Reanimated)
- [x] **UI-03**: Dark mode available
- [x] **UI-04**: Loading states use skeleton loaders
- [x] **UI-05**: Error states show user-friendly messages with retry options
- [x] **UI-06**: RTL support for Arabic/Urdu fully working

### Technical Foundation

- [x] **TECH-01**: Test coverage for authentication flows
- [x] **TECH-02**: Test coverage for payment flows
- [ ] **TECH-03**: Test coverage for dream submission flow
- [ ] **TECH-04**: Error logging and monitoring in place
- [ ] **TECH-05**: TypeScript strict mode, no `any` types in new code
- [x] **TECH-06**: Mobile app builds via EAS Build (not Expo Go)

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
| AUTH-01 | - | Existing |
| AUTH-02 | Phase 1 | Pending |
| AUTH-03 | Phase 1 | Pending |
| AUTH-04 | Phase 1 | Pending |
| AUTH-05 | - | Existing |
| ONBD-01 | Phase 3 | Complete |
| ONBD-02 | Phase 3 | Complete |
| ONBD-03 | Phase 3 | Complete |
| PAY-01 | Phase 3 | Complete |
| PAY-02 | Phase 3 | Complete |
| PAY-03 | Phase 3 | Complete |
| PAY-04 | Phase 3 | Complete |
| PAY-05 | Phase 3 | Complete |
| PAY-06 | Phase 2 | Complete |
| DREAM-01 | - | Existing |
| DREAM-02 | - | Existing |
| DREAM-03 | - | Existing |
| DREAM-04 | - | Existing |
| DREAM-05 | - | Existing |
| DREAM-06 | Phase 6 | Complete |
| PREM-01 | Phase 4 | Complete |
| PREM-02 | Phase 4 | Complete |
| PREM-03 | Phase 4 | Complete |
| RET-01 | Phase 5 | Complete |
| RET-02 | Phase 5 | Complete |
| RET-03 | Phase 5 | Complete |
| RET-04 | Phase 5 | Complete |
| RET-05 | Phase 5 | Complete |
| RET-06 | Phase 5 | Complete |
| GROW-01 | Phase 5 | Complete |
| GROW-02 | Phase 5 | Complete |
| GROW-03 | Phase 5 | Complete |
| GROW-04 | Phase 5 | Complete |
| GROW-05 | Phase 5 | Complete |
| DICT-01 | - | Existing |
| DICT-02 | - | Existing |
| DICT-03 | Phase 6 | Complete |
| DICT-04 | - | Existing |
| LEGAL-01 | Phase 1 | Pending |
| LEGAL-02 | Phase 1 | Pending |
| LEGAL-03 | Phase 1 | Pending |
| LEGAL-04 | Phase 1 | Pending |
| UI-01 | Phase 6 | Complete |
| UI-02 | Phase 6 | Complete |
| UI-03 | Phase 6 | Complete |
| UI-04 | Phase 6 | Complete |
| UI-05 | Phase 1 | Complete |
| UI-06 | Phase 6 | Complete |
| TECH-01 | Phase 2 | Complete |
| TECH-02 | Phase 2 | Complete |
| TECH-03 | Phase 3 | Complete |
| TECH-04 | Phase 1 | Pending |
| TECH-05 | Phase 1 | Pending |
| TECH-06 | Phase 6 | Complete |
| FIX-01 | Phase 1 | Pending |
| FIX-02 | Phase 1 | Pending |
| FIX-03 | Phase 1 | Pending |
| FIX-04 | Phase 1 | Pending |

**Coverage:**
- v1 requirements: 58 total
- Already existing: 10
- To build: 48
- Mapped to phases: 48/48 (100%)

**Phase Distribution:**
| Phase | Requirements |
|-------|--------------|
| Phase 1 | 13 (AUTH-02, AUTH-03, AUTH-04, LEGAL-01-04, TECH-04, TECH-05, UI-05, FIX-01-04) |
| Phase 2 | 3 (PAY-06, TECH-01, TECH-02) |
| Phase 3 | 9 (PAY-01-05, ONBD-01-03, TECH-03) |
| Phase 4 | 3 (PREM-01-03) |
| Phase 5 | 11 (RET-01-06, GROW-01-05) |
| Phase 6 | 9 (UI-01-04, UI-06, DICT-03, DREAM-06, TECH-06) |

---
*Requirements defined: 2026-01-22*
*Last updated: 2026-01-23 - Phase mappings added*
