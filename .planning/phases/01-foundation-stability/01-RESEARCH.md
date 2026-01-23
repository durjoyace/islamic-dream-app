# Phase 1: Foundation & Stability - Research

**Researched:** 2026-01-23
**Domain:** Authentication, Legal Pages, Error Monitoring, TypeScript Configuration
**Confidence:** HIGH

## Summary

This phase addresses critical infrastructure gaps: broken Google OAuth, missing password reset flow, absent legal pages, console-only error handling, and loose TypeScript configuration. The existing codebase uses Supabase Auth with `@supabase/ssr` for Next.js 14 App Router, which is the correct modern approach.

The authentication callback handler at `/auth/callback` already exists and uses `exchangeCodeForSession`, which is correct for PKCE flow. The main work involves: (1) implementing `signInWithOAuth` for Google, (2) adding password reset pages with `resetPasswordForEmail` and `updateUser`, (3) ensuring email verification is enabled, (4) creating legal pages, and (5) integrating Sentry for error monitoring.

**Primary recommendation:** Use Supabase's built-in OAuth and password reset methods (not custom implementations), add Sentry for error monitoring, and enable TypeScript strict mode at the base config level.

## Standard Stack

The established libraries/tools for this domain:

### Core (Already in Project)
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| @supabase/ssr | Latest | Server-side Supabase client for Next.js | Official Supabase package for App Router |
| @supabase/supabase-js | Latest | Supabase JavaScript client | Official client library |
| Next.js 14 | 14.x | React framework with App Router | Already in use |
| Tailwind CSS | 3.x | Styling | Already in use |

### To Add
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| @sentry/nextjs | 8.x | Error monitoring & tracking | Production error visibility |
| @termly/embed | Latest | Terms/Privacy policy management | Optional: managed legal content |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Sentry | LogRocket | LogRocket better for session replay, Sentry better for error tracking - Sentry recommended for primary error monitoring |
| Sentry | Datadog | Datadog more expensive, better for large teams with full observability needs |
| Custom legal pages | Termly/Iubenda | Managed services auto-update for compliance but add cost and dependency |

**Installation:**
```bash
# From apps/web directory
pnpm add @sentry/nextjs
npx @sentry/wizard@latest -i nextjs
```

## Architecture Patterns

### Recommended Project Structure
```
apps/web/app/
├── (auth)/
│   ├── login/page.tsx           # Existing - add Google OAuth
│   ├── register/page.tsx        # Existing - verify email flow works
│   ├── forgot-password/page.tsx # NEW - request reset email
│   ├── reset-password/page.tsx  # NEW - set new password
│   └── callback/route.ts        # Existing - handles OAuth + email verification
├── (legal)/
│   ├── privacy/page.tsx         # NEW
│   ├── terms/page.tsx           # NEW
│   ├── about/page.tsx           # NEW
│   └── contact/page.tsx         # NEW
├── global-error.tsx             # NEW - Sentry error boundary
└── layout.tsx                   # Existing
```

### Pattern 1: Supabase OAuth with PKCE Flow
**What:** OAuth authentication using authorization code exchange
**When to use:** All social login providers (Google, Apple, etc.)
**Example:**
```typescript
// Source: https://supabase.com/docs/guides/auth/social-login/auth-google
// In login page - trigger OAuth
const handleGoogleSignIn = async () => {
  const supabase = createClient();
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${window.location.origin}/callback`,
    },
  });
  if (error) {
    setError(error.message);
  }
};

// In callback route (already exists at apps/web/app/(auth)/callback/route.ts)
// The existing implementation correctly uses exchangeCodeForSession
```

### Pattern 2: Password Reset Flow with PKCE
**What:** Server-side token verification for password reset
**When to use:** Password reset initiated via email link
**Example:**
```typescript
// Source: https://supabase.com/docs/guides/auth/passwords

