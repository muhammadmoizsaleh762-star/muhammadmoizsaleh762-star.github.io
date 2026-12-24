import { Code2, Cpu, Layers, Wrench } from 'lucide-react';
import { PROFILE, SKILL_GROUPS } from '../data/portfolioData';
import { HeroCanvas } from './HeroCanvas';
import { DownloadCvButton } from './DownloadCvButton';

interface AboutSkillsSectionProps {
  theme: 'light' | 'dark';
  onOpenCvPreview: () => void;
}

const ICONS = [Code2, Layers, Cpu, Wrench];

export function AboutSkillsSection({ theme, onOpenCvPreview }: AboutSkillsSectionProps) {
  return (
    <section
      id="about"
      className="reveal-section relative z-10 mx-auto max-w-6xl scroll-mt-20 px-5 py-20 sm:px-8 sm:py-24"
    >
      <div className="mb-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#2563EB] dark:text-[#38BDF8]">
          About &amp; Stack
        </p>
        <h2 className="font-display mt-2 text-3xl font-bold tracking-[-0.03em] text-[#111120] sm:text-4xl dark:text-[#F4F4F8]">
          Engineering meets <span className="dusk-text">interactive craft</span>
        </h2>
      </div>

      {/* Asymmetric Bento Matrix: Bio Card (7 cols) + Live 3D Wireframe Lab (5 cols) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-[24px] border border-[#E2E2F0] bg-white/90 p-6 sm:p-8 lg:col-span-7 dark:border-white/[0.08] dark:bg-[#11111B]/90">
          <div className="space-y-4 text-sm leading-relaxed text-[#55556D] sm:text-[15px] dark:text-[#A8A8C0]">
            <p>{PROFILE.summary}</p>
            <p>{PROFILE.subSummary}</p>
          </div>

          <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-[#E2E2F0] pt-6 sm:grid-cols-4 dark:border-white/[0.08]">
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-wider text-[#55556D] dark:text-[#9494AC]">
                Location
              </dt>
              <dd className="mt-1 text-xs font-semibold text-[#111120] dark:text-[#F4F4F8]">
                Jamshoro, PK
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-wider text-[#55556D] dark:text-[#9494AC]">
                Program
              </dt>
              <dd className="mt-1 text-xs font-semibold text-[#111120] dark:text-[#F4F4F8]">
                BSIT (2025–)
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-wider text-[#55556D] dark:text-[#9494AC]">
                Roll No
              </dt>
              <dd className="mt-1 font-mono text-xs font-semibold text-[#111120] dark:text-[#F4F4F8]">
                2K25/IT/95
              </dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-wider text-[#55556D] dark:text-[#9494AC]">
                Languages
              </dt>
              <dd className="mt-1 text-xs font-semibold text-[#111120] dark:text-[#F4F4F8]">
                {PROFILE.languagesSpoken.join(', ')}
              </dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <DownloadCvButton
              label="Download Resume"
              onError={onOpenCvPreview}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#111120] px-5 text-xs font-bold text-white transition-colors hover:bg-[#2563EB] dark:bg-[#F4F4F8] dark:text-[#090910] dark:hover:bg-[#38BDF8]"
            />
            <button
              type="button"
              onClick={onOpenCvPreview}
              className="inline-flex min-h-[42px] items-center rounded-xl border border-[#E2E2F0] px-5 text-xs font-semibold text-[#111120] transition-colors hover:border-[#E11D48] hover:text-[#E11D48] dark:border-white/10 dark:text-[#F4F4F8] dark:hover:border-[#FB7185] dark:hover:text-[#FB7185]"
            >
              Preview Full CV
            </button>
          </div>
        </div>

        {/* Live 3D Wireframe Playground promoted into About Bento */}
        <div className="flex flex-col rounded-[24px] border border-[#E2E2F0] bg-white/90 p-4 lg:col-span-5 dark:border-white/[0.08] dark:bg-[#11111B]/90">
          <div className="mb-3 flex items-center justify-between px-1">
            <span className="font-display text-sm font-bold text-[#111120] dark:text-[#F4F4F8]">
              Interactive 3D Sandbox
            </span>
            <span className="font-mono text-[10px] uppercase tracking-wider text-[#E11D48] dark:text-[#FB7185]">
              Drag to orbit
            </span>
          </div>
          <div className="flex-1">
            <HeroCanvas theme={theme} compact />
          </div>
        </div>
      </div>

      {/* Horizontal 4-Column Stack Strip */}
      <div id="skills" className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {SKILL_GROUPS.map((group, idx) => {
          const Icon = ICONS[idx % ICONS.length];
          const isSky = idx % 2 === 0;
          return (
            <div
              key={group.title}
              className="rounded-2xl border border-[#E2E2F0] bg-white/85 p-5 transition-[transform,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 hover:border-[#2563EB]/45 hover:shadow-md dark:border-white/[0.08] dark:bg-[#11111B]/85 dark:hover:border-[#38BDF8]/40"
            >
              <div className="flex items-center gap-2.5">
                <span
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-lg ${
                    isSky
                      ? 'bg-[#2563EB]/10 text-[#2563EB] dark:bg-[#38BDF8]/12 dark:text-[#38BDF8]'
                      : 'bg-[#E11D48]/10 text-[#E11D48] dark:bg-[#FB7185]/12 dark:text-[#FB7185]'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <h3 className="font-display text-sm font-bold text-[#111120] dark:text-[#F4F4F8]">
                  {group.title}
                </h3>
              </div>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {group.items.map((item) => (
                  <span
                    key={item}
                    className="rounded-lg bg-[#EFEFF8] px-2.5 py-1 text-[11px] font-medium text-[#111120] dark:bg-white/[0.06] dark:text-[#D5D5E4]"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
