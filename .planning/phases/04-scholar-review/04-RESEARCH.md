# Phase 4: Scholar Review - Research

**Researched:** 2026-01-23
**Domain:** Premium add-on purchases, notification systems, verified badge UI
**Confidence:** HIGH

## Summary

This phase implements the scholar review feature as a premium paid add-on, allowing users to request and receive verified scholar reviews of their AI-generated dream interpretations. The research covers three main areas: (1) purchasing scholar review as an add-on during or after interpretation, (2) displaying verified badges for scholar-reviewed interpretations, and (3) notifying users when reviews are complete.

The existing codebase already has significant infrastructure in place:
- Database schema: `scholar_reviews`, `notifications`, `review_audit_log` tables exist with appropriate RLS policies
- UI scaffolding: Scholar queue page and review page exist at `/scholar/queue` and `/scholar/review/[id]`
- Hooks: `useScholarReviewQueue`, `useSubmitScholarReview`, `useRequestScholarReview` exist in `packages/api-client`
- Payment infrastructure: Stripe (web) and RevenueCat (mobile) are already configured

The main gaps to address are: (1) paid scholar review purchase flow integrated with existing payment infrastructure, (2) notification delivery mechanism for review completion, and (3) verified badge UI component for scholar-reviewed interpretations.

**Primary recommendation:** Extend the existing Stripe webhook to handle `scholar_review` product type, add push notification support via `expo-notifications` (mobile) and Supabase realtime (web), and create a `ScholarVerifiedBadge` UI component.

## Standard Stack

The established libraries/tools for this domain:

### Core (Already in Project)
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| @supabase/supabase-js | ^2.39.0 | Database, Auth, Realtime | Already used throughout |
| @tanstack/react-query | ^5.17.0 | Data fetching/caching | Already used for all hooks |
| stripe | ^20.2.0 | Web payments | Already configured |
| react-native-purchases | ^9.7.1 | Mobile IAP | RevenueCat SDK already configured |

### To Add for Notifications
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| expo-notifications | ^0.28.x | Mobile push notifications | Required for PREM-03 on mobile |
| expo-device | ^6.0.x | Device detection | Required for expo-notifications |
| web-push | ^3.6.x | Web push (optional) | Only if in-app notifications insufficient |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Supabase Realtime | Firebase FCM | FCM more complex, Realtime already available |
| expo-notifications | OneSignal | OneSignal adds third-party dependency |
| In-app notifications | Email | Email requires SMTP setup, in-app is immediate |

**Installation:**
```bash
# Mobile app
cd apps/mobile
npx expo install expo-notifications expo-device

# Web (optional - only if PWA push needed)
cd apps/web
pnpm add web-push
```

## Architecture Patterns

### Existing Project Structure (Relevant Files)
```
supabase/migrations/
  006_reviews.sql           # scholar_reviews, notifications tables
  007_rls_policies.sql      # RLS for scholar_reviews, notifications
supabase/functions/
  stripe-webhook/           # Handles checkout.session.completed
apps/web/app/(scholar)/
  scholar/queue/page.tsx    # Scholar review queue UI
  scholar/review/[id]/      # Scholar review form
apps/web/app/(dashboard)/
  dreams/[id]/page.tsx      # Dream detail with review section
packages/api-client/src/hooks/
  useAdmin.ts               # useScholarReviewQueue, useSubmitScholarReview
  useDreams.ts              # useRequestScholarReview
packages/ui/src/composed/
  FidelityBadge/            # Existing fidelity badge pattern
```

### Pattern 1: Add-on Purchase During Interpretation
**What:** User can optionally add scholar review when submitting dream
**When to use:** Dream submission flow
**Example:**
```typescript
// In useSubmitDream mutation - extend to handle review_requested
const { data: dream, error } = await supabase
  .from("dream_submissions")
  .insert({
    user_id: user.id,
    dream_text: input.dream_text,
    review_requested: input.review_requested, // Already in schema
    // ...
  });

// If review requested, check for scholar_review entitlement
if (input.review_requested) {
  const hasCredit = await checkScholarReviewCredit(user.id);
  if (!hasCredit) {
    // Redirect to purchase flow
  } else {
    // Consume credit and queue for review
    await consumeScholarReviewCredit(user.id, dream.id);
  }
}
```

