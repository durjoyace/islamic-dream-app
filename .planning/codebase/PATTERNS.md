# Codebase Patterns

**Analysis Date:** 2026-01-22

This document describes the coding patterns and conventions used throughout the Islamic Dream Interpretation App. Follow these patterns when adding new features.

---

## Component Patterns

### Primitive Components

**Location:** `packages/ui/src/primitives/`

Primitive components are low-level, reusable building blocks. They follow these patterns:

**Pattern:**
```typescript
import React from "react";
import { cn } from "../utils";

// 1. Define props interface extending native HTML attributes
export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  isLoading?: boolean;
}

// 2. Use forwardRef for DOM element access
export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      isLoading,
      disabled,
      children,
      ...props
    },
    ref
  ) => {
    // 3. Define variant styles as objects
    const variants = {
      primary: "bg-primary-600 text-white hover:bg-primary-700",
      secondary: "bg-gold-500 text-white hover:bg-gold-600",
      // ...
    };

    // 4. Use cn() to merge classes
    return (
      <button
        ref={ref}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        disabled={disabled || isLoading}
        {...props}
      >
        {children}
      </button>
    );
  }
);

// 5. Set displayName for DevTools
Button.displayName = "Button";
```

**Examples:**
- `packages/ui/src/primitives/Button.tsx`
- `packages/ui/src/primitives/Input.tsx`
- `packages/ui/src/primitives/Card.tsx`
- `packages/ui/src/primitives/Badge.tsx`

**Key Characteristics:**
- Use `React.forwardRef` for all form elements
- Extend native HTML attributes for prop types
- Accept `className` prop for style overrides
- Use `cn()` utility for class merging (clsx + tailwind-merge)
- Define variants as objects, not conditionals
- Set default values in destructuring

---

### Composed Components

**Location:** `packages/ui/src/composed/`

Composed components combine primitives and business logic. Each lives in its own directory with an `index.tsx`.

**Pattern:**
```typescript
import React from "react";
import { cn } from "../../utils";
import { Card } from "../../primitives/Card";
import { Badge } from "../../primitives/Badge";
import type { SomeType } from "@islamic-dream/types";

// 1. Define explicit props interface
interface InterpretationCardProps {
  interpretation: Interpretation & { source?: Source };
  schoolName?: string;
  language?: "en" | "ar" | "ur";
  expanded?: boolean;
  onToggle?: () => void;
  className?: string;
}

// 2. Use function declaration (not arrow) for named exports
export function InterpretationCard({
  interpretation,
  schoolName,
  language = "en",
  expanded = false,
  onToggle,
  className,
}: InterpretationCardProps) {
  // 3. Define helper functions for language-aware text
  const getText = () => {
    if (language === "ar" && interpretation.interpretation_ar) {
      return interpretation.interpretation_ar;
    }
    return interpretation.interpretation_en;
  };

  // 4. Handle RTL support
  const isRTL = language === "ar" || language === "ur";

  return (
    <Card
      variant="outlined"
      padding="md"
      className={cn(
        "transition-all",
        isRTL && "text-right",
        className
      )}
    >
      {/* Component JSX */}
    </Card>
  );
}
```

**Examples:**
- `packages/ui/src/composed/InterpretationCard/index.tsx`
- `packages/ui/src/composed/DreamForm/index.tsx`
- `packages/ui/src/composed/FidelityBadge/index.tsx`
- `packages/ui/src/composed/EmptyState/index.tsx`

**Key Characteristics:**
- Each component in its own directory
- Export via `index.tsx`
- Import types from `@islamic-dream/types`
- Support multi-language (en/ar/ur) with helper functions
- Support RTL layout via `isRTL` check
- Compose primitives rather than duplicating styles

---

### Page Components

**Location:** `apps/web/app/`

Next.js App Router pages follow server/client component separation.

**Pattern:**
```typescript
"use client";  // Only if needed for hooks/interactivity

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSomeHook } from "@islamic-dream/api-client";
import { Card, Spinner, Button } from "@islamic-dream/ui";
import { useLanguage } from "@islamic-dream/i18n";
import type { SomeType } from "@islamic-dream/types";

export default function SomePage() {
  const router = useRouter();
  const { language } = useLanguage();
  const { data, isLoading, error } = useSomeHook();

  // 1. Handle loading state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Spinner size="lg" />
      </div>
    );
  }

  // 2. Handle empty/error states
  if (!data) {
    return (
      <Card padding="lg" className="text-center">
        <p className="text-gray-600">No data found</p>
      </Card>
    );
  }

  // 3. Main content
  return (
    <div>
      {/* Header section */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Page Title</h1>
        <p className="text-gray-600 mt-2">Description</p>
      </div>

      {/* Main content */}
      <Card padding="lg">
        {/* ... */}
      </Card>
    </div>
  );
}
```

