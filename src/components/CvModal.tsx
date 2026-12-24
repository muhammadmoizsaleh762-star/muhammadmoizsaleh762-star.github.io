import { useEffect } from 'react';
import { X, Mail, Phone, MapPin } from 'lucide-react';
import { ACHIEVEMENTS, EDUCATION, PROFILE, PROJECTS, SKILL_GROUPS } from '../data/portfolioData';
import { DownloadCvButton } from './DownloadCvButton';

interface CvModalProps {
  open: boolean;
  onClose: () => void;
}

export function CvModal({ open, onClose }: CvModalProps) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-[#06060C]/80 p-3 backdrop-blur-md sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cv-preview-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-modal-in custom-scroll flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-[26px] border border-[#E2E2F0] bg-[#F7F7FC] shadow-2xl dark:border-white/[0.09] dark:bg-[#11111B]">
        <div className="flex items-center justify-between gap-4 border-b border-[#E2E2F0] px-6 py-4 dark:border-white/[0.08]">
          <div>
            <h2
              id="cv-preview-title"
              className="font-display text-lg font-bold tracking-[-0.02em] text-[#111120] sm:text-xl dark:text-[#F4F4F8]"
            >
              {PROFILE.name} — Curriculum Vitae
            </h2>
            <p className="mt-0.5 font-mono text-[11px] text-[#55556D] dark:text-[#9494AC]">
              Formatted in-page preview · Safe offline PDF download
            </p>
          </div>
          <div className="flex items-center gap-2">
            <DownloadCvButton
              label="Save PDF"
              className="dusk-bg inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-4 text-xs font-bold text-white shadow-sm transition-opacity hover:opacity-90 dark:text-[#090910]"
            />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close CV preview"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E2E2F0] bg-white text-[#111120] transition-colors hover:border-[#E11D48] hover:text-[#E11D48] dark:border-white/10 dark:bg-[#090910] dark:text-[#F4F4F8] dark:hover:border-[#FB7185] dark:hover:text-[#FB7185]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="custom-scroll flex-1 space-y-6 overflow-y-auto px-6 py-6 text-sm">
          <div className="flex flex-wrap gap-x-5 gap-y-2 border-b border-[#E2E2F0] pb-4 text-xs text-[#55556D] dark:border-white/[0.08] dark:text-[#9494AC]">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-[#2563EB] dark:text-[#38BDF8]" aria-hidden="true" />
              {PROFILE.location}
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
              <Phone className="h-3.5 w-3.5 text-[#E11D48] dark:text-[#FB7185]" aria-hidden="true" />
              {PROFILE.phone}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Mail className="h-3.5 w-3.5 text-[#2563EB] dark:text-[#38BDF8]" aria-hidden="true" />
              {PROFILE.email}
            </span>
          </div>

          <section>
            <h3 className="inline-block rounded-md bg-[#2563EB]/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#2563EB] dark:bg-[#38BDF8]/12 dark:text-[#38BDF8]">
              Professional Summary
            </h3>
            <p className="mt-2.5 leading-relaxed text-[#55556D] dark:text-[#A8A8C0]">
              {PROFILE.summary} {PROFILE.subSummary}
            </p>
          </section>

          <section className="border-t border-[#E2E2F0] pt-5 dark:border-white/[0.08]">
            <h3 className="inline-block rounded-md bg-[#E11D48]/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#E11D48] dark:bg-[#FB7185]/12 dark:text-[#FB7185]">
              Technical Skills
            </h3>
            <div className="mt-3 space-y-2">
              {SKILL_GROUPS.map((group) => (
                <p key={group.title} className="leading-relaxed text-[#55556D] dark:text-[#A8A8C0]">
                  <strong className="font-semibold text-[#111120] dark:text-[#F4F4F8]">
                    {group.title}:{' '}
                  </strong>
                  {group.items.join(', ')}
                </p>
              ))}
              <p className="leading-relaxed text-[#55556D] dark:text-[#A8A8C0]">
                <strong className="font-semibold text-[#111120] dark:text-[#F4F4F8]">
                  Languages Spoken:{' '}
                </strong>
                {PROFILE.languagesSpoken.join(', ')}
              </p>
            </div>
          </section>

          <section className="border-t border-[#E2E2F0] pt-5 dark:border-white/[0.08]">
            <h3 className="inline-block rounded-md bg-[#2563EB]/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#2563EB] dark:bg-[#38BDF8]/12 dark:text-[#38BDF8]">
              Key Projects
            </h3>
            <div className="mt-3 space-y-3">
              {PROJECTS.map((project) => (
                <div key={project.id}>
                  <p className="font-display font-bold text-[#111120] dark:text-[#F4F4F8]">
                    {project.title}{' '}
                    <span className="font-mono text-xs font-normal text-[#55556D] dark:text-[#9494AC]">
                      · {project.year}
                    </span>
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-[#55556D] dark:text-[#9494AC]">
                    {project.tagline}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="border-t border-[#E2E2F0] pt-5 dark:border-white/[0.08]">
            <h3 className="inline-block rounded-md bg-[#E11D48]/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#E11D48] dark:bg-[#FB7185]/12 dark:text-[#FB7185]">
              Education
            </h3>
            <div className="mt-3 space-y-3">
              {EDUCATION.map((edu) => (
                <div key={edu.degree}>
                  <p className="font-display font-bold text-[#111120] dark:text-[#F4F4F8]">
                    {edu.degree}
                  </p>
                  <p className="text-xs text-[#55556D] dark:text-[#9494AC]">
                    {edu.institution} · {edu.period}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-[#55556D] dark:text-[#9494AC]">
                    {edu.details}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="border-t border-[#E2E2F0] pt-5 dark:border-white/[0.08]">
            <h3 className="inline-block rounded-md bg-[#2563EB]/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#2563EB] dark:bg-[#38BDF8]/12 dark:text-[#38BDF8]">
              Certifications &amp; Achievements
            </h3>
            <div className="mt-3 space-y-2.5">
              {ACHIEVEMENTS.map((item) => (
                <div key={item.title}>
                  <p className="font-display font-bold text-[#111120] dark:text-[#F4F4F8]">
                    {item.title}{' '}
                    <span className="font-sans text-xs font-normal text-[#55556D] dark:text-[#9494AC]">
                      · {item.issuer} ({item.year})
                    </span>
                  </p>
                  <p className="text-xs text-[#55556D] dark:text-[#9494AC]">{item.description}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