### Pattern 2: Post-Interpretation Add-on Purchase
**What:** User can request scholar review after viewing AI interpretation
**When to use:** Dream detail page
**Example:**
```typescript
// Existing pattern in dreams/[id]/page.tsx
// Add purchase flow before calling useRequestScholarReview
const handleRequestReview = async () => {
  const hasCredit = await checkScholarReviewCredit(user.id);

  if (!hasCredit) {
    // Redirect to scholar review purchase page
    // or show inline purchase modal
    router.push(`/purchase/scholar-review?dream_id=${dreamId}`);
    return;
  }

  // Consume credit and request review
  await requestReview.mutateAsync(dreamId);
};
```

### Pattern 3: Notification on Review Completion
**What:** Database trigger creates notification row, clients receive via realtime/push
**When to use:** After scholar submits review
**Example:**
```sql
-- Database trigger (add to existing schema)
CREATE OR REPLACE FUNCTION notify_review_complete()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status IN ('approved', 'revised', 'rejected')
     AND (OLD.status IS NULL OR OLD.status = 'in_review' OR OLD.status = 'pending') THEN
    INSERT INTO notifications (user_id, type, title, message, data)
    SELECT
      ds.user_id,
      'review_completed',
      'Scholar Review Complete',
      'Your dream interpretation has been reviewed by a scholar',
      jsonb_build_object(
        'dream_id', NEW.dream_id,
        'review_id', NEW.id,
        'status', NEW.status
      )
    FROM dream_submissions ds
    WHERE ds.id = NEW.dream_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_review_status_change
  AFTER UPDATE ON scholar_reviews
  FOR EACH ROW
  EXECUTE FUNCTION notify_review_complete();
```

### Anti-Patterns to Avoid
- **Polling for notifications:** Use Supabase Realtime subscriptions instead
- **Coupling purchase to review creation:** Keep payment webhook idempotent, just grant credits
- **Blocking scholar review on payment success:** Grant credit first, let review request consume it

## Don't Hand-Roll

Problems that look simple but have existing solutions:

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Push notification tokens | Custom token storage | expo-notifications + Supabase table | Expo handles platform differences |
| Real-time notification delivery | WebSocket server | Supabase Realtime | Already configured, RLS-aware |
| Payment processing | Custom card handling | Stripe Checkout + webhook | PCI compliance, idempotency |
| Badge styling | Custom CSS | Extend existing FidelityBadge component | Consistent design language |
| Credit consumption | Manual SQL updates | Database function with transaction | Race condition prevention |

**Key insight:** The existing codebase has patterns for entitlements, purchases, and badges - extend these rather than building parallel systems.

## Common Pitfalls

### Pitfall 1: Non-Idempotent Webhook Handling
**What goes wrong:** Duplicate credits granted on webhook retries
**Why it happens:** Stripe/RevenueCat retry failed webhooks
**How to avoid:** Use existing pattern - check for existing purchase by session_id before inserting
**Warning signs:** Users report receiving multiple credits for single purchase
```typescript
// Existing pattern in stripe-webhook/index.ts - extend for scholar_review
const { data: existing } = await supabase
  .from("purchases")
  .select("id")
  .eq("stripe_session_id", session.id)
  .single();

if (existing) {
  return { received: true, already_processed: true };
}
```