**Examples:**
- `apps/web/app/(dashboard)/dreams/submit/page.tsx`
- `apps/web/app/(dashboard)/dreams/history/page.tsx`
- `apps/web/app/(scholar)/scholar/review/[id]/page.tsx`

---

## Data Fetching Patterns

### React Query Hooks

**Location:** `packages/api-client/src/hooks/`

All data fetching uses TanStack Query (React Query) with custom hooks.

**Query Pattern:**
```typescript
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase, isDemoMode } from "../supabase";
import { useAuth } from "./useAuth";

// Demo data for development
const DEMO_DATA = [/* ... */];

export function useSomeData() {
  const { user } = useAuth();

  return useQuery({
    // 1. Hierarchical query key with user context
    queryKey: ["resource", "subtype", user?.id],

    queryFn: async () => {
      // 2. Handle demo mode
      if (isDemoMode || !supabase) {
        return DEMO_DATA;
      }

      // 3. Supabase query with error handling
      const { data, error } = await supabase
        .from("table_name")
        .select("*, relation:related_table(*)")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false });

      if (error) throw error;
      return data;
    },

    // 4. Only enable when auth is available
    enabled: !!user,
  });
}
```

**Mutation Pattern:**
```typescript
export function useSubmitSomething() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (input: InputType) => {
      if (!user) throw new Error("Not authenticated");

      if (isDemoMode || !supabase) {
        // Return mock response
        return { id: "demo-id", ...input };
      }

      const { data, error } = await supabase
        .from("table_name")
        .insert({ ...input, user_id: user.id })
        .select()
        .single();

      if (error) throw error;
      return data;
    },

    // Invalidate related queries on success
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["resource", "history"] });
      queryClient.invalidateQueries({ queryKey: ["resource", "stats"] });
    },
  });
}
```

**Infinite Query Pattern:**
```typescript
export function usePaginatedData() {
  const { user } = useAuth();

  return useInfiniteQuery({
    queryKey: ["resource", "paginated", user?.id],
    queryFn: async ({ pageParam = 0 }) => {
      const limit = 10;

      if (isDemoMode || !supabase) {
        return {
          items: DEMO_DATA.slice(pageParam, pageParam + limit),
          nextPage: DEMO_DATA.length > pageParam + limit ? pageParam + limit : undefined,
        };
      }

      const { data, error } = await supabase
        .from("table_name")
        .select("*")
        .eq("user_id", user!.id)
        .range(pageParam, pageParam + limit - 1);

      if (error) throw error;

      return {
        items: data,
        nextPage: data.length === limit ? pageParam + limit : undefined,
      };
    },
    getNextPageParam: (lastPage) => lastPage.nextPage,
    initialPageParam: 0,
    enabled: !!user,
  });
}
```

**Query Key Convention:**
- `["resource"]` - All of resource
- `["resource", id]` - Single item
- `["resource", "history", userId]` - User-specific list
- `["resource", "search", params]` - Search with params

**Examples:**
- `packages/api-client/src/hooks/useDreams.ts`
- `packages/api-client/src/hooks/useAuth.ts`
- `packages/api-client/src/hooks/useDictionary.ts`

---

## Form Handling Patterns

### Controlled Forms with Local State

For simpler forms, use controlled components with `useState`.

**Pattern:**
```typescript
export function SomeForm({ onSubmit, isSubmitting }: FormProps) {
  const [fieldValue, setFieldValue] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Validation function
  const validate = () => {
    const newErrors: Record<string, string> = {};

    if (fieldValue.length < 10) {
      newErrors.fieldValue = "Field must be at least 10 characters";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    onSubmit({ fieldValue });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <TextArea
        label="Field Label"
        value={fieldValue}
        onChange={(e) => setFieldValue(e.target.value)}
        error={errors.fieldValue}
      />
      <Button type="submit" isLoading={isSubmitting}>
        Submit
      </Button>
    </form>
  );
}
```

**Example:** `packages/ui/src/composed/DreamForm/index.tsx`

### Form with React Hook Form

For complex forms, react-hook-form is available (installed but not heavily used yet).

**Available but not yet in use:**
```typescript
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { someSchema } from "@islamic-dream/types";
```

### Input Components with Error States

All input primitives support error display.

