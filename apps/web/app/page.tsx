import Link from "next/link";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-primary-50 to-white">
      {/* Navigation */}
      <nav className="container-app py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🌙</span>
            <span className="text-xl font-semibold text-primary-800">
              Islamic Dream Interpretation
            </span>
          </div>
          <div className="flex items-center gap-4">
            <Link
              href="/login"
              className="text-gray-600 hover:text-primary-600 transition-colors"
            >
              Sign In
            </Link>
            <Link href="/register" className="btn-primary">
              Get Started
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="container-app py-20">
        <div className="max-w-3xl mx-auto text-center">
          <h1 className="text-5xl font-bold text-gray-900 mb-6">
            Understand Your Dreams Through
            <span className="text-primary-600"> Islamic Wisdom</span>
          </h1>
          <p className="text-xl text-gray-600 mb-8">
            AI-powered dream interpretation based on classical Islamic sources
            from Ibn Sirin, Al-Nablusi, and other renowned scholars.
          </p>
          <div className="flex items-center justify-center gap-4">
            <Link href="/register" className="btn-primary text-lg px-8 py-3">
              Start Interpreting Dreams
            </Link>
            <Link
              href="/dictionary"
              className="btn-outline text-lg px-8 py-3"
            >
              Browse Dream Dictionary
            </Link>
          </div>
        </div>

        {/* Features */}
        <div className="grid md:grid-cols-3 gap-8 mt-20">
          <div className="card p-6 text-center">
            <div className="text-4xl mb-4">📚</div>
            <h3 className="text-lg font-semibold mb-2">
              Classical Sources
            </h3>
            <p className="text-gray-600">
              Interpretations drawn from authenticated Islamic texts and
              scholarly works.
            </p>
          </div>
          <div className="card p-6 text-center">
            <div className="text-4xl mb-4">🕌</div>
            <h3 className="text-lg font-semibold mb-2">
              School-Specific
            </h3>
            <p className="text-gray-600">
              Get interpretations aligned with your school of thought - Sunni,
              Shia, or South Asian traditions.
            </p>
          </div>
          <div className="card p-6 text-center">
            <div className="text-4xl mb-4">👨‍🏫</div>
            <h3 className="text-lg font-semibold mb-2">
              Scholar Review
            </h3>
            <p className="text-gray-600">
              Optional review by qualified Islamic scholars for verified
              interpretations.
            </p>
          </div>
        </div>

        {/* Trust Indicators */}
        <div className="mt-20 text-center">
          <p className="text-gray-500 mb-4">Trusted sources include</p>
          <div className="flex items-center justify-center gap-8 text-gray-400">
            <span className="font-arabic text-lg">تفسير الأحلام</span>
            <span>•</span>
            <span className="font-arabic text-lg">صحيح البخاري</span>
            <span>•</span>
            <span className="font-arabic text-lg">تعطير الأنام</span>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="container-app py-8 border-t border-gray-200 mt-20">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-gray-500">
          <p>
            &copy; {new Date().getFullYear()} Islamic Dream Interpretation. All
            rights reserved.
          </p>
          <div className="flex items-center gap-4">
            <Link href="/privacy" className="hover:text-gray-700">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-gray-700">
              Terms
            </Link>
            <Link href="/about" className="hover:text-gray-700">
              About
            </Link>
            <Link href="/contact" className="hover:text-gray-700">
              Contact
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