### Pitfall 2: Race Condition on Credit Consumption
**What goes wrong:** Credit consumed but review not created, or vice versa
**Why it happens:** Non-atomic operations
**How to avoid:** Use database function with transaction
**Warning signs:** Credits disappear without review being queued
```sql
CREATE OR REPLACE FUNCTION consume_scholar_review_credit(
  p_user_auth_id UUID,
  p_dream_id UUID
) RETURNS BOOLEAN AS $$
DECLARE
  v_credit_id UUID;
BEGIN
  -- Lock and consume credit atomically
  SELECT id INTO v_credit_id
  FROM user_entitlements
  WHERE user_auth_id = p_user_auth_id
    AND entitlement_id = 'scholar_review_credit'
    AND is_active = TRUE
  LIMIT 1
  FOR UPDATE;

  IF v_credit_id IS NULL THEN
    RETURN FALSE;
  END IF;

  -- Deactivate credit
  UPDATE user_entitlements
  SET is_active = FALSE
  WHERE id = v_credit_id;

  -- Mark dream for review
  UPDATE dream_submissions
  SET review_requested = TRUE,
      review_status = 'pending'
  WHERE id = p_dream_id;

  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

### Pitfall 3: Missing Push Token Refresh
**What goes wrong:** Notifications fail silently after token rotation
**Why it happens:** Expo/FCM rotate tokens periodically
**How to avoid:** Listen for token changes and update stored token
**Warning signs:** Users stop receiving push notifications after a while
```typescript
// In mobile app initialization
Notifications.addPushTokenListener((token) => {
  // Update token in Supabase
  supabase
    .from('user_push_tokens')
    .upsert({
      user_auth_id: user.id,
      token: token.data,
      platform: Platform.OS,
      updated_at: new Date().toISOString()
    }, { onConflict: 'user_auth_id,platform' });
});
```

### Pitfall 4: Notification Permission Not Requested
**What goes wrong:** Push notifications silently fail
**Why it happens:** Android 13+ requires explicit permission, iOS always requires
**How to avoid:** Request permission on first relevant user action, not app start
**Warning signs:** Low notification delivery rates on Android 13+

## Code Examples

Verified patterns from official sources and existing codebase:

### Stripe Checkout for Scholar Review (Web)
```typescript
// apps/web/app/api/stripe/create-scholar-review-checkout/route.ts
// Based on existing create-checkout/route.ts pattern

