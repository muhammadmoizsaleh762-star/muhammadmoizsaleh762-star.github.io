import type { ProjectCaseStudy, ProjectCategory } from '../data/portfolioData';

export const PROJECT_CATEGORIES: ProjectCategory[] = [
  'All',
  '3D & Games',
  'Web Apps',
  'Hardware & Logic',
];

export interface ProjectSearchIndex {
  byCategory: Map<ProjectCategory, ProjectCaseStudy[]>;
  counts: Record<ProjectCategory, number>;
  haystacks: string[];
  tokenIndex: Map<string, Set<number>>;
  projects: ProjectCaseStudy[];
}

const searchIndexCache = new WeakMap<ProjectCaseStudy[], ProjectSearchIndex>();

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9+]+/)
    .filter((t) => t.length > 0);
}

/**
 * Precomputes O(1) category buckets, lowercase search haystacks,
 * and an inverted token index for fast multi-term project lookup.
 */
export function createProjectSearchIndex(projects: ProjectCaseStudy[]): ProjectSearchIndex {
  const byCategory = new Map<ProjectCategory, ProjectCaseStudy[]>([
    ['All', projects.slice()],
    ['3D & Games', []],
    ['Web Apps', []],
    ['Hardware & Logic', []],
  ]);

  const counts: Record<ProjectCategory, number> = {
    All: projects.length,
    '3D & Games': 0,
    'Web Apps': 0,
    'Hardware & Logic': 0,
  };

  const haystacks: string[] = new Array(projects.length);
  const tokenIndex = new Map<string, Set<number>>();

  for (let i = 0; i < projects.length; i += 1) {
    const project = projects[i];
    counts[project.category] += 1;
    byCategory.get(project.category)?.push(project);

    const combined = `${project.title} ${project.tagline} ${project.summary} ${project.category} ${project.deployment} ${project.stack.join(' ')}`.toLowerCase();
    haystacks[i] = combined;

    const tokens = tokenize(combined);
    for (let t = 0; t < tokens.length; t += 1) {
      const tok = tokens[t];
      let posting = tokenIndex.get(tok);
      if (!posting) {
        posting = new Set<number>();
        tokenIndex.set(tok, posting);
      }
      posting.add(i);
    }
  }

  return { byCategory, counts, haystacks, tokenIndex, projects };
}

function getOrCreateIndex(projects: ProjectCaseStudy[]): ProjectSearchIndex {
  let cached = searchIndexCache.get(projects);
  if (!cached) {
    cached = createProjectSearchIndex(projects);
    searchIndexCache.set(projects, cached);
  }
  return cached;
}

export function filterProjects(
  projects: ProjectCaseStudy[],
  category: ProjectCategory,
  searchQuery = '',
  precomputedIndex?: ProjectSearchIndex
): ProjectCaseStudy[] {
  const index = precomputedIndex ?? getOrCreateIndex(projects);
  const normalizedQuery = searchQuery.trim().toLowerCase();

  if (!normalizedQuery) {
    return (index.byCategory.get(category) ?? []).slice();
  }

  const queryTerms = tokenize(normalizedQuery);
  let candidateIds: Set<number> | null = null;

  // Intersect inverted token postings when exact tokens exist for O(k) filtering
  for (let q = 0; q < queryTerms.length; q += 1) {
    const term = queryTerms[q];
    let matches: Set<number> | null = index.tokenIndex.get(term) ?? null;

    // Prefix fallback when typing partial terms (e.g. "uni" -> "unity")
    if (!matches) {
      const prefixMatches = new Set<number>();
      for (const [token, posting] of index.tokenIndex) {
        if (token.includes(term)) {
          for (const id of posting) prefixMatches.add(id);
        }
      }
      matches = prefixMatches;
    }

    if (candidateIds === null) {
      candidateIds = new Set(matches);
    } else {
      for (const id of candidateIds) {
        if (!matches.has(id)) {
          candidateIds.delete(id);
        }
      }
    }

    if (candidateIds.size === 0) {
      return [];
    }
  }

  const matchedIds: number[] = [];
  if (candidateIds) {
    for (const id of candidateIds) {
      const project = index.projects[id];
      if (category === 'All' || project.category === category) {
        // Confirm full phrase order when multi-word spaces matter
        if (queryTerms.length <= 1 || index.haystacks[id].includes(normalizedQuery)) {
          matchedIds.push(id);
        }
      }
    }
  }

  // Fallback substring scan for punctuation queries (e.g. "c++")
  if (matchedIds.length === 0) {
    for (let i = 0; i < index.projects.length; i += 1) {
      const project = index.projects[i];
      if ((category === 'All' || project.category === category) && index.haystacks[i].includes(normalizedQuery)) {
        matchedIds.push(i);
      }
    }
  }

  if (matchedIds.length > 1) {
    matchedIds.sort((a, b) => a - b);
  }

  const result: ProjectCaseStudy[] = new Array(matchedIds.length);
  for (let i = 0; i < matchedIds.length; i += 1) {
    result[i] = index.projects[matchedIds[i]];
  }
  return result;
}