// Step 1: Request password reset (forgot-password page)
const handleResetRequest = async (email: string) => {
  const supabase = createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/reset-password`,
  });
  if (error) throw error;
};

// Step 2: Update password (reset-password page, user is authenticated via email link)
const handlePasswordUpdate = async (newPassword: string) => {
  const supabase = createClient();
  const { error } = await supabase.auth.updateUser({
    password: newPassword,
  });
  if (error) throw error;
};
```

### Pattern 3: Email Verification Callback
**What:** Handle email verification tokens from signup confirmation emails
**When to use:** New user signup with email confirmation enabled
**Example:**
```typescript
// Source: https://supabase.com/docs/guides/auth/auth-email

// The existing callback route handles this via exchangeCodeForSession
// Supabase email templates need to use token_hash format:
// {{ .SiteURL }}/callback?token_hash={{ .TokenHash }}&type=email

// For explicit OTP verification (alternative approach):
const { error } = await supabase.auth.verifyOtp({
  token_hash: tokenHash,
  type: 'email', // or 'recovery' for password reset
});
```

### Pattern 4: Static Legal Pages
**What:** Server-rendered static pages for Terms/Privacy
**When to use:** Legal content that rarely changes
**Example:**
```typescript
// Source: Next.js App Router documentation

// apps/web/app/(legal)/privacy/page.tsx
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy Policy | Islamic Dream Interpretation',
  description: 'How we collect, use, and protect your data',
};

export default function PrivacyPage() {
  return (
    <div className="container-app py-12 prose prose-lg max-w-3xl mx-auto">
      <h1>Privacy Policy</h1>
      <p className="text-gray-500">Last updated: January 2026</p>
      {/* Content sections */}
    </div>
  );
}
```

### Anti-Patterns to Avoid
- **Storing OAuth tokens client-side:** Use server-side session management via Supabase SSR
- **Custom password reset tokens:** Use Supabase's built-in `resetPasswordForEmail`
- **Catching errors as `any`:** Define proper error types using existing `ApiError` interface
- **Console.log for errors:** Use the existing `error-handler.ts` + Toast component for user feedback

## Don't Hand-Roll

Problems that look simple but have existing solutions:

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| OAuth flow | Custom OAuth state management | `supabase.auth.signInWithOAuth()` | Handles PKCE, state, redirects automatically |
| Password reset | Custom token generation | `supabase.auth.resetPasswordForEmail()` | Secure token generation, email sending, expiry |
| Email verification | Custom verification emails | Supabase email templates | Built-in rate limiting, tracking, retry |
| Error tracking | Custom error logging | Sentry | Source maps, breadcrumbs, alerting, grouping |
| Legal page generators | Writing from scratch | Termly/TermsFeed templates | Legally reviewed, compliance-aware |
| Type generation | Manual interface writing | `supabase gen types` | Sync with actual database schema |

**Key insight:** Supabase Auth handles the complex security details (PKCE flow, token rotation, session management). The existing callback route is correct - just need to trigger the flows.

## Common Pitfalls

### Pitfall 1: Missing Redirect URL Configuration
**What goes wrong:** OAuth or email links redirect to wrong URL or fail
**Why it happens:** Redirect URLs not added to Supabase dashboard
**How to avoid:** Configure all redirect URLs in Supabase Dashboard > Authentication > URL Configuration:
- `http://localhost:3000/callback` (development)
- `https://yourdomain.com/callback` (production)
- `https://yourdomain.com/reset-password` (for password reset)
**Warning signs:** "Invalid redirect URL" errors, users stuck on Supabase error page

### Pitfall 2: Google OAuth Callback URL Mismatch
**What goes wrong:** Google OAuth fails with redirect_uri_mismatch
**Why it happens:** Google Cloud Console and Supabase have different callback URLs configured
**How to avoid:**
1. In Google Cloud Console: Add `https://[project-ref].supabase.co/auth/v1/callback` as authorized redirect URI
2. In Supabase Dashboard: Add Google Client ID and Secret
3. In your app: Use `redirectTo` pointing to YOUR app's callback (e.g., `/callback`)
**Warning signs:** OAuth redirects to Google error page

### Pitfall 3: Password Reset Email Not Received
**What goes wrong:** Users click "forgot password" but never receive email
**Why it happens:** Using default Supabase SMTP (2 emails/hour limit) or email in spam
**How to avoid:** Configure custom SMTP in Supabase Dashboard > Settings > SMTP for production
**Warning signs:** Email works in development (Mailpit) but not production

### Pitfall 4: Session Lost After Email Verification
**What goes wrong:** User clicks email link but isn't logged in afterward
**Why it happens:** Cookie not set properly in callback route
**How to avoid:** Ensure server-side Supabase client properly sets cookies (existing implementation looks correct)
**Warning signs:** User has to log in again after verifying email

### Pitfall 5: Sentry Capturing Too Much or Too Little
**What goes wrong:** Either massive bills from event volume or missing critical errors
**Why it happens:** Default configuration captures everything or wrong sample rates
**How to avoid:**
- Set `tracesSampleRate: 0.1` for production (10% of transactions)
- Configure `beforeSend` to filter expected errors
- Use error boundaries for React errors
**Warning signs:** Sentry costs spike, or errors go unnoticed

### Pitfall 6: TypeScript Strict Mode Breaking Existing Code
**What goes wrong:** Enabling strict mode causes hundreds of type errors
**Why it happens:** Existing code has implicit any types
**How to avoid:**
1. Enable strict mode in base config (already enabled!)
2. Fix `any` types incrementally - start with new code
3. Use `// @ts-expect-error` with explanation for temporary exceptions
**Warning signs:** Build failures after config change

## Code Examples

Verified patterns from official sources:

### Google OAuth Sign-In
```typescript
// Source: https://supabase.com/docs/guides/auth/social-login/auth-google

// apps/web/app/(auth)/login/page.tsx - replace existing handleGoogleSignIn
import { createClient } from "@/lib/supabase/client";

const handleGoogleSignIn = async () => {
  setError(null);
  const supabase = createClient();

  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${window.location.origin}/callback`,
      queryParams: {
        access_type: 'offline',
        prompt: 'consent',
      },
    },
  });

  if (error) {
    setError(error.message);
  }
  // No need to handle success - browser redirects to Google
};
```

### Password Reset Request Page
```typescript
// Source: https://supabase.com/docs/guides/auth/passwords

