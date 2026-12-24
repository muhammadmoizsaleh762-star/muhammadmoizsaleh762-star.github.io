import type { ProjectCaseStudy } from '../data/portfolioData';

interface ProjectArtworkProps {
  demoType: ProjectCaseStudy['demoType'];
  large?: boolean;
}

export function ProjectArtwork({ demoType, large = false }: ProjectArtworkProps) {
  const heightClass = large ? 'h-56 sm:h-64' : 'h-48 sm:h-52';

  if (demoType === 'runner') {
    return (
      <div
        className={`relative ${heightClass} w-full overflow-hidden rounded-2xl bg-[#090910] text-white transition-transform duration-500 ease-out group-hover:scale-[1.02]`}
      >
        <svg viewBox="0 0 600 320" className="h-full w-full" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="runner-sky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#080812" />
              <stop offset="55%" stopColor="#1A1328" />
              <stop offset="100%" stopColor="#090910" />
            </linearGradient>
            <linearGradient id="runner-road" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FB7185" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.24" />
            </linearGradient>
            <linearGradient id="runner-rail" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FB7185" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.9" />
            </linearGradient>
          </defs>
          <rect width="600" height="320" fill="url(#runner-sky)" />
          <circle cx="300" cy="112" r="50" fill="#FB7185" fillOpacity="0.2" />
          <circle cx="300" cy="112" r="28" fill="#38BDF8" fillOpacity="0.28" />
          <polygon points="262,124 338,124 540,320 60,320" fill="url(#runner-road)" />
          <line x1="262" y1="124" x2="60" y2="320" stroke="url(#runner-rail)" strokeWidth="2" />
          <line x1="287" y1="124" x2="220" y2="320" stroke="#F4F4F8" strokeOpacity="0.32" strokeDasharray="8 8" strokeWidth="1.2" />
          <line x1="313" y1="124" x2="380" y2="320" stroke="#F4F4F8" strokeOpacity="0.32" strokeDasharray="8 8" strokeWidth="1.2" />
          <line x1="338" y1="124" x2="540" y2="320" stroke="url(#runner-rail)" strokeWidth="2" />
          {[142, 168, 200, 240, 286].map((y) => {
            const u = (y - 124) / (320 - 124);
            const half = 38 + (240 - 38) * u;
            return (
              <line
                key={y}
                x1={300 - half}
                y1={y}
                x2={300 + half}
                y2={y}
                stroke="#38BDF8"
                strokeOpacity="0.18"
                strokeWidth="1"
              />
            );
          })}
          <circle cx="240" cy="222" r="10" fill="#38BDF8" />
          <circle cx="240" cy="222" r="17" fill="none" stroke="#38BDF8" strokeOpacity="0.45" strokeWidth="1.5" />
          <circle cx="300" cy="182" r="6" fill="#FB7185" />
          <circle cx="364" cy="212" r="8" fill="#38BDF8" fillOpacity="0.85" />
          <polygon points="300,256 322,286 278,286" fill="#F4F4F8" />
          <polygon points="300,256 300,286 322,286" fill="#FB7185" fillOpacity="0.72" />
        </svg>
        <span className="font-mono absolute bottom-3 left-3 text-[10px] text-white/80">
          Playable 3-lane preview inside
        </span>
      </div>
    );
  }

  if (demoType === 'farmhouse') {
    return (
      <div
        className={`relative ${heightClass} w-full overflow-hidden rounded-2xl bg-[#EFEFF8] transition-transform duration-500 ease-out group-hover:scale-[1.02] dark:bg-[#0D0D18]`}
      >
        <svg viewBox="0 0 600 320" className="h-full w-full" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
          {Array.from({ length: 16 }).map((_, i) => (
            <line key={`v-${i}`} x1={i * 40} y1="0" x2={i * 40} y2="320" className="stroke-[#111120]/[0.05] dark:stroke-[#38BDF8]/[0.08]" strokeWidth="1" />
          ))}
          {Array.from({ length: 9 }).map((_, i) => (
            <line key={`h-${i}`} x1="0" y1={i * 40} x2="600" y2={i * 40} className="stroke-[#111120]/[0.05] dark:stroke-[#38BDF8]/[0.08]" strokeWidth="1" />
          ))}
          <polygon points="300,248 118,188 300,128 482,188" className="fill-[#D6D6E8] dark:fill-[#1B1B30]" />
          <polygon points="300,248 118,188 118,200 300,260" className="fill-[#BABAD2] dark:fill-[#131324]" />
          <polygon points="300,248 482,188 482,200 300,260" className="fill-[#C8C8DF] dark:fill-[#17172A]" />
          <polygon points="318,218 272,203 330,183 376,198" className="fill-[#2563EB]/25 stroke-[#2563EB]/70 dark:fill-[#38BDF8]/25 dark:stroke-[#38BDF8]" strokeWidth="1.2" />
          <polygon points="162,158 286,116 336,133 212,175" className="fill-[#111120] dark:fill-[#F4F4F8]" />
          <polygon points="162,158 212,175 212,212 162,195" className="fill-[#43435C] dark:fill-[#9494AC]" />
          <polygon points="212,175 336,133 336,170 212,212" className="fill-white stroke-[#111120]/15 dark:fill-[#222238] dark:stroke-white/15" />
          <polygon points="324,132 396,108 446,125 374,149" className="fill-[#2563EB] dark:fill-[#38BDF8]" />
          <polygon points="324,132 374,149 374,178 324,161" className="fill-[#E11D48] dark:fill-[#FB7185]" />
          <polygon points="374,149 446,125 446,154 374,178" className="fill-white/95 dark:fill-[#1B1B2E]" />
          <line x1="146" y1="154" x2="288" y2="106" className="stroke-[#E11D48] dark:stroke-[#FB7185]" strokeDasharray="4 4" strokeWidth="1.3" />
        </svg>
        <span className="font-mono absolute bottom-3 left-3 text-[10px] text-[#55556D] dark:text-[#9494AC]">
          Interactive 3D orbit viewer inside
        </span>
      </div>
    );
  }

  if (demoType === 'qr-order') {
    return (
      <div
        className={`relative ${heightClass} w-full overflow-hidden rounded-2xl bg-[#EFEFF8] p-6 transition-transform duration-500 ease-out group-hover:scale-[1.02] dark:bg-[#0D0D18]`}
      >
        <div className="flex h-full items-center justify-center gap-6">
          <div className="grid grid-cols-5 gap-1.5 rounded-2xl border border-[#E2E2F0] bg-white p-3.5 shadow-sm dark:border-white/10 dark:bg-[#090910]">
            {[
              1, 1, 1, 0, 1,
              1, 0, 1, 1, 0,
              1, 1, 1, 0, 1,
              0, 1, 0, 1, 1,
              1, 0, 1, 1, 1,
            ].map((cell, idx) => (
              <span
                key={idx}
                className={`h-3 w-3 rounded-[2px] ${
                  cell
                    ? idx === 12
                      ? 'bg-[#E11D48] dark:bg-[#FB7185]'
                      : idx % 4 === 0
                        ? 'bg-[#2563EB] dark:bg-[#38BDF8]'
                        : 'bg-[#111120] dark:bg-[#F4F4F8]'
                    : 'bg-transparent'
                }`}
              />
            ))}
          </div>
          <div className="hidden w-40 flex-col gap-2 rounded-2xl border border-[#E2E2F0] bg-white p-3.5 text-[11px] shadow-sm sm:flex dark:border-white/10 dark:bg-[#090910]">
            <div className="flex items-center justify-between border-b border-[#E2E2F0] pb-1.5 font-mono text-[#111120] dark:border-white/10 dark:text-[#F4F4F8]">
              <span>Table 04</span>
              <span className="rounded bg-[#2563EB]/12 px-1.5 py-0.5 text-[10px] font-bold text-[#2563EB] dark:bg-[#38BDF8]/15 dark:text-[#38BDF8]">Open</span>
            </div>
            <div className="flex justify-between text-[#55556D] dark:text-[#9494AC]">
              <span>Chai Latte</span>
              <span className="font-mono tabular-nums">×2</span>
            </div>
            <div className="flex justify-between text-[#55556D] dark:text-[#9494AC]">
              <span>Club Toast</span>
              <span className="font-mono tabular-nums">×1</span>
            </div>
            <div className="mt-1 flex justify-between border-t border-[#E2E2F0] pt-1.5 font-bold text-[#111120] tabular-nums dark:border-white/10 dark:text-[#F4F4F8]">
              <span>Total</span>
              <span>$14.50</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (demoType === 'apex') {
    return (
      <div
        className={`relative ${heightClass} w-full overflow-hidden rounded-2xl bg-[#EFEFF8] p-5 transition-transform duration-500 ease-out group-hover:scale-[1.02] dark:bg-[#0D0D18]`}
      >
        <div className="flex h-full items-end justify-center gap-4">
          <div className="flex h-[88%] w-[62%] flex-col overflow-hidden rounded-t-2xl border border-b-0 border-[#E2E2F0] bg-white shadow-sm dark:border-white/10 dark:bg-[#090910]">
            <div className="flex items-center gap-1.5 border-b border-[#E2E2F0] px-3 py-2 dark:border-white/10">
              <span className="h-2 w-2 rounded-full bg-[#2563EB] dark:bg-[#38BDF8]" />
              <span className="h-2 w-2 rounded-full bg-[#E11D48] dark:bg-[#FB7185]" />
              <span className="font-mono ml-2 text-[9px] text-[#55556D] dark:text-[#9494AC]">apex-gear</span>
            </div>
            <div className="grid flex-1 grid-cols-3 gap-2 p-3">
              <div className="col-span-2 rounded-lg bg-[#111120] p-2.5 dark:bg-[#19192D]">
                <div className="h-2 w-12 rounded bg-[#38BDF8]" />
                <div className="mt-2 h-1.5 w-20 rounded bg-white/35" />
              </div>
              <div className="rounded-lg bg-gradient-to-br from-[#2563EB]/30 to-[#E11D48]/30 dark:from-[#38BDF8]/25 dark:to-[#FB7185]/25" />
              <div className="rounded-lg bg-[#EFEFF8] dark:bg-[#151524]" />
              <div className="rounded-lg bg-[#EFEFF8] dark:bg-[#151524]" />
              <div className="rounded-lg bg-[#EFEFF8] dark:bg-[#151524]" />
            </div>
          </div>
          <div className="flex h-[74%] w-[24%] min-w-[68px] flex-col overflow-hidden rounded-t-2xl border border-b-0 border-[#E2E2F0] bg-white p-2 shadow-sm dark:border-white/10 dark:bg-[#090910]">
            <div className="mx-auto mb-2 h-1 w-6 rounded-full bg-[#CBD0E0] dark:bg-[#33334E]" />
            <div className="h-10 rounded-lg bg-gradient-to-br from-[#2563EB] to-[#E11D48] dark:from-[#38BDF8] dark:to-[#FB7185]" />
            <div className="mt-2 h-2 w-full rounded bg-[#EFEFF8] dark:bg-[#18182A]" />
            <div className="mt-1.5 h-2 w-3/4 rounded bg-[#EFEFF8] dark:bg-[#18182A]" />
          </div>
        </div>
      </div>
    );
  }

  if (demoType === 'travel') {
    return (
      <div
        className={`relative ${heightClass} w-full overflow-hidden rounded-2xl bg-[#090910] transition-transform duration-500 ease-out group-hover:scale-[1.02]`}
      >
        <svg viewBox="0 0 600 320" className="h-full w-full" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="mountain-bg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1B162C" />
              <stop offset="100%" stopColor="#080810" />
            </linearGradient>
            <linearGradient id="route-grad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#FB7185" />
            </linearGradient>
          </defs>
          <rect width="600" height="320" fill="url(#mountain-bg)" />
          <polygon points="0,260 110,120 220,210 340,86 460,185 550,118 600,175 600,320 0,320" fill="#231D3A" fillOpacity="0.88" />
          <polygon points="0,285 95,180 190,235 310,145 430,225 535,165 600,225 600,320 0,320" fill="#0B0B14" />
          <path d="M 88 228 Q 190 155, 265 182 T 425 148 T 520 132" fill="none" stroke="url(#route-grad)" strokeWidth="2.5" strokeDasharray="6 6" />
          {[
            { x: 88, y: 228, label: 'Gilgit', ring: '#38BDF8' },
            { x: 265, y: 182, label: 'Hunza', ring: '#7CA3DB' },
            { x: 425, y: 148, label: 'Attabad', ring: '#BD8AAC' },
            { x: 520, y: 132, label: 'Skardu', ring: '#FB7185' },
          ].map((stop) => (
            <g key={stop.label}>
              <circle cx={stop.x} cy={stop.y} r="5.5" fill="#F4F4F8" />
              <circle cx={stop.x} cy={stop.y} r="10" fill="none" stroke={stop.ring} strokeWidth="1.5" />
              <text x={stop.x} y={stop.y - 16} textAnchor="middle" fill="#F4F4F8" fontSize="11" fontFamily="Space Mono, monospace">
                {stop.label}
              </text>
            </g>
          ))}
        </svg>
      </div>
    );
  }

  return (
    <div
      className={`relative ${heightClass} w-full overflow-hidden rounded-2xl bg-[#EFEFF8] transition-transform duration-500 ease-out group-hover:scale-[1.02] dark:bg-[#0D0D18]`}
    >
      <svg viewBox="0 0 600 320" className="h-full w-full" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
        <path d="M 70 96 L 195 96 L 195 110 L 255 110 M 70 160 L 255 160 M 70 224 L 195 224 L 195 210 L 255 210" fill="none" className="stroke-[#111120]/30 dark:stroke-[#FB7185]/45" strokeWidth="2.5" />
        <path d="M 305 110 L 380 110 L 380 144 L 410 144 M 305 160 L 410 160 M 305 210 L 380 210 L 380 176 L 410 176" fill="none" className="stroke-[#2563EB] dark:stroke-[#38BDF8]" strokeWidth="2.5" />
        <line x1="468" y1="160" x2="532" y2="160" className="stroke-[#2563EB] dark:stroke-[#38BDF8]" strokeWidth="3" />
        {[{ y: 96, t: 'A' }, { y: 160, t: 'B' }, { y: 224, t: 'C' }].map((inp) => (
          <g key={inp.t}>
            <circle cx="62" cy={inp.y} r="14" className="fill-white stroke-[#E11D48]/55 dark:fill-[#090910] dark:stroke-[#FB7185]/65" strokeWidth="1.5" />
            <text x="62" y={inp.y + 4.5} textAnchor="middle" fontSize="12" fontWeight="700" fontFamily="Space Mono, monospace" className="fill-[#111120] dark:fill-[#F4F4F8]">
              {inp.t}
            </text>
          </g>
        ))}
        {[92, 142, 192].map((y) => (
          <path key={y} d={`M 255 ${y} L 285 ${y} A 18 18 0 0 1 285 ${y + 36} L 255 ${y + 36} Z`} className="fill-white stroke-[#E11D48] dark:fill-[#090910] dark:stroke-[#FB7185]" strokeWidth="2" />
        ))}
        <path d="M 405 130 Q 422 160 405 190 Q 445 190 472 160 Q 445 130 405 130 Z" className="fill-[#2563EB] dark:fill-[#38BDF8]" />
        <circle cx="540" cy="160" r="16" className="fill-[#2563EB]/25 dark:fill-[#38BDF8]/25" />
        <circle cx="540" cy="160" r="8" className="fill-[#2563EB] dark:fill-[#38BDF8]" />
      </svg>
      <span className="font-mono absolute bottom-3 left-3 text-[10px] text-[#55556D] dark:text-[#9494AC]">
        Live truth-table &amp; 555 timer simulator inside
      </span>
    </div>
  );
}
