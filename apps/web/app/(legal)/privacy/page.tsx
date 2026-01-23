import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | Islamic Dream Interpretation",
  description: "How we collect, use, and protect your personal information",
};

export default function PrivacyPage() {
  return (
    <article className="prose prose-lg max-w-none">
      <h1>Privacy Policy</h1>
      <p className="text-gray-500 text-sm">Last updated: January 2026</p>

      <p className="lead">
        Islamic Dream Interpretation (&quot;we&quot;, &quot;our&quot;, or
        &quot;us&quot;) is committed to protecting your privacy. This Privacy
        Policy explains how we collect, use, and safeguard your information when
        you use our mobile application and website.
      </p>

      <h2>Information We Collect</h2>

      <h3>Information You Provide</h3>
      <ul>
        <li>
          <strong>Account Information:</strong> When you create an account, we
          collect your email address and display name. If you sign in with
          Google, we receive your name and email from Google.
        </li>
        <li>
          <strong>Dream Content:</strong> The dreams you submit for
          interpretation, including any context you provide. This content is
          private to your account.
        </li>
        <li>
          <strong>Preferences:</strong> Your chosen school of Islamic thought
          and language preferences.
        </li>
        <li>
          <strong>Payment Information:</strong> When you make purchases, payment
          processing is handled by Apple (App Store), Google (Play Store), or
          Stripe. We do not store your credit card details.
        </li>
      </ul>

      <h3>Information Collected Automatically</h3>
      <ul>
        <li>
          <strong>Usage Data:</strong> How you interact with the app, including
          features used and time spent.
        </li>
        <li>
          <strong>Device Information:</strong> Device type, operating system,
          and unique device identifiers for app functionality.
        </li>
        <li>
          <strong>Error Logs:</strong> Technical information when errors occur
          to help us improve the app.
        </li>
      </ul>

      <h2>How We Use Your Information</h2>
      <ul>
        <li>
          <strong>Provide Services:</strong> Generate dream interpretations
          based on Islamic scholarly sources, tailored to your preferred school
          of thought.
        </li>
        <li>
          <strong>Improve the App:</strong> Analyze usage patterns to enhance
          features and fix issues.
        </li>
        <li>
          <strong>Communicate:</strong> Send important updates about your
          account or the service.
        </li>
        <li>
          <strong>Scholar Review:</strong> If you request a scholar review, your
          dream and interpretation may be shared with verified Islamic scholars
          for additional insight.
        </li>
      </ul>

      <h2>Data Storage and Security</h2>
      <p>
        Your data is stored securely using Supabase (PostgreSQL database with
        row-level security). We implement industry-standard security measures
        including encryption in transit (TLS) and at rest. Dream content is
        private and only accessible to you and, if requested, to verified
        scholars for review.
      </p>

      <h2>Third-Party Services</h2>
      <p>We use the following third-party services:</p>
      <ul>
        <li>
          <strong>Supabase:</strong> Database and authentication (
          <a
            href="https://supabase.com/privacy"
            target="_blank"
            rel="noopener noreferrer"
          >
            Privacy Policy
          </a>
          )
        </li>
        <li>
          <strong>OpenAI:</strong> AI-powered interpretation generation (
          <a
            href="https://openai.com/privacy"
            target="_blank"
            rel="noopener noreferrer"
          >
            Privacy Policy
          </a>
          )
        </li>
        <li>
          <strong>Sentry:</strong> Error monitoring and crash reporting (
          <a
            href="https://sentry.io/privacy/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Privacy Policy
          </a>
          )
        </li>
        <li>
          <strong>RevenueCat:</strong> Subscription and purchase management (
          <a
            href="https://www.revenuecat.com/privacy"
            target="_blank"
            rel="noopener noreferrer"
          >
            Privacy Policy
          </a>
          )
        </li>
      </ul>

      <h2>Your Rights</h2>
      <p>You have the right to:</p>
      <ul>
        <li>Access the personal data we hold about you</li>
        <li>Request correction of inaccurate data</li>
        <li>Request deletion of your account and associated data</li>
        <li>Export your dream history</li>
        <li>Opt out of non-essential communications</li>
      </ul>

      <h2>Data Retention</h2>
      <p>
        We retain your account data and dream history as long as your account is
        active. If you delete your account, we will delete your personal data
        within 30 days, except where we are required to retain it for legal
        purposes.
      </p>

      <h2>Children&apos;s Privacy</h2>
      <p>
        Our service is not intended for children under 13. We do not knowingly
        collect personal information from children under 13. If you believe we
        have collected such information, please contact us immediately.
      </p>

      <h2>Changes to This Policy</h2>
      <p>
        We may update this Privacy Policy from time to time. We will notify you
        of any changes by posting the new Privacy Policy on this page and
        updating the &quot;Last updated&quot; date.
      </p>

      <h2>Contact Us</h2>
      <p>
        If you have questions about this Privacy Policy, please contact us at:{" "}
        <a href="mailto:privacy@islamicdreamapp.com">
          privacy@islamicdreamapp.com
        </a>
      </p>
    </article>
  );
}