export function getCategoryCounts(
  projects: ProjectCaseStudy[]
): Record<ProjectCategory, number> {
  return { ...getOrCreateIndex(projects).counts };
}

export interface MajorityVoteResult {
  a: boolean;
  b: boolean;
  c: boolean;
  ab: boolean;
  bc: boolean;
  ac: boolean;
  activeCount: number;
  output: boolean;
  expression: string;
}

export function computeMajorityVote(a: boolean, b: boolean, c: boolean): MajorityVoteResult {
  const ab = a && b;
  const bc = b && c;
  const ac = a && c;
  const activeCount = (a ? 1 : 0) + (b ? 1 : 0) + (c ? 1 : 0);
  const output = ab || bc || ac;

  return {
    a,
    b,
    c,
    ab,
    bc,
    ac,
    activeCount,
    output,
    expression: 'Y = AB + BC + AC',
  };
}

export function getMajorityTruthTable(): MajorityVoteResult[] {
  const rows: MajorityVoteResult[] = [];
  for (let i = 0; i < 8; i += 1) {
    const a = Boolean((i >> 2) & 1);
    const b = Boolean((i >> 1) & 1);
    const c = Boolean(i & 1);
    rows.push(computeMajorityVote(a, b, c));
  }
  return rows;
}

export interface RunnerObstacle {
  id: number;
  lane: 0 | 1 | 2;
  z: number; // 0 = near player, 1 = far horizon
  kind: 'barrier' | 'orb';
}

export function resolveRunnerHit(
  playerLane: 0 | 1 | 2,
  obstacle: RunnerObstacle,
  hitWindowMin = -0.05,
  hitWindowMax = 0.08
): 'none' | 'orb' | 'barrier' {
  if (obstacle.lane !== playerLane) {
    return 'none';
  }
  if (obstacle.z >= hitWindowMin && obstacle.z <= hitWindowMax) {
    return obstacle.kind;
  }
  return 'none';
}

export interface ContactFormInput {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export interface ContactFormValidation {
  valid: boolean;
  errors: Partial<Record<keyof ContactFormInput, string>>;
}

export function validateContactForm(input: ContactFormInput): ContactFormValidation {
  const errors: Partial<Record<keyof ContactFormInput, string>> = {};

  const cleanName = input.name.trim();
  if (!cleanName) {
    errors.name = 'Please enter your name.';
  } else if (cleanName.length > 120) {
    errors.name = 'Please keep your name under 120 characters.';
  }

  const email = input.email.trim();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email) {
    errors.email = 'Please enter your email address.';
  } else if (email.length > 160 || !emailRegex.test(email)) {
    errors.email = 'Please enter a valid email address.';
  }

  const cleanSubject = input.subject.trim();
  if (!cleanSubject) {
    errors.subject = 'Please include a short subject.';
  } else if (cleanSubject.length > 180) {
    errors.subject = 'Please keep the subject under 180 characters.';
  }

  const cleanMessage = input.message.trim();
  if (cleanMessage.length < 10) {
    errors.message = 'Please write at least 10 characters in your message.';
  } else if (cleanMessage.length > 4000) {
    errors.message = 'Please keep your message under 4,000 characters.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function buildMailtoHref(recipientEmail: string, input: ContactFormInput): string {
  const params = new URLSearchParams({
    subject: input.subject.trim(),
    body: `Hi Muhammad,\n\n${input.message.trim()}\n\n— ${input.name.trim()} (${input.email.trim()})`,
  });
  return `mailto:${recipientEmail}?${params.toString()}`;
}

export function buildFormSubmitEndpoint(recipientEmail: string): string {
  return `https://formsubmit.co/ajax/${encodeURIComponent(recipientEmail.trim())}`;
}

export function buildContactEmailPayload(input: ContactFormInput): Record<string, string> {
  const name = input.name.trim();
  const email = input.email.trim();
  const subject = input.subject.trim();
  const message = input.message.trim();
  return {
    name,
    email,
    _replyto: email,
    _subject: `[Portfolio] ${subject}`,
    message,
    _template: 'table',
    _captcha: 'false',
  };
}

export type FormSubmitStatus = 'sent' | 'activation_required' | 'error';

export function parseFormSubmitResponse(
  httpOk: boolean,
  body: unknown
): { status: FormSubmitStatus; message: string } {
  const record = body && typeof body === 'object' ? (body as Record<string, unknown>) : null;
  const rawMessage = typeof record?.message === 'string' ? record.message.trim() : '';
  const successFlag = record?.success;
  const isSuccess = successFlag === true || successFlag === 'true';

  if (httpOk && isSuccess) {
    return {
      status: 'sent',
      message: rawMessage || 'Your message has been sent.',
    };
  }

  if (/activat/i.test(rawMessage)) {
    return {
      status: 'activation_required',
      message: rawMessage,
    };
  }

  return {
    status: 'error',
    message: rawMessage || 'Could not send your message automatically right now.',
  };
}

export function formatPhoneHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, '')}`;
}