**Pattern:**
```typescript
<Input
  label="Email"
  value={email}
  onChange={(e) => setEmail(e.target.value)}
  error={errors.email}  // Shows red border + error message
  helperText="We'll never share your email"  // Only shows if no error
/>
```

---

## Error Handling Patterns

### API Error Handling

**Location:** `packages/api-client/src/error-handler.ts`

Standardized error parsing for consistent user messages.

**Pattern:**
```typescript
import { parseError, getErrorMessage, isRetryableError } from "@islamic-dream/api-client";

// In a mutation onError handler:
onError: (error) => {
  const message = getErrorMessage(error);
  toast.error(message);

  if (isRetryableError(error)) {
    // Show retry option
  }
}

// Or use the detailed handler:
const message = handleMutationError(error, {
  onAuthError: () => router.push("/login"),
  onValidationError: (details) => setFormErrors(details),
  onNetworkError: () => setIsOffline(true),
});
```

**Error Codes:**
- `NETWORK_ERROR` - Connection issues
- `UNAUTHORIZED` - Not logged in
- `FORBIDDEN` - No permission
- `NOT_FOUND` - Resource missing
- `VALIDATION_ERROR` - Bad input
- `RATE_LIMITED` - Too many requests
- `SERVER_ERROR` - Backend error
- `UNKNOWN_ERROR` - Catch-all

### Component Error Boundary

**Location:** `packages/ui/src/composed/ErrorBoundary/index.tsx`

**Pattern:**
```typescript
import { ErrorBoundary, withErrorBoundary } from "@islamic-dream/ui";

// Wrap components
<ErrorBoundary
  fallback={<CustomErrorUI />}
  onError={(error, errorInfo) => logToService(error)}
>
  <SomeComponent />
</ErrorBoundary>

// Or use HOC
const SafeComponent = withErrorBoundary(SomeComponent);
```

### Loading States

**Pattern:**
```typescript
// Spinner for loading
if (isLoading) {
  return (
    <div className="flex items-center justify-center py-12">
      <Spinner size="lg" />
    </div>
  );
}

// Skeleton for content placeholder
{isLoading ? (
  <DreamCardSkeleton />
) : (
  <DreamCard dream={dream} />
)}
```

**Pre-built Skeletons:**
- `SymbolCardSkeleton`
- `DreamCardSkeleton`
- `InterpretationSkeleton`
- `ProfileSkeleton`
- `TableRowSkeleton`

### Empty States

**Location:** `packages/ui/src/composed/EmptyState/index.tsx`

**Pattern:**
```typescript
import {
  EmptyState,
  NoDreamsEmptyState,
  NoResultsEmptyState,
  ErrorEmptyState,
} from "@islamic-dream/ui";

// Pre-built empty states
<NoDreamsEmptyState onSubmit={() => router.push("/dreams/submit")} />

// Custom empty state
<EmptyState
  icon="📭"
  title="No data"
  description="Nothing to show here"
  action={{ label: "Add Something", onClick: handleAdd }}
/>
```

---

## Styling Conventions

### Tailwind CSS

**Configuration:** `packages/config/tailwind.config.js`

**Custom Colors:**
```css
/* Primary (green) */
primary-50 through primary-900

/* Gold accent */
gold-50 through gold-900

/* Islamic themed */
islamic-green: #006400
islamic-gold: #d4af37
islamic-cream: #f5f5dc
```

**Custom Fonts:**
```css
font-arabic  /* Amiri - for Arabic text */
font-urdu    /* Noto Nastaliq Urdu - for Urdu text */
font-sans    /* Inter - default */
```

### Class Merging

**Always use `cn()` for conditional classes:**

```typescript
import { cn } from "@islamic-dream/ui";

<div
  className={cn(
    "base-classes",
    condition && "conditional-classes",
    isRTL && "text-right",
    className  // Allow overrides
  )}
/>
```

### Common Class Patterns

**Cards:**
```css
rounded-xl shadow-sm bg-white
hover:shadow-md transition-shadow
```

**Text:**
```css
text-gray-900  /* Primary text */
text-gray-600  /* Secondary text */
text-gray-500  /* Tertiary/helper text */
text-sm        /* Small text */
```

**Spacing:**
```css
space-y-4      /* Vertical gap in lists */
gap-3          /* Flex gap */
mb-8           /* Section margin */
p-4, p-6, px-4 py-2  /* Padding */
```

**Focus States:**
```css
focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2
```

**RTL Support:**
```typescript
const isRTL = language === "ar" || language === "ur";

<div
  className={cn(isRTL && "text-right font-arabic")}
  dir={isRTL ? "rtl" : "ltr"}
>
```

