import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,

  // Adjust sampling rates for production
  tracesSampleRate: process.env.NODE_ENV === "production" ? 0.1 : 1.0,

  // Capture 100% of errors, but only 10% of transactions
  replaysOnErrorSampleRate: 1.0,
  replaysSessionSampleRate: process.env.NODE_ENV === "production" ? 0.1 : 0,

  // Debug mode for development
  debug: process.env.NODE_ENV === "development",

  integrations: [
    Sentry.replayIntegration({
      maskAllText: true,
      blockAllMedia: true,
    }),
  ],

  // Filter out expected errors
  beforeSend(event, hint) {
    const error = hint.originalException;

    // Don't send expected auth errors
    if (error instanceof Error) {
      if (error.message.includes("Invalid login credentials")) {
        return null;
      }
      if (error.message.includes("not available in demo mode")) {
        return null;
      }
    }

    return event;
  },
});
