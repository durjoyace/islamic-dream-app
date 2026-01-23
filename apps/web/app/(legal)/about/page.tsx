import { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About Us | Islamic Dream Interpretation",
  description:
    "Learn about our mission to provide scholarly-grounded dream interpretation",
};

export default function AboutPage() {
  return (
    <div className="space-y-12">
      <article className="prose prose-lg max-w-none">
        <h1>About Islamic Dream Interpretation</h1>

        <p className="lead">
          We combine classical Islamic scholarship with modern technology to
          help Muslims understand the spiritual significance of their dreams.
        </p>

        <h2>Our Mission</h2>
        <p>
          Dreams have held deep significance in Islamic tradition since the time
          of the Prophet Muhammad (peace be upon him). From Yusuf (Joseph)
          interpreting dreams in ancient Egypt to the scholars who have
          documented dream symbols throughout Islamic history, dream
          interpretation (tabir al-ru&apos;ya) has been a respected field of
          Islamic knowledge.
        </p>
        <p>
          Our mission is to make this rich tradition accessible to Muslims
          everywhere, preserving scholarly authenticity while providing a
          modern, convenient experience.
        </p>

        <h2>Our Approach</h2>
        <p>
          We believe in honoring the scholarly tradition that has preserved
          dream interpretation knowledge for over 1400 years. Our approach is
          built on three principles:
        </p>

        <h3>1. Scholarly Foundation</h3>
        <p>
          Our interpretations draw from authenticated classical sources
          including Ibn Sirin&apos;s &quot;Tafsir al-Ahlam,&quot; Al-Nablusi&apos;s
          &quot;Ta&apos;tir al-Anam,&quot; and other respected works. We never make
          up interpretations - every symbol and meaning is grounded in scholarly
          texts.
        </p>

        <h3>2. School-Aware Interpretation</h3>
        <p>
          Islamic scholarship encompasses diverse traditions - Sunni, Shia, and
          regional schools like the South Asian Deobandi and Barelvi traditions.
          We respect these differences by allowing you to receive
          interpretations aligned with your school of thought.
        </p>

        <h3>3. Transparency and Humility</h3>
        <p>
          Every interpretation includes a &quot;fidelity score&quot; showing how
          closely it matches authenticated scholarly sources. We distinguish
          between verified interpretations (directly from texts) and inferred
          ones (derived from scholarly principles). We acknowledge the limits of
          AI and recommend consulting scholars for important matters.
        </p>

        <h2>How It Works</h2>
      </article>

      <div className="not-prose grid md:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="text-3xl mb-3">📝</div>
          <h3 className="font-semibold text-gray-900 mb-2">
            1. Share Your Dream
          </h3>
          <p className="text-gray-600 text-sm">
            Describe your dream in as much detail as you can remember, including
            emotions and context.
          </p>
        </div>
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="text-3xl mb-3">📚</div>
          <h3 className="font-semibold text-gray-900 mb-2">2. AI Analysis</h3>
          <p className="text-gray-600 text-sm">
            Our AI searches classical Islamic texts to find relevant symbols and
            scholarly interpretations.
          </p>
        </div>
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
          <div className="text-3xl mb-3">🌟</div>
          <h3 className="font-semibold text-gray-900 mb-2">
            3. Reflect & Grow
          </h3>
          <p className="text-gray-600 text-sm">
            Receive your interpretation with sources cited, and optionally
            request scholar review.
          </p>
        </div>
      </div>

      <article className="prose prose-lg max-w-none">
        <h2>Our Sources</h2>
        <p>
          We draw from a corpus of classical Islamic texts on dream
          interpretation:
        </p>
        <ul>
          <li>
            <strong>Tafsir al-Ahlam</strong> by Ibn Sirin (d. 728 CE) - The
            foundational text of Islamic dream interpretation
          </li>
          <li>
            <strong>Ta&apos;tir al-Anam fi Tabir al-Manam</strong> by Al-Nablusi
            (d. 1731 CE) - Comprehensive encyclopedia of dream symbols
          </li>
          <li>
            <strong>Hadith collections</strong> - Dream-related narrations from
            Sahih Bukhari, Sahih Muslim, and other authenticated collections
          </li>
          <li>
            <strong>Quranic references</strong> - Dreams mentioned in the Quran,
            particularly the story of Prophet Yusuf
          </li>
        </ul>

        <h2>The Team</h2>
        <p>
          We are a small team of Muslims passionate about preserving and sharing
          Islamic knowledge. Our backgrounds span software engineering, Islamic
          studies, and product design. We work with Islamic scholars to ensure
          our interpretations maintain scholarly integrity.
        </p>
      </article>

      <div className="not-prose text-center py-8 bg-primary-50 rounded-xl">
        <h3 className="text-xl font-semibold text-gray-900 mb-4">
          Ready to explore your dreams?
        </h3>
        <Link href="/register" className="btn-primary text-lg px-8 py-3">
          Get Started for Free
        </Link>
      </div>
    </div>
  );
}
