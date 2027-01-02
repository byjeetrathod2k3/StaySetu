import React from "react";

export interface AeoFaqItem {
  question: string;
  answer: string;
}

export function AeoFaqSection({
  heading,
  summary,
  faqs,
}: {
  heading: string;
  summary: string;
  faqs: AeoFaqItem[];
}) {
  if (faqs.length === 0) return null;

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: f.answer,
      },
    })),
  };

  return (
    <section className="mx-auto max-w-7xl px-4 pb-12 pt-4 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <div className="rounded-2xl border border-[#E7E0D7] bg-white p-5 sm:p-7">
        <h2 className="text-lg font-bold text-[#40243B] sm:text-xl">
          {heading}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#6A5864]">{summary}</p>

        <dl className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          {faqs.map((faq) => (
            <div
              key={faq.question}
              className="rounded-xl border border-[#E7E0D7] bg-[#FFFAF1] p-4"
            >
              <dt className="text-sm font-semibold text-[#40243B]">
                {faq.question}
              </dt>
              <dd className="mt-1.5 text-xs leading-relaxed text-[#6A5864]">
                {faq.answer}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