export async function POST(request: Request) {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { dreamId } = await request.json();

  const stripe = getStripeClient();

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: [
      {
        price: process.env.STRIPE_SCHOLAR_REVIEW_PRICE_ID,
        quantity: 1,
      },
    ],
    success_url: `${process.env.NEXT_PUBLIC_APP_URL}/dreams/${dreamId}?review_requested=true`,
    cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/dreams/${dreamId}`,
    metadata: {
      user_id: user.id,
      product_type: "scholar_review",
      dream_id: dreamId,
      price_id: process.env.STRIPE_SCHOLAR_REVIEW_PRICE_ID,
    },
    client_reference_id: user.id,
  });

  return NextResponse.json({ url: session.url });
}
```

### Webhook Extension for Scholar Review
```typescript
// Extend existing stripe-webhook/index.ts
if (event.type === "checkout.session.completed") {
  const session = event.data.object;
  const productType = session.metadata?.product_type;

  // ... existing idempotency check ...

  if (productType === "scholar_review") {
    // Grant scholar review credit
    await supabase.from("user_entitlements").insert({
      user_auth_id: userId,
      entitlement_id: "scholar_review_credit",
      product_id: session.metadata?.price_id,
      is_active: true,
      store: "STRIPE",
      last_event_type: "CHECKOUT_COMPLETED",
    });

    // If dream_id provided, auto-consume credit and request review
    const dreamId = session.metadata?.dream_id;
    if (dreamId) {
      await supabase.rpc('consume_scholar_review_credit', {
        p_user_auth_id: userId,
        p_dream_id: dreamId
      });
    }
  }
  // ... existing interpretation_credit handling ...
}
```

### Supabase Realtime Subscription for Notifications
```typescript
// packages/api-client/src/hooks/useNotifications.ts
export function useNotifications() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!user || !supabase) return;

    const channel = supabase
      .channel('notifications')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          // Invalidate notifications query to trigger refetch
          queryClient.invalidateQueries({ queryKey: ['notifications'] });

          // Show in-app toast/alert
          showToast({
            title: payload.new.title,
            message: payload.new.message,
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, queryClient]);

  return useQuery({
    queryKey: ['notifications', user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .eq('read', false)
        .order('created_at', { ascending: false });
      return data;
    },
    enabled: !!user,
  });
}
```

### Mobile Push Notification Setup
```typescript
// apps/mobile/lib/push-notifications.ts
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { supabase } from './supabase';

export async function registerForPushNotifications(userId: string) {
  if (!Device.isDevice) {
    console.warn('Push notifications require a physical device');
    return null;
  }

  // Request permission
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== 'granted') {
    return null;
  }

  // Get token
  const token = await Notifications.getExpoPushTokenAsync({
    projectId: Constants.expoConfig?.extra?.eas?.projectId,
  });

  // Store in Supabase
  await supabase.from('user_push_tokens').upsert({
    user_auth_id: userId,
    expo_token: token.data,
    platform: Platform.OS,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'user_auth_id' });

  return token.data;
}
```

### Scholar Verified Badge Component
```typescript
// packages/ui/src/composed/ScholarVerifiedBadge/index.tsx
import { Badge, type BadgeProps } from '../../primitives/Badge';

interface ScholarVerifiedBadgeProps {
  status: 'approved' | 'revised' | 'rejected';
  scholarName?: string;
  showLabel?: boolean;
}

export function ScholarVerifiedBadge({
  status,
  scholarName,
  showLabel = true
}: ScholarVerifiedBadgeProps) {
  const config = {
    approved: {
      variant: 'success' as const,
      icon: '✓',
      label: 'Scholar Verified',
    },
    revised: {
      variant: 'success' as const,
      icon: '✓',
      label: 'Scholar Revised',
    },
    rejected: {
      variant: 'warning' as const,
      icon: '⚠',
      label: 'Needs Revision',
    },
  };

  const { variant, icon, label } = config[status];

  return (
    <Badge variant={variant} className="inline-flex items-center gap-1">
      <span>{icon}</span>
      {showLabel && <span>{label}</span>}
      {scholarName && <span className="text-xs opacity-75">by {scholarName}</span>}
    </Badge>
  );
}
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Polling for notifications | Supabase Realtime subscriptions | 2024 | Lower latency, reduced server load |
| Manual FCM/APNs handling | expo-notifications with Expo Push Service | Expo SDK 50+ | Simplified cross-platform push |
| POST to webhook URL | Database Webhooks (pg_net) | Supabase 2024 | Non-blocking, built-in retry |
| Custom payment forms | Stripe Checkout hosted page | Stripe 2024 | Better conversion, PCI compliance |

**Deprecated/outdated:**
- Expo SDK 52 deprecated getExpoPushTokenAsync without projectId - must provide projectId explicitly
- Android 12 and below auto-granted notification permission - Android 13+ requires explicit permission request

## Open Questions

Things that couldn't be fully resolved:

1. **RevenueCat Scholar Review Product**
   - What we know: RevenueCat is configured for interpretation credits
   - What's unclear: Need to create scholar_review product in RevenueCat dashboard
   - Recommendation: Mirror Stripe product config, use same entitlement_id pattern

2. **Push Token Storage Table**
   - What we know: Need to store Expo push tokens
   - What's unclear: Whether to add to existing app_users or create user_push_tokens table
   - Recommendation: Create separate table for cleaner separation and multi-device support

3. **Scholar Review Pricing**
   - What we know: Needs Stripe Price ID and RevenueCat product
   - What's unclear: Actual price point
   - Recommendation: Defer to product decision, placeholder in code

## Sources

### Primary (HIGH confidence)
- Existing codebase: supabase/migrations/006_reviews.sql, 007_rls_policies.sql, 008_entitlements.sql
- Existing codebase: apps/web/app/(scholar)/*, packages/api-client/src/hooks/useAdmin.ts
- Existing codebase: supabase/functions/stripe-webhook/index.ts

### Secondary (MEDIUM confidence)
- [Supabase Realtime Documentation](https://supabase.com/docs/guides/realtime)
- [Supabase Database Webhooks](https://supabase.com/docs/guides/database/webhooks)
- [Expo Notifications Documentation](https://docs.expo.dev/versions/latest/sdk/notifications/)
- [Expo Push Setup Guide](https://docs.expo.dev/push-notifications/push-notifications-setup/)
- [Stripe Checkout Cross-sells](https://docs.stripe.com/payments/checkout/cross-sells)
- [TanStack Query Invalidation](https://tanstack.com/query/latest/docs/framework/react/guides/query-invalidation)

### Tertiary (LOW confidence - verify before implementing)
- [Medium: Push Notifications with Supabase Edge Functions](https://medium.com/@vignarajj/real-time-push-notifications-with-supabase-edge-functions-and-firebase-581c691c610e) - pattern for Edge Function to send FCM notifications

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - existing codebase patterns well established
- Architecture: HIGH - extends existing patterns, no new paradigms
- Pitfalls: HIGH - based on existing webhook/entitlement patterns
- Notification delivery: MEDIUM - Expo/Supabase realtime are standard, but push token handling needs validation

**Research date:** 2026-01-23
**Valid until:** 2026-02-23 (30 days - stable domain)
