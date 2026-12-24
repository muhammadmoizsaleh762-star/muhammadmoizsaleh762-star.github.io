import { memo, useDeferredValue, useMemo, useState } from 'react';
import { ArrowUpRight, Search, X } from 'lucide-react';
import {
  PROJECTS,
  type ProjectCaseStudy,
  type ProjectCategory,
} from '../data/portfolioData';
import {
  PROJECT_CATEGORIES,
  createProjectSearchIndex,
  filterProjects,
} from '../utils/portfolioLogic';
import { ProjectArtwork } from './ProjectArtwork';

interface ProjectsSectionProps {
  onSelectProject: (project: ProjectCaseStudy) => void;
}

function ProjectsSectionImpl({ onSelectProject }: ProjectsSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | ProjectCategory>('All');
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);

  const searchIndex = useMemo(() => createProjectSearchIndex(PROJECTS), []);
  const counts = searchIndex.counts;
  const filtered = useMemo(
    () => filterProjects(PROJECTS, selectedCategory, deferredQuery, searchIndex),
    [selectedCategory, deferredQuery, searchIndex]
  );

  const showSpotlight = selectedCategory === 'All' && !deferredQuery.trim() && filtered.length > 0;
  const spotlightProject = showSpotlight ? filtered[0] : null;
  const gridProjects = showSpotlight ? filtered.slice(1) : filtered;

  return (
    <section
      id="work"
      className="reveal-section relative z-10 mx-auto max-w-6xl scroll-mt-20 px-5 py-20 sm:px-8 sm:py-24"
    >
      {/* Left-aligned Editorial Section Header */}
      <div className="flex flex-col justify-between gap-6 border-b border-[#E2E2F0] pb-8 lg:flex-row lg:items-end dark:border-white/[0.08]">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#E11D48] dark:text-[#FB7185]">
            Selected Work
          </p>
          <h2 className="font-display mt-2 text-3xl font-bold tracking-[-0.03em] text-[#111120] sm:text-4xl dark:text-[#F4F4F8]">
            Projects with <span className="dusk-text">live previews</span>
          </h2>
          <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-[#55556D] dark:text-[#9494AC]">
            Open any build to inspect its architecture breakdown and interact with a playable demo
            inside the case study.
          </p>
        </div>

        {/* Search Input */}
        <div className="relative w-full lg:w-72">
          <label htmlFor="project-search" className="sr-only">
            Search projects or technologies
          </label>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#55556D] dark:text-[#9494AC]"
            aria-hidden="true"
          />
          <input
            id="project-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search stack or project..."
            className="h-11 w-full rounded-xl border border-[#E2E2F0] bg-white/85 pl-10 pr-9 text-xs text-[#111120] placeholder:text-[#55556D]/75 focus:border-[#2563EB] focus:outline-none dark:border-white/[0.09] dark:bg-[#11111B]/85 dark:text-[#F4F4F8] dark:placeholder:text-[#9494AC]/70 dark:focus:border-[#38BDF8]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-lg text-[#55556D] hover:text-[#111120] dark:text-[#9494AC] dark:hover:text-[#F4F4F8]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Discipline Filter Bar + Count */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Filter projects by discipline"
          className="flex flex-wrap items-center gap-2"
        >
          {PROJECT_CATEGORIES.map((category) => {
            const isActive = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setSelectedCategory(category)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all ${
                  isActive
                    ? 'border-[#111120] bg-[#111120] text-white dark:border-white dark:bg-[#F4F4F8] dark:text-[#090910]'
                    : 'border-[#E2E2F0] bg-white/75 text-[#55556D] hover:border-[#2563EB]/60 hover:text-[#111120] dark:border-white/[0.08] dark:bg-[#11111B]/75 dark:text-[#9494AC] dark:hover:border-[#38BDF8]/60 dark:hover:text-[#F4F4F8]'
                }`}
              >
                <span>{category}</span>
                <span
                  className={`font-mono text-[10px] tabular-nums ${
                    isActive
                      ? 'text-white/75 dark:text-[#090910]/65'
                      : 'text-[#55556D]/75 dark:text-[#9494AC]/75'
                  }`}
                >
                  {counts[category]}
                </span>
              </button>
            );
          })}
        </div>

        <p className="font-mono text-[11px] text-[#55556D] tabular-nums dark:text-[#9494AC]">
          Showing {filtered.length} of {PROJECTS.length} projects
        </p>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-[#E2E2F0] bg-white/60 p-12 text-center dark:border-white/10 dark:bg-[#11111B]/60">
          <p className="font-display text-base font-bold text-[#111120] dark:text-[#F4F4F8]">
            No projects match your filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              setQuery('');
            }}
            className="mt-4 rounded-xl bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white dark:bg-[#38BDF8] dark:text-[#090910]"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div
          key={`${selectedCategory}-${deferredQuery.trim().length > 0 ? 'q' : 'all'}`}
          className="animate-panel-in mt-8 space-y-5"
        >
          {/* Spotlight Wide Card for Featured First Project */}
          {spotlightProject && (
            <button
              type="button"
              data-cursor="project"
              data-cursor-label="Inspect"
              onClick={() => onSelectProject(spotlightProject)}
              className="group grid w-full grid-cols-1 gap-6 overflow-hidden rounded-[24px] border border-[#E2E2F0] bg-white/90 p-5 text-left shadow-sm transition-all duration-300 hover:border-[#2563EB]/60 hover:shadow-[0_20px_50px_-24px_rgba(37,99,235,0.28)] lg:grid-cols-12 lg:items-center lg:gap-8 lg:p-6 dark:border-white/[0.08] dark:bg-[#11111B]/90 dark:hover:border-[#38BDF8]/55 dark:hover:shadow-[0_24px_54px_-24px_rgba(56,189,248,0.24)]"
            >
              <div className="lg:col-span-6">
                <ProjectArtwork demoType={spotlightProject.demoType} large />
              </div>

              <div className="flex h-full flex-col justify-between lg:col-span-6 lg:py-1">
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-[11px] uppercase tracking-wider text-[#2563EB] dark:text-[#38BDF8]">
                      Featured · {spotlightProject.category} · {spotlightProject.year}
                    </span>
                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E2E2F0] text-[#111120] transition-colors group-hover:border-[#2563EB] group-hover:bg-[#2563EB] group-hover:text-white dark:border-white/10 dark:text-[#F4F4F8] dark:group-hover:border-[#38BDF8] dark:group-hover:bg-[#38BDF8] dark:group-hover:text-[#090910]">
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </span>
                  </div>

                  <h3 className="font-display mt-3 text-2xl font-bold tracking-[-0.025em] text-[#111120] sm:text-3xl dark:text-[#F4F4F8]">
                    {spotlightProject.title}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#55556D] dark:text-[#9494AC]">
                    {spotlightProject.tagline}
                  </p>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#E2E2F0] pt-4 dark:border-white/[0.08]">
                  <span className="font-mono text-[11px] text-[#55556D] dark:text-[#9494AC]">
                    {spotlightProject.stack.slice(0, 3).join(' · ')}
                  </span>
                  <span className="text-xs font-bold text-[#E11D48] dark:text-[#FB7185]">
                    Open case study →
                  </span>
                </div>
              </div>
            </button>
          )}

          {/* Balanced 2-Column Grid */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {gridProjects.map((project, idx) => {
              const displayIdx = String(showSpotlight ? idx + 2 : idx + 1).padStart(2, '0');
              return (
                <button
                  key={project.id}
                  type="button"
                  data-cursor="project"
                  data-cursor-label="Inspect"
                  onClick={() => onSelectProject(project)}
                  className="group flex h-full flex-col justify-between overflow-hidden rounded-[22px] border border-[#E2E2F0] bg-white/90 p-5 text-left transition-all duration-300 hover:-translate-y-0.5 hover:border-[#2563EB]/55 hover:shadow-[0_18px_40px_-24px_rgba(37,99,235,0.28)] dark:border-white/[0.08] dark:bg-[#11111B]/90 dark:hover:border-[#38BDF8]/50 dark:hover:shadow-[0_20px_44px_-24px_rgba(56,189,248,0.22)]"
                >
                  <div>
                    <ProjectArtwork demoType={project.demoType} />
                    <div className="mt-4 flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] text-[#55556D] tabular-nums dark:text-[#9494AC]">
                        {displayIdx} · {project.category} · {project.year}
                      </span>
                      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E2E2F0] text-[#55556D] transition-colors group-hover:border-[#E11D48] group-hover:text-[#E11D48] dark:border-white/10 dark:text-[#9494AC] dark:group-hover:border-[#FB7185] dark:group-hover:text-[#FB7185]">
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </div>

                    <h3 className="font-display mt-2 text-xl font-bold tracking-[-0.02em] text-[#111120] dark:text-[#F4F4F8]">
                      {project.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#55556D] dark:text-[#9494AC]">
                      {project.tagline}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#E2E2F0] pt-3.5 dark:border-white/[0.08]">
                    <span className="truncate font-mono text-[11px] text-[#55556D] dark:text-[#9494AC]">
                      {project.stack.slice(0, 3).join(' · ')}
                    </span>
                    <span className="shrink-0 text-xs font-semibold text-[#2563EB] dark:text-[#38BDF8]">
                      Open case study
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

export const ProjectsSection = memo(ProjectsSectionImpl);
