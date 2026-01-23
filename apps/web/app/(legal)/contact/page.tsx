import { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Contact Us | Islamic Dream Interpretation",
  description: "Get help and support for Islamic Dream Interpretation",
};

export default function ContactPage() {
  return (
    <div className="space-y-12">
      <article className="prose prose-lg max-w-none">
        <h1>Contact & Support</h1>
        <p className="lead">
          We&apos;re here to help. Choose the best way to reach us based on your
          needs.
        </p>
      </article>

      <div className="not-prose grid md:grid-cols-2 gap-6">
        {/* General Support */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="text-3xl mb-3">💬</div>
          <h3 className="font-semibold text-gray-900 mb-2">General Support</h3>
          <p className="text-gray-600 text-sm mb-4">
            Questions about using the app, your account, or interpretations.
          </p>
          <a
            href="mailto:support@islamicdreamapp.com"
            className="text-primary-600 hover:underline font-medium"
          >
            support@islamicdreamapp.com
          </a>
        </div>

        {/* Technical Issues */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="text-3xl mb-3">🔧</div>
          <h3 className="font-semibold text-gray-900 mb-2">Technical Issues</h3>
          <p className="text-gray-600 text-sm mb-4">
            Report bugs, app crashes, or technical problems.
          </p>
          <a
            href="mailto:tech@islamicdreamapp.com"
            className="text-primary-600 hover:underline font-medium"
          >
            tech@islamicdreamapp.com
          </a>
        </div>

        {/* Billing & Payments */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="text-3xl mb-3">💳</div>
          <h3 className="font-semibold text-gray-900 mb-2">
            Billing & Payments
          </h3>
          <p className="text-gray-600 text-sm mb-4">
            Questions about purchases, refunds, or subscription issues.
          </p>
          <a
            href="mailto:billing@islamicdreamapp.com"
            className="text-primary-600 hover:underline font-medium"
          >
            billing@islamicdreamapp.com
          </a>
        </div>

        {/* Partnerships & Press */}
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="text-3xl mb-3">🤝</div>
          <h3 className="font-semibold text-gray-900 mb-2">
            Partnerships & Press
          </h3>
          <p className="text-gray-600 text-sm mb-4">
            Media inquiries, partnership opportunities, or mosque collaborations.
          </p>
          <a
            href="mailto:partnerships@islamicdreamapp.com"
            className="text-primary-600 hover:underline font-medium"
          >
            partnerships@islamicdreamapp.com
          </a>
        </div>
      </div>

      <article className="prose prose-lg max-w-none">
        <h2>Frequently Asked Questions</h2>

        <h3>How do I delete my account?</h3>
        <p>
          You can delete your account from the Settings page in the app. Go to
          Settings &gt; Account &gt; Delete Account. This will permanently
          remove all your data including dream history.
        </p>

        <h3>Can I get a refund?</h3>
        <p>
          For purchases made through the App Store or Play Store, refunds are
          handled by Apple or Google respectively. Please contact them directly
          through your purchase history. For web purchases, contact our billing
          team.
        </p>

        <h3>Is my data private?</h3>
        <p>
          Yes. Your dreams and interpretations are private to your account. We
          do not share your content with third parties except when you
          explicitly request a scholar review. See our{" "}
          <Link href="/privacy">Privacy Policy</Link> for details.
        </p>

        <h3>How do I become a verified scholar?</h3>
        <p>
          We work with qualified Islamic scholars who meet specific criteria for
          education and experience in dream interpretation. If you are a scholar
          interested in contributing, please contact us at{" "}
          <a href="mailto:scholars@islamicdreamapp.com">
            scholars@islamicdreamapp.com
          </a>
          .
        </p>

        <h3>The app isn&apos;t working properly</h3>
        <p>Try these troubleshooting steps:</p>
        <ol>
          <li>Make sure you have the latest version of the app</li>
          <li>Check your internet connection</li>
          <li>Try signing out and signing back in</li>
          <li>Restart the app</li>
        </ol>
        <p>
          If issues persist, contact our technical support with details about
          your device and what you were trying to do when the problem occurred.
        </p>
      </article>

      <div className="not-prose text-center py-8 bg-gray-50 rounded-xl">
        <p className="text-gray-600 mb-2">Response times</p>
        <p className="text-lg font-semibold text-gray-900">
          We typically respond within 24-48 hours
        </p>
      </div>
    </div>
  );
}