---

## TypeScript Patterns

### Type Definitions

**Location:** `packages/types/src/index.ts`

**Enum-like Constants:**
```typescript
export const SchoolOfThought = {
  SUNNI_HANAFI: "sunni_hanafi",
  SUNNI_MALIKI: "sunni_maliki",
  // ...
} as const;

export type SchoolOfThought =
  (typeof SchoolOfThought)[keyof typeof SchoolOfThought];
```

**Zod Schemas with Inferred Types:**
```typescript
import { z } from "zod";

export const dreamSubmissionSchema = z.object({
  dream_text: z.string().min(10).max(5000),
  context: z.string().max(1000).optional(),
  preferred_school: schoolOfThoughtSchema,
  review_requested: z.boolean().default(false),
});

export type DreamSubmissionInput = z.infer<typeof dreamSubmissionSchema>;
```

### Import Patterns

**From Workspace Packages:**
```typescript
import { Button, Card, Spinner } from "@islamic-dream/ui";
import { useAuth, useDreamHistory } from "@islamic-dream/api-client";
import { useLanguage } from "@islamic-dream/i18n";
import type { SchoolOfThought, FidelityLevel } from "@islamic-dream/types";
```

**Type-Only Imports:**
```typescript
import type { Interpretation, Source } from "@islamic-dream/types";
```

---

## Internationalization Patterns

**Location:** `packages/i18n/`

### Using i18n in Components

```typescript
import { useLanguage, useTranslation } from "@islamic-dream/i18n";

function SomeComponent() {
  const { language, isRTL, setLanguage } = useLanguage();
  const { t } = useTranslation();

  return (
    <div dir={isRTL ? "rtl" : "ltr"}>
      <p className={cn(isRTL && "font-arabic")}>
        {t("some.translation.key")}
      </p>
    </div>
  );
}
```

### Multi-Language Text Fields

Components that display text in multiple languages follow this pattern:

```typescript
interface Props {
  language?: "en" | "ar" | "ur";
}

function Component({ language = "en" }: Props) {
  const getText = () => {
    if (language === "ar" && data.text_ar) return data.text_ar;
    if (language === "ur" && data.text_ur) return data.text_ur;
    return data.text_en;
  };

  return <p>{getText()}</p>;
}
```

---

## File Organization

### UI Package Structure
```
packages/ui/src/
├── primitives/        # Low-level components (Button, Input, Card)
│   └── ComponentName.tsx
├── composed/          # Business-logic components
│   └── ComponentName/
│       └── index.tsx
├── utils.ts           # cn() helper
└── index.tsx          # Barrel exports
```

### API Client Structure
```
packages/api-client/src/
├── hooks/
│   ├── useAuth.ts
│   ├── useDreams.ts
│   └── useDictionary.ts
├── supabase.ts        # Client setup
├── error-handler.ts   # Error parsing
└── index.ts           # Barrel exports
```

### Web App Structure
```
apps/web/
├── app/
│   ├── (auth)/        # Auth route group
│   ├── (dashboard)/   # User dashboard routes
│   ├── (scholar)/     # Scholar portal routes
│   ├── (admin)/       # Admin routes
│   ├── layout.tsx     # Root layout
│   └── providers.tsx  # Client providers
└── src/
    ├── components/    # App-specific components
    ├── hooks/         # App-specific hooks
    └── lib/           # Utilities
```

---

## Provider Setup

**Location:** `apps/web/src/components/Providers.tsx`

```typescript
"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { I18nProvider } from "@islamic-dream/i18n";

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,  // 1 minute
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <I18nProvider defaultLanguage="en">
        {children}
      </I18nProvider>
    </QueryClientProvider>
  );
}
```

---

## Summary Checklist for New Features

When adding new features, ensure:

- [ ] UI components use `cn()` for class merging
- [ ] Primitives use `forwardRef` and extend native HTML props
- [ ] Composed components support `language` and `className` props
- [ ] Data fetching uses React Query hooks with proper query keys
- [ ] Demo mode is supported (`isDemoMode` check)
- [ ] Errors are handled with `parseError()` or shown via Toast
- [ ] Loading states use `Spinner` or pre-built Skeletons
- [ ] Empty states use `EmptyState` component
- [ ] Types are defined in `@islamic-dream/types`
- [ ] RTL support is included for Arabic/Urdu (`isRTL`, `dir`)
- [ ] Colors use custom palette (primary-*, gold-*, gray-*)
