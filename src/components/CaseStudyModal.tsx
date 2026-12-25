import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, ExternalLink, Github, Link2, X } from 'lucide-react';
import type { ProjectCaseStudy } from '../data/portfolioData';
import { FarmhouseDemo, RunnerDemo } from './demos/SpatialDemos';
import {
  ApexDemo,
  LogicCircuitDemo,
  QrOrderDemo,
  TravelDemo,
} from './demos/WebAndLogicDemos';

interface CaseStudyModalProps {
  project: ProjectCaseStudy | null;
  onClose: () => void;
  onNavigate: (direction: 'prev' | 'next') => void;
}

type ModalTab = 'demo' | 'overview' | 'architecture';

export function CaseStudyModal({ project, onClose, onNavigate }: CaseStudyModalProps) {
  const [activeTab, setActiveTab] = useState<ModalTab>('demo');
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    setActiveTab('demo');
    setCopiedLink(false);
  }, [project?.id]);

  useEffect(() => {
    if (!project) return;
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
  }, [project, onClose]);

  if (!project) return null;

  const renderDemo = () => {
    switch (project.demoType) {
      case 'runner':
        return <RunnerDemo />;
      case 'farmhouse':
        return <FarmhouseDemo />;
      case 'qr-order':
        return <QrOrderDemo />;
      case 'apex':
        return <ApexDemo />;
      case 'travel':
        return <TravelDemo />;
      case 'logic':
        return <LogicCircuitDemo />;
    }
  };

  return (
    <div
      className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-[#06060C]/80 p-3 backdrop-blur-md sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="case-study-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-modal-in custom-scroll relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-[26px] border border-[#E2E2F0] bg-[#F7F7FC] shadow-2xl dark:border-white/[0.09] dark:bg-[#11111B]">
        <div className="flex items-start justify-between gap-4 border-b border-[#E2E2F0] px-5 py-4 sm:px-7 sm:py-5 dark:border-white/[0.08]">
          <div className="min-w-0">
            <p className="font-mono text-[11px] text-[#55556D] dark:text-[#9494AC]">
              <span className="text-[#2563EB] dark:text-[#38BDF8]">{project.category}</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span className="tabular-nums">{project.year}</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span>{project.deployment}</span>
            </p>
            <h2
              id="case-study-title"
              className="font-display mt-1 text-xl font-bold tracking-[-0.025em] text-[#111120] sm:text-2xl dark:text-[#F4F4F8]"
            >
              {project.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close case study"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E2E2F0] bg-white text-[#111120] transition-colors hover:border-[#E11D48] hover:text-[#E11D48] dark:border-white/10 dark:bg-[#090910] dark:text-[#F4F4F8] dark:hover:border-[#FB7185] dark:hover:text-[#FB7185]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="custom-scroll flex-1 overflow-x-hidden overflow-y-auto px-4 py-4 sm:px-7 sm:py-6">
          <div className="grid grid-cols-3 gap-2 border-b border-[#E2E2F0] pb-4 sm:gap-4 sm:pb-5 dark:border-white/[0.08]">
            {project.metrics.map((metric) => (
              <div key={metric.label} className="min-w-0">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#55556D] dark:text-[#9494AC]">
                  {metric.label}
                </p>
                <p className="font-display mt-0.5 break-words text-xs font-bold leading-snug text-[#111120] sm:text-base dark:text-[#F4F4F8]">
                  {metric.value}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {project.liveUrl ? (
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="dusk-bg inline-flex min-h-[36px] items-center gap-1.5 rounded-xl px-4 text-xs font-semibold text-white shadow-sm transition-opacity hover:opacity-90 dark:text-[#090910]"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Open project</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={async () => {
                  const shareUrl = `${window.location.origin}${window.location.pathname}#work/${project.id}`;
                  try {
                    await navigator.clipboard.writeText(shareUrl);
                    setCopiedLink(true);
                    window.setTimeout(() => setCopiedLink(false), 1800);
                  } catch {
                    // Clipboard blocked
                  }
                }}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#E2E2F0] bg-white px-3.5 text-xs font-semibold text-[#55556D] transition-colors hover:border-[#2563EB] hover:text-[#2563EB] dark:border-white/10 dark:bg-[#090910] dark:text-[#9494AC] dark:hover:border-[#38BDF8] dark:hover:text-[#38BDF8]"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#2563EB] dark:text-[#38BDF8]" aria-hidden="true" />
                    <span>Link copied</span>
                  </>
                ) : (
                  <>
                    <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy project link</span>
                  </>
                )}
              </button>
            )}
            {project.repoUrl && (
              <a
                href={project.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#E2E2F0] bg-white px-3.5 text-xs font-semibold text-[#111120] transition-colors hover:border-[#2563EB] hover:text-[#2563EB] dark:border-white/10 dark:bg-[#090910] dark:text-[#F4F4F8] dark:hover:border-[#38BDF8] dark:hover:text-[#38BDF8]"
              >
                <Github className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Source Code</span>
              </a>
            )}
          </div>

          <div
            role="tablist"
            aria-label="Case study sections"
            className="mt-5 flex w-full items-center gap-1 rounded-xl border border-[#E2E2F0] bg-[#EFEFF8] p-1 sm:inline-flex sm:w-auto dark:border-white/[0.08] dark:bg-[#090910]"
          >
            {([
              { id: 'demo', label: 'Interactive Demo', shortLabel: 'Demo' },
              { id: 'overview', label: 'Overview', shortLabel: 'Overview' },
              { id: 'architecture', label: 'Architecture', shortLabel: 'Architecture' },
            ] as const).map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={`min-w-0 flex-1 whitespace-nowrap rounded-lg px-2 py-2 text-[11px] font-semibold transition-colors sm:flex-none sm:px-4 sm:text-xs ${
                    isActive
                      ? 'dusk-bg text-white shadow-sm dark:text-[#090910]'
                      : 'text-[#55556D] hover:text-[#111120] dark:text-[#9494AC] dark:hover:text-[#F4F4F8]'
                  }`}
                >
                  <span className="sm:hidden">{tab.shortLabel}</span>
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div key={`${project.id}-${activeTab}`} className="animate-panel-in mt-5">
            {activeTab === 'demo' && renderDemo()}

            {activeTab === 'overview' && (
              <div className="space-y-5">
                <div>
                  <h3 className="inline-block rounded-md bg-[#2563EB]/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#2563EB] dark:bg-[#38BDF8]/12 dark:text-[#38BDF8]">
                    Context
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#55556D] dark:text-[#A8A8C0]">
                    {project.overview.context}
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-5 border-t border-[#E2E2F0] pt-5 sm:grid-cols-2 dark:border-white/[0.08]">
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#111120] dark:text-[#F4F4F8]">
                      Engineering Challenge
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#55556D] dark:text-[#A8A8C0]">
                      {project.overview.challenge}
                    </p>
                  </div>
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#111120] dark:text-[#F4F4F8]">
                      Implementation Approach
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#55556D] dark:text-[#A8A8C0]">
                      {project.overview.solution}
                    </p>
                  </div>
                </div>
                <div className="border-t border-[#E2E2F0] pt-4 font-mono text-xs text-[#55556D] dark:border-white/[0.08] dark:text-[#9494AC]">
                  <span className="font-bold text-[#111120] dark:text-[#F4F4F8]">Role: </span>
                  {project.role}
                  <span className="mx-2" aria-hidden="true">·</span>
                  <span className="font-bold text-[#111120] dark:text-[#F4F4F8]">Stack: </span>
                  {project.stack.join(' · ')}
                </div>
              </div>
            )}

            {activeTab === 'architecture' && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {project.architecture.components.map((comp, idx) => (
                    <div
                      key={comp.name}
                      className="rounded-2xl border border-[#E2E2F0] bg-white p-4 dark:border-white/[0.08] dark:bg-[#090910]"
                    >
                      <p className="font-mono text-[11px] font-bold text-[#2563EB] tabular-nums dark:text-[#38BDF8]">
                        0{idx + 1}.
                      </p>
                      <h3 className="font-display mt-1 text-base font-bold text-[#111120] dark:text-[#F4F4F8]">
                        {comp.name}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#55556D] dark:text-[#A8A8C0]">
                        {comp.detail}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="border-t border-[#E2E2F0] pt-4 dark:border-white/[0.08]">
                  <h3 className="font-display text-sm font-bold text-[#111120] dark:text-[#F4F4F8]">
                    Key Highlights
                  </h3>
                  <ul className="mt-2.5 space-y-1.5 text-sm text-[#55556D] dark:text-[#A8A8C0]">
                    {project.architecture.highlights.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#E11D48] dark:bg-[#FB7185]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-[#E2E2F0] bg-[#EFEFF8] px-4 py-3 sm:px-7 sm:py-3.5 dark:border-white/[0.08] dark:bg-[#090910]">
          <button
            type="button"
            onClick={() => onNavigate('prev')}
            className="inline-flex min-h-[38px] items-center gap-1.5 font-display text-xs font-bold text-[#111120] transition-colors hover:text-[#2563EB] dark:text-[#F4F4F8] dark:hover:text-[#38BDF8]"
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="sm:hidden">Previous</span>
            <span className="hidden sm:inline">Previous Project</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('next')}
            className="inline-flex min-h-[38px] items-center gap-1.5 font-display text-xs font-bold text-[#111120] transition-colors hover:text-[#2563EB] dark:text-[#F4F4F8] dark:hover:text-[#38BDF8]"
          >
            <span className="sm:hidden">Next</span>
            <span className="hidden sm:inline">Next Project</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
