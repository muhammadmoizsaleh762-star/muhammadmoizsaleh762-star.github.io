import { useState } from 'react';
import { ArrowDownRight, FileText, MapPin, Phone } from 'lucide-react';
import { PROFILE } from '../data/portfolioData';
import { formatPhoneHref } from '../utils/portfolioLogic';
import { DownloadCvButton } from './DownloadCvButton';
import { SocialIconLinks } from './SocialIconLinks';

interface HeroSectionProps {
  onOpenCvPreview: () => void;
}

export function HeroSection({ onOpenCvPreview }: HeroSectionProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <section
      id="top"
      className="relative z-10 mx-auto flex min-h-[92svh] max-w-6xl items-center px-5 pb-14 pt-28 sm:px-8 sm:pb-20 sm:pt-32"
    >
      <div className="grid w-full grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
        {/* Left Editorial Statement (7 cols) */}
        <div className="lg:col-span-7">
          <div className="animate-fade-up flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] uppercase tracking-[0.14em] text-[#55556D] dark:text-[#9494AC]">
            <span className="text-[#2563EB] dark:text-[#38BDF8]">{PROFILE.name}</span>
            <span aria-hidden="true">/</span>
            <span>BSIT · University of Sindh</span>
          </div>

          <h1
            className="animate-fade-up font-display mt-5 text-[clamp(2.55rem,6.2vw,4.85rem)] font-bold leading-[1.03] tracking-[-0.035em] text-[#111120] dark:text-[#F4F4F8]"
            style={{ animationDelay: '70ms' }}
          >
            Building <span className="dusk-text">3D worlds</span> &amp; sharp web software.
          </h1>

          <p
            className="animate-fade-up mt-6 max-w-xl text-base leading-relaxed text-[#55556D] sm:text-lg dark:text-[#9494AC]"
            style={{ animationDelay: '130ms' }}
          >
            Second-year IT student crafting Unity 6 games, React Three Fiber architectural
            visualizers, responsive web applications, and digital logic prototypes from Jamshoro,
            Pakistan.
          </p>

          {/* Clean Action Row */}
          <div
            className="animate-fade-up mt-8 flex flex-wrap items-center gap-3"
            style={{ animationDelay: '190ms' }}
          >
            <a
              href="#work"
              className="dusk-bg inline-flex min-h-[48px] items-center gap-2 rounded-xl px-6 text-sm font-bold text-white shadow-[0_12px_28px_-12px_rgba(37,99,235,0.55)] transition-all duration-200 hover:-translate-y-0.5 hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8] dark:text-[#090910] dark:shadow-[0_12px_28px_-12px_rgba(56,189,248,0.5)]"
            >
              <span>Explore Work</span>
              <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
            </a>

            <DownloadCvButton
              label="Download CV"
              onError={onOpenCvPreview}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#E2E2F0] bg-white/80 px-6 text-sm font-semibold text-[#111120] backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-[#2563EB] hover:text-[#2563EB] dark:border-white/[0.1] dark:bg-[#11111B]/80 dark:text-[#F4F4F8] dark:hover:border-[#38BDF8] dark:hover:text-[#38BDF8]"
            />

            <button
              type="button"
              onClick={onOpenCvPreview}
              className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl px-4 text-sm font-semibold text-[#55556D] transition-colors hover:text-[#111120] dark:text-[#9494AC] dark:hover:text-[#F4F4F8]"
            >
              <FileText className="h-4 w-4" aria-hidden="true" />
              <span>Preview CV</span>
            </button>
          </div>

          {/* Direct Contact Strip */}
          <div
            className="animate-fade-up mt-9 flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-[#E2E2F0] pt-5 text-xs text-[#55556D] dark:border-white/[0.08] dark:text-[#9494AC]"
            style={{ animationDelay: '250ms' }}
          >
            <SocialIconLinks />
            <span
              className="hidden h-5 w-px bg-[#E2E2F0] sm:inline-block dark:bg-white/[0.1]"
              aria-hidden="true"
            />
            <a
              href={formatPhoneHref(PROFILE.phone)}
              className="inline-flex items-center gap-1.5 font-mono transition-colors hover:text-[#E11D48] dark:hover:text-[#FB7185]"
            >
              <Phone className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{PROFILE.phone}</span>
            </a>
          </div>
        </div>

        {/* Right Asymmetric Portrait Card + Mini Stat Deck (5 cols) */}
        <div
          className="animate-fade-up mx-auto w-full max-w-sm lg:col-span-5 lg:max-w-none"
          style={{ animationDelay: '150ms' }}
        >
          <div className="group relative overflow-hidden rounded-[26px] border border-[#E2E2F0] bg-white p-2 shadow-[0_24px_60px_-28px_rgba(17,17,32,0.22)] transition-[transform,border-color,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 dark:border-white/[0.09] dark:bg-[#11111B] dark:shadow-[0_28px_70px_-28px_rgba(0,0,0,0.85)]">
            <div className="relative aspect-[4/4.3] w-full overflow-hidden rounded-[20px] bg-[#161626]">
              {!imgError ? (
                <img
                  src={PROFILE.avatarUrl}
                  alt="Portrait of Muhammad Moiz"
                  decoding="async"
                  fetchPriority="high"
                  draggable={false}
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="h-full w-full object-cover object-center transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.035]"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-[#161626]">
                  <span className="dusk-text font-display text-5xl font-bold">MM</span>
                </div>
              )}

              {/* Subtle Bottom Scrim Nameplate */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#090910]/90 via-[#090910]/45 to-transparent p-5 pt-14 text-white">
                <p className="font-display text-lg font-bold leading-tight">{PROFILE.name}</p>
                <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-white/80">
                  <MapPin className="h-3 w-3 text-[#FB7185]" aria-hidden="true" />
                  <span>Mirpurkhas / Jamshoro, PK</span>
                </p>
              </div>
            </div>
          </div>

          {/* Compact 2-Tile Stat Deck */}
          <div className="mt-3 grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-[#E2E2F0] bg-white/80 p-4 backdrop-blur-md dark:border-white/[0.08] dark:bg-[#11111B]/80">
              <p className="font-display text-2xl font-bold text-[#2563EB] tabular-nums dark:text-[#38BDF8]">
                6+
              </p>
              <p className="mt-0.5 text-xs text-[#55556D] dark:text-[#9494AC]">
                Interactive Builds
              </p>
            </div>
            <div className="rounded-2xl border border-[#E2E2F0] bg-white/80 p-4 backdrop-blur-md dark:border-white/[0.08] dark:bg-[#11111B]/80">
              <p className="font-display text-2xl font-bold text-[#E11D48] tabular-nums dark:text-[#FB7185]">
                2026
              </p>
              <p className="mt-0.5 text-xs text-[#55556D] dark:text-[#9494AC]">
                Google AI Certified
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
