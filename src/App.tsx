import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { PROFILE, PROJECTS, type ProjectCaseStudy } from './data/portfolioData';
import { useScrollReveal, useTheme } from './hooks/usePortfolioHooks';
import { CustomCursor } from './components/CustomCursor';
import { InteractiveBackground } from './components/InteractiveBackground';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { AboutSkillsSection } from './components/AboutSkillsSection';
import { ProjectsSection } from './components/ProjectsSection';
import { CredentialsSection } from './components/CredentialsSection';
import { ContactSection } from './components/ContactSection';
import { DownloadCvButton } from './components/DownloadCvButton';
import { SocialIconLinks } from './components/SocialIconLinks';
import { PortfolioChatbot } from './components/PortfolioChatbot';
import { PortfolioLoader } from './components/PortfolioLoader';

// Code-split interactive modals and canvas demos off the initial render path
const CaseStudyModal = lazy(() =>
  import('./components/CaseStudyModal').then((m) => ({ default: m.CaseStudyModal }))
);
const CvModal = lazy(() =>
  import('./components/CvModal').then((m) => ({ default: m.CvModal }))
);

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const [selectedProject, setSelectedProject] = useState<ProjectCaseStudy | null>(null);
  const [cvPreviewOpen, setCvPreviewOpen] = useState(false);
  const [showTopBtn, setShowTopBtn] = useState(false);
  const [revealPhase, setRevealPhase] = useState<'loading' | 'revealing' | 'done'>('loading');

  const handleRevealStart = useCallback(() => setRevealPhase('revealing'), []);
  const handleLoaderDone = useCallback(() => setRevealPhase('done'), []);
  const isLoading = revealPhase === 'loading';
  const showLoaderOverlay = revealPhase !== 'done';

  useScrollReveal();

  useEffect(() => {
    let rafId = 0;
    let lastVisible = false;

    const update = () => {
      rafId = 0;
      const next = window.scrollY > 460;
      if (next !== lastVisible) {
        lastVisible = next;
        setShowTopBtn(next);
      }
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const openCvPreview = useCallback(() => setCvPreviewOpen(true), []);
  const closeCvPreview = useCallback(() => setCvPreviewOpen(false), []);

  const syncProjectHash = useCallback((projectId: string | null) => {
    const nextHash = projectId ? `#work/${projectId}` : '#work';
    if (window.location.hash !== nextHash) {
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}${nextHash}`);
    }
  }, []);

  const openProject = useCallback(
    (project: ProjectCaseStudy) => {
      setSelectedProject(project);
      syncProjectHash(project.id);
    },
    [syncProjectHash]
  );

  const closeProject = useCallback(() => {
    setSelectedProject(null);
    if (window.location.hash.startsWith('#work/')) {
      syncProjectHash(null);
    }
  }, [syncProjectHash]);

  useEffect(() => {
    const openFromHash = () => {
      const match = window.location.hash.match(/^#work\/([a-z0-9-]+)$/i);
      if (!match) return;
      const found = PROJECTS.find((p) => p.id === match[1]);
      if (found) setSelectedProject(found);
    };
    openFromHash();
    window.addEventListener('hashchange', openFromHash);
    return () => window.removeEventListener('hashchange', openFromHash);
  }, []);

  const handleNavigateProject = useCallback(
    (direction: 'prev' | 'next') => {
      setSelectedProject((current) => {
        if (!current) return null;
        const idx = PROJECTS.findIndex((p) => p.id === current.id);
        if (idx === -1) return null;
        const nextIdx =
          direction === 'next'
            ? (idx + 1) % PROJECTS.length
            : (idx - 1 + PROJECTS.length) % PROJECTS.length;
        const nextProject = PROJECTS[nextIdx];
        syncProjectHash(nextProject.id);
        return nextProject;
      });
    },
    [syncProjectHash]
  );

  return (
    <div
      data-reveal={revealPhase}
      className="relative min-h-screen bg-[#F7F7FC] text-[#111120] transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] dark:bg-[#090910] dark:text-[#F4F4F8]"
    >
      <a
        href="#work"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[120] focus:rounded-xl focus:bg-[#2563EB] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white dark:focus:bg-[#38BDF8] dark:focus:text-[#090910]"
      >
        Skip to selected work
      </a>

      {showLoaderOverlay && (
        <PortfolioLoader onRevealStart={handleRevealStart} onDone={handleLoaderDone} />
      )}
      <InteractiveBackground
        theme={theme}
        paused={Boolean(isLoading || selectedProject || cvPreviewOpen)}
      />
      <CustomCursor />
      <Header
        theme={theme}
        onToggleTheme={toggleTheme}
        onOpenCvPreview={openCvPreview}
      />

      <main className="relative z-10">
        <HeroSection onOpenCvPreview={openCvPreview} />
        <ProjectsSection onSelectProject={openProject} />
        <AboutSkillsSection theme={theme} onOpenCvPreview={openCvPreview} />
        <CredentialsSection />
        <ContactSection onOpenCvPreview={openCvPreview} />
      </main>

      <footer className="relative z-10 border-t border-[#E2E2F0] bg-[#F7F7FC]/90 dark:border-white/[0.08] dark:bg-[#090910]/90">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-5 px-5 py-10 text-xs text-[#55556D] sm:flex-row sm:items-center sm:px-8 dark:text-[#9494AC]">
          <div className="flex flex-col gap-1">
            <a
              href="#top"
              className="font-display inline-flex items-center gap-1.5 text-base font-bold tracking-tight text-[#111120] dark:text-[#F4F4F8]"
            >
              <span className="h-2 w-2 rounded-full bg-gradient-to-br from-[#2563EB] to-[#E11D48] dark:from-[#38BDF8] dark:to-[#FB7185]" />
              <span>moiz.dev</span>
            </a>
            <p>
              © {new Date().getFullYear()} {PROFILE.name} · {PROFILE.location}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <a href="#work" className="transition-colors hover:text-[#2563EB] dark:hover:text-[#38BDF8]">
              Work
            </a>
            <a href="#about" className="transition-colors hover:text-[#2563EB] dark:hover:text-[#38BDF8]">
              About & Lab
            </a>
            <a href="#credentials" className="transition-colors hover:text-[#2563EB] dark:hover:text-[#38BDF8]">
              Journey
            </a>
            <button
              type="button"
              onClick={openCvPreview}
              className="transition-colors hover:text-[#2563EB] dark:hover:text-[#38BDF8]"
            >
              Preview CV
            </button>
            <DownloadCvButton
              label="Save PDF"
              onError={openCvPreview}
              className="inline-flex items-center gap-1.5 font-semibold text-[#E11D48] transition-opacity hover:opacity-80 dark:text-[#FB7185]"
            />
            <SocialIconLinks size="sm" className="ml-1" />
          </div>
        </div>
      </footer>

      <button
        type="button"
        aria-label="Scroll back to top"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        className={`fixed bottom-32 right-6 z-40 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E2E2F0] bg-white/92 text-[#111120] shadow-lg backdrop-blur-sm transition-all duration-300 hover:border-[#2563EB] hover:text-[#2563EB] sm:bottom-36 sm:right-8 dark:border-white/10 dark:bg-[#11111B]/92 dark:text-[#F4F4F8] dark:hover:border-[#38BDF8] dark:hover:text-[#38BDF8] ${
          !isLoading && showTopBtn ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-4 opacity-0'
        }`}
      >
        <ArrowUp className="h-4 w-4" aria-hidden="true" />
      </button>

      <PortfolioChatbot hidden={Boolean(isLoading || selectedProject || cvPreviewOpen)} />

      {selectedProject && (
        <Suspense fallback={null}>
          <CaseStudyModal
            project={selectedProject}
            onClose={closeProject}
            onNavigate={handleNavigateProject}
          />
        </Suspense>
      )}

      {cvPreviewOpen && (
        <Suspense fallback={null}>
          <CvModal open={cvPreviewOpen} onClose={closeCvPreview} />
        </Suspense>
      )}
    </div>
  );
}
