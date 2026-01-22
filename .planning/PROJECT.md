# Islamic Dream Interpretation

## What This Is

A premium Islamic dream interpretation platform (web + mobile) that combines AI-powered interpretations with authentic scholarly sources. Users submit dreams and receive culturally-specific interpretations based on their school of thought (South Asian, Arabic, Turkish traditions), with real citations from classical Islamic texts. The app tracks users' dream journeys over time with streaks and pattern insights — "your faith extends into your sleep."

Built to feel like Calm or Headspace: polished, trustworthy, substantial. Not a chatbot experiment, but a serious spiritual wellness tool.

## Core Value

Structured, scholarly-grounded dream interpretation that respects Islamic traditions and tracks spiritual growth over time — making users feel their faith is honored, not trivialized.

## Requirements

### Validated

<!-- Existing and working in current codebase -->

- [x] Dream submission with school of thought selection — existing
- [x] AI interpretation via RAG pipeline (OpenAI + Pinecone) — existing
- [x] Fidelity scoring (verified, scholarly, interpreted, speculative) — existing
- [x] Dream dictionary with symbol categories — existing
- [x] Multi-language support (English, Arabic, Urdu) — existing
- [x] User authentication (email/password) — existing
- [x] Dream history list — existing
- [x] Settings page with preferences — existing

### Active

<!-- Current scope. Building toward these. -->

**Payments & Monetization**
- [ ] Pay-per-interpretation via Apple Pay
- [ ] Payment flow integrated into dream submission
- [ ] Pricing display and confirmation

**Premium Features**
- [ ] Scholar review as paid add-on
- [ ] Premium badge/status for reviewed interpretations

**Retention & Engagement**
- [ ] Dream streaks (consecutive days with dreams logged)
- [ ] Dream pattern insights (recurring themes, symbols)
- [ ] Enhanced dream history with filtering and search

**Growth**
- [ ] Referral/invitation system
- [ ] Invite tracking and rewards
- [ ] Shareable invite links

**Professional Polish**
- [ ] Terms of Service page
- [ ] Privacy Policy page
- [ ] About page
- [ ] Contact/Support page
- [ ] Calm/Headspace-tier UI redesign
- [ ] Onboarding flow for new users

**Broken Features to Fix**
- [ ] Google OAuth (button exists, not implemented)
- [ ] Forgot password flow (link exists, page missing)
- [ ] Privacy/Terms links in footer (404)

**Technical Foundation**
- [ ] Test coverage for critical paths
- [ ] Error handling with user feedback (not just console.log)
- [ ] Type safety improvements (remove `any` types)

### Out of Scope

- Complex subscription tiers — keep pricing simple (pay-per-use + premium add-on)
- Real-time chat with scholars — async review only
- Community/social features — beyond referrals, no forums or social feeds
- Admin dashboard redesign — functional is fine for now
- Offline mobile support — requires internet

## Context

**Team:** Two people — developer + product partner with deep community connections.

**Community connection:** Partner is a devout South Asian Muslim, studies with scholars, deeply connected in the community. This provides credibility and access to qualified reviewers.

**Existing codebase:** Functional monorepo with Next.js web, Expo mobile, Supabase backend, and RAG pipeline. Core interpretation flow works. Needs polish, payments, and professional completion.

**Competitive landscape:** Generic AI chatbots exist, but nothing structured and culturally-specific for Islamic dream interpretation with scholarly citations.

**Target users:** Muslims who take dream interpretation seriously as part of their faith, willing to pay small amounts for quality and credibility.

## Constraints

- **Platform**: Web + Mobile (Expo) — both must ship
- **Payments**: Apple Pay only for v1 (frictionless)
- **Quality bar**: Must feel like a VC-backed wellness app (Calm/Headspace tier)
- **Credibility**: Scholarly sources and citations are non-negotiable
- **Timeline**: Ship quality over speed, but no wasted effort

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Pay-per-use vs subscription | Lower friction for first-time users, dreams are episodic not daily | — Pending |
| Apple Pay only | Simplicity, trust, frictionless mobile experience | — Pending |
| Scholar review as premium | Differentiates free vs paid, creates upsell path | — Pending |
| Keep mobile app | Users expect mobile for personal/spiritual apps | — Pending |
| Web-first launch | Easier to iterate, no app store delays | — Pending |

---
*Last updated: 2026-01-22 after initialization*