// apps/web/app/(auth)/forgot-password/page.tsx
"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button, Input, Card } from "@islamic-dream/ui";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    const supabase = createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });

    setIsLoading(false);

    if (error) {
      setError(error.message);
    } else {
      setSubmitted(true);
    }
  };

  if (submitted) {
    return (
      <Card className="w-full max-w-md p-8 text-center">
        <h1 className="text-2xl font-bold mb-4">Check Your Email</h1>
        <p className="text-gray-600">
          If an account exists for {email}, you will receive a password reset link.
        </p>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md p-8">
      <h1 className="text-2xl font-bold mb-4">Reset Password</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
            {error}
          </div>
        )}
        <Input
          label="Email Address"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          required
        />
        <Button type="submit" variant="primary" className="w-full" isLoading={isLoading}>
          Send Reset Link
        </Button>
      </form>
    </Card>
  );
}
```

### Password Update Page
```typescript
// Source: https://supabase.com/docs/guides/auth/passwords

// apps/web/app/(auth)/reset-password/page.tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button, Input, Card } from "@islamic-dream/ui";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }

    setIsLoading(true);
    const supabase = createClient();

    const { error } = await supabase.auth.updateUser({
      password: password,
    });

    setIsLoading(false);

    if (error) {
      setError(error.message);
    } else {
      router.push("/login?message=Password updated successfully");
    }
  };

  return (
    <Card className="w-full max-w-md p-8">
      <h1 className="text-2xl font-bold mb-4">Set New Password</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">
            {error}
          </div>
        )}
        <Input
          label="New Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="At least 8 characters"
          required
        />
        <Input
          label="Confirm Password"
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="Confirm your password"
          required
        />
        <Button type="submit" variant="primary" className="w-full" isLoading={isLoading}>
          Update Password
        </Button>
      </form>
    </Card>
  );
}
```

### Sentry Configuration
```typescript
// Source: https://docs.sentry.io/platforms/javascript/guides/nextjs/

// sentry.client.config.ts (created by wizard)
import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,

  // Adjust this value in production
  tracesSampleRate: process.env.NODE_ENV === "production" ? 0.1 : 1.0,

  // Setting this option to true will print useful information to the console
  debug: false,

  replaysOnErrorSampleRate: 1.0,
  replaysSessionSampleRate: 0.1,

  integrations: [
    Sentry.replayIntegration({
      maskAllText: true,
      blockAllMedia: true,
    }),
  ],
});

// app/global-error.tsx
"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";
import { Button } from "@islamic-dream/ui";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html>
      <body>
        <div className="min-h-screen flex items-center justify-center p-4">
          <div className="text-center">
            <h1 className="text-2xl font-bold mb-4">Something went wrong</h1>
            <p className="text-gray-600 mb-6">
              We've been notified and are working on it.
            </p>
            <Button onClick={reset}>Try Again</Button>
          </div>
        </div>
      </body>
    </html>
  );
}
```

### Error Handler Integration with Toast
```typescript
// Source: Existing error-handler.ts in codebase

// Example usage in a component
import { parseError, isRetryableError } from "@islamic-dream/api-client";
import { useToast } from "@islamic-dream/ui"; // Assuming Toast hook exists

const handleSave = async () => {
  try {
    await updateProfile.mutateAsync(data);
    showToast({ type: "success", message: "Settings saved!" });
  } catch (error) {
    const apiError = parseError(error);
    showToast({
      type: "error",
      message: apiError.message,
      action: isRetryableError(error) ? { label: "Retry", onClick: handleSave } : undefined,
    });
  }
};
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| @supabase/auth-helpers-nextjs | @supabase/ssr | 2024 | New package for App Router support |
| Implicit OAuth flow | PKCE flow | Default since 2023 | Better security for SSR apps |
| Client-side only auth | Server components + cookies | Next.js 13+ | Session survives page refresh |
| Console.log errors | Sentry + structured error handling | Industry standard | Production visibility |

**Deprecated/outdated:**
- `@supabase/auth-helpers-nextjs`: Replaced by `@supabase/ssr` for App Router
- Implicit OAuth flow: PKCE is now default and recommended
- Storing tokens in localStorage: Use HTTP-only cookies via Supabase SSR

