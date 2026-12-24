import { ACHIEVEMENTS, EDUCATION } from '../data/portfolioData';

export function CredentialsSection() {
  return (
    <section
      id="credentials"
      className="reveal-section relative z-10 mx-auto max-w-6xl scroll-mt-20 px-5 py-20 sm:px-8 sm:py-24"
    >
      <div className="mb-10">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#E11D48] dark:text-[#FB7185]">
          Academic &amp; Recognition
        </p>
        <h2 className="font-display mt-2 text-3xl font-bold tracking-[-0.03em] text-[#111120] sm:text-4xl dark:text-[#F4F4F8]">
          Background &amp; <span className="dusk-text">milestones</span>
        </h2>
      </div>

      {/* Clean 2-Column Editorial Ledger (zero centered vertical timeline) */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Education Column */}
        <div className="lg:col-span-6">
          <h3 className="border-b border-[#E2E2F0] pb-3 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#2563EB] dark:border-white/[0.08] dark:text-[#38BDF8]">
            Education
          </h3>
          <div className="divide-y divide-[#E2E2F0] dark:divide-white/[0.08]">
            {EDUCATION.map((edu, idx) => (
              <article key={edu.degree} className="group py-6 transition-colors">
                <div className="flex items-baseline justify-between gap-4">
                  <span className="font-mono text-[11px] text-[#55556D] tabular-nums dark:text-[#9494AC]">
                    0{idx + 1} · {edu.period}
                  </span>
                  <span className="font-mono text-[11px] text-[#2563EB] dark:text-[#38BDF8]">
                    {edu.meta}
                  </span>
                </div>
                <h4 className="font-display mt-2 text-lg font-bold tracking-[-0.015em] text-[#111120] transition-colors group-hover:text-[#2563EB] dark:text-[#F4F4F8] dark:group-hover:text-[#38BDF8]">
                  {edu.degree}
                </h4>
                <p className="mt-1 text-xs font-medium text-[#55556D] dark:text-[#9494AC]">
                  {edu.institution}
                </p>
                <p className="mt-2.5 text-sm leading-relaxed text-[#55556D] dark:text-[#A8A8C0]">
                  {edu.details}
                </p>
              </article>
            ))}
          </div>
        </div>

        {/* Certifications & Achievements Column */}
        <div className="lg:col-span-6">
          <h3 className="border-b border-[#E2E2F0] pb-3 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[#E11D48] dark:border-white/[0.08] dark:text-[#FB7185]">
            Certifications &amp; Highlights
          </h3>
          <div className="divide-y divide-[#E2E2F0] dark:divide-white/[0.08]">
            {ACHIEVEMENTS.map((item, idx) => (
              <article key={item.title} className="group py-6 transition-colors">
                <div className="flex items-baseline justify-between gap-4">
                  <span className="font-mono text-[11px] text-[#55556D] tabular-nums dark:text-[#9494AC]">
                    0{idx + 1} · {item.year}
                  </span>
                  <span className="font-mono text-[11px] text-[#E11D48] dark:text-[#FB7185]">
                    {item.issuer}
                  </span>
                </div>
                <h4 className="font-display mt-2 text-lg font-bold tracking-[-0.015em] text-[#111120] transition-colors group-hover:text-[#E11D48] dark:text-[#F4F4F8] dark:group-hover:text-[#FB7185]">
                  {item.title}
                </h4>
                <p className="mt-2.5 text-sm leading-relaxed text-[#55556D] dark:text-[#A8A8C0]">
                  {item.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