## Open Questions

Things that couldn't be fully resolved:

1. **Email template configuration in Supabase Dashboard**
   - What we know: Templates support variables like `{{ .TokenHash }}` and `{{ .SiteURL }}`
   - What's unclear: Current template configuration in the project's Supabase instance
   - Recommendation: Check Dashboard > Authentication > Email Templates during implementation

2. **Custom SMTP for production**
   - What we know: Default Supabase SMTP has 2 emails/hour limit
   - What's unclear: Whether project already has custom SMTP configured
   - Recommendation: Verify SMTP settings before testing password reset in production

3. **Legal page content specifics**
   - What we know: Apps with payments need data collection, third-party sharing, retention policies
   - What's unclear: Exact content requirements for Islamic faith-based app
   - Recommendation: Use Termly/TermsFeed templates as starting point, have legal review

4. **Settings page type mismatch severity**
   - What we know: `preferred_school` passes object but expects ID string
   - What's unclear: Whether this causes silent failures or actual data corruption
   - Recommendation: Test current behavior before fixing to understand impact

## Sources

### Primary (HIGH confidence)
- [Supabase Google OAuth](https://supabase.com/docs/guides/auth/social-login/auth-google) - Complete setup guide
- [Supabase Password-based Auth](https://supabase.com/docs/guides/auth/passwords) - Password reset flow
- [Supabase SSR for Next.js](https://supabase.com/docs/guides/auth/server-side/nextjs) - Server-side setup
- [Supabase Email Templates](https://supabase.com/docs/guides/auth/auth-email-templates) - Template variables
- [Sentry Next.js Integration](https://docs.sentry.io/platforms/javascript/guides/nextjs/) - Error monitoring setup
- [Turborepo TypeScript Guide](https://turborepo.dev/docs/guides/tools/typescript) - Monorepo TS config

### Secondary (MEDIUM confidence)
- [TermsFeed Mobile App Privacy Template](https://www.termsfeed.com/blog/sample-mobile-app-terms-conditions-template/) - Legal page structure
- [Termly App Terms Template](https://termly.io/resources/templates/app-terms-and-conditions/) - Terms of Service content
- [Complete Next.js Monitoring Guide](https://eastondev.com/blog/en/posts/dev/20251220-nextjs-production-monitoring/) - Sentry best practices

### Tertiary (LOW confidence - verify before using)
- WebSearch results on privacy policy requirements for 2025 - check current regulations
- Community discussions on PKCE flow edge cases

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - Using official Supabase packages already in project
- Architecture: HIGH - Following official Supabase + Next.js patterns
- Pitfalls: HIGH - Based on official docs and common issues
- Legal pages: MEDIUM - Templates exist but content needs legal review

**Research date:** 2026-01-23
**Valid until:** 2026-02-23 (30 days - Supabase Auth is stable)

---

## Implementation Notes for Planner

### Required Supabase Dashboard Configuration
1. **Authentication > Providers > Google**: Add Client ID and Secret from Google Cloud Console
2. **Authentication > URL Configuration**: Add redirect URLs for all environments
3. **Authentication > Email Templates**: Verify templates use `{{ .TokenHash }}` format for PKCE

### Required Google Cloud Console Configuration
1. Create OAuth 2.0 Client ID (Web application type)
2. Add authorized JavaScript origins: `http://localhost:3000`, production URL
3. Add authorized redirect URI: `https://[project-ref].supabase.co/auth/v1/callback`

### Existing Code to Modify
- `apps/web/app/(auth)/login/page.tsx`: Replace stub `handleGoogleSignIn`
- `packages/api-client/src/hooks/useAuth.ts`: Add Google OAuth support
- `apps/web/app/(dashboard)/settings/page.tsx`: Fix type mismatch on line 40-44

### New Files to Create
- `apps/web/app/(auth)/forgot-password/page.tsx`
- `apps/web/app/(auth)/reset-password/page.tsx`
- `apps/web/app/(legal)/privacy/page.tsx`
- `apps/web/app/(legal)/terms/page.tsx`
- `apps/web/app/(legal)/about/page.tsx`
- `apps/web/app/(legal)/contact/page.tsx`
- `apps/web/app/global-error.tsx`
- `apps/web/sentry.client.config.ts`
- `apps/web/sentry.server.config.ts`
- `apps/web/sentry.edge.config.ts`
- `apps/web/instrumentation.ts`

### TypeScript Strict Mode Status
The base config at `packages/config/tsconfig.base.json` already has `"strict": true`. The task is to:
1. Ensure all packages extend from this base config
2. Fix `any` types in new code (16 instances identified)
3. Gradually fix `any` types in existing code
