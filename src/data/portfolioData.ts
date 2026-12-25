export type ProjectCategory = 'All' | '3D & Games' | 'Web Apps' | 'Hardware & Logic';

export interface ProjectCaseStudy {
  id: string;
  title: string;
  category: Exclude<ProjectCategory, 'All'>;
  year: string;
  role: string;
  deployment: string;
  tagline: string;
  summary: string;
  stack: string[];
  featured: boolean;
  demoType: 'runner' | 'farmhouse' | 'qr-order' | 'apex' | 'travel' | 'logic';
  liveUrl?: string;
  repoUrl?: string;
  overview: {
    context: string;
    challenge: string;
    solution: string;
  };
  architecture: {
    components: { name: string; detail: string }[];
    highlights: string[];
  };
  metrics: { label: string; value: string }[];
}

export const PROFILE = {
  name: 'Muhammad Moiz',
  shortName: 'M. Moiz',
  location: 'Mirpurkhas / Jamshoro, Pakistan',
  phone: '+92 317 1312886',
  email: 'muhammadmoiz.saleh762@gmail.com',
  linkedinUrl: 'https://www.linkedin.com/in/muhammad-moiz-3b5604356/',
  githubUrl: 'https://github.com/muhammadmoizsaleh762-star',
  cvUrl: '/assets/aistudio/Muhammad_Moiz_-_CV_92033068.pdf',
  // Converted from uploaded IMG_0050_056682f7.heic for cross-browser JPEG compatibility
  avatarUrl: '/assets/aistudio/muhammad_moiz_portrait.jpg',
  headline: 'Designing interactive 3D worlds, web systems, and hardware logic.',
  roleLine: 'BSIT Student · 3D & Web Developer',
  summary:
    'Second-year Bachelor of Science in Information Technology (BSIT) student at the University of Sindh with hands-on experience in web development, 3D game programming, and interactive web applications. Proficient in C++, HTML5, CSS3, React Three Fiber, Next.js, and Unity 6, with a strong foundation in data structures, databases, and computer graphics.',
  subSummary:
    'Proven ability to design, build, and deploy full-stack and 3D software prototypes independently.',
  languagesSpoken: ['English', 'Urdu', 'Sindhi'],
};

export const HIGHLIGHTS = [
  { label: 'Education', value: 'BSIT, 2025 – Present' },
  { label: 'Primary Focus', value: '3D Web · Unity 6 · Web Apps' },
  { label: 'Projects Shipped', value: '6 Interactive Builds' },
  { label: 'Credential', value: 'Google AI Cert (2026)' },
];

export const SKILL_GROUPS = [
  {
    title: 'Languages',
    items: ['C++', 'HTML5', 'CSS3', 'JavaScript', 'SQL'],
  },
  {
    title: 'Frameworks & Engines',
    items: ['Unity 6', 'React Three Fiber', 'Next.js', 'OpenGL / FreeGLUT', 'WebGL'],
  },
  {
    title: 'AI & Productivity',
    items: [
      'Prompt Engineering',
      'AI-Assisted Development',
      'AI Brainstorming & Workflow Planning',
    ],
  },
  {
    title: 'Tools & Platforms',
    items: [
      'Oracle Database 11g Express Edition',
      'Cisco Packet Tracer',
      'Dev-C++',
      'GitHub Codespaces',
      'Vercel',
      'Netlify',
      'PythonAnywhere',
      'Blogger CMS',
    ],
  },
];

export const PROJECTS: ProjectCaseStudy[] = [
  {
    id: 'endless-runner-unity6',
    title: '3D Endless Runner Game',
    category: '3D & Games',
    year: '2026',
    role: 'Sole Game Programmer',
    deployment: 'Desktop & WebGL via Netlify',
    tagline: '3-lane gliding mechanics, Mixamo animations, collectible power-up orbs, and procedural synth audio.',
    summary:
      'Built in Unity 6 with responsive lane switching, rigged character animation states, escalating obstacle pacing, and real-time procedural audio compiled for both desktop and WebGL browser play.',
    stack: ['Unity 6', 'C#', 'Mixamo', 'WebGL', 'Procedural Audio', 'Netlify'],
    featured: true,
    demoType: 'runner',
    liveUrl: 'https://endless-runner3d.netlify.app/',
    overview: {
      context:
        'An independently developed 3D endless runner built in Unity 6 to explore responsive character control, real-time animation blending, and cross-platform WebGL optimization.',
      challenge:
        'Maintaining crisp 3-lane gliding input feel and smooth frame pacing inside a browser WebGL bundle while coordinating obstacle spawns, orb pickups, and collision recovery.',
      solution:
        'Engineered deterministic lane interpolation with Mixamo animation state transitions, pooled obstacle tracks, collectible power-up orbs, and lightweight procedural synth sound effects instead of heavy audio files.',
    },
    architecture: {
      components: [
        {
          name: '3-Lane Glide Controller',
          detail: 'Smooth horizontal easing between discrete lane coordinates with instant directional override.',
        },
        {
          name: 'Mixamo Animation Pipeline',
          detail: 'Rigged humanoid character controller blending run, strafe glide, and pickup reaction triggers.',
        },
        {
          name: 'Procedural Synth Audio',
          detail: 'Generated harmonic feedback tones for orb pickups and collision cues without bulky WAV assets.',
        },
        {
          name: 'Dual Build Pipeline',
          detail: 'Targeted desktop executables alongside compressed WebGL builds deployed directly on Netlify.',
        },
      ],
      highlights: [
        '3-lane gliding mechanics with responsive keyboard and touch handling',
        'Collectible power-up orbs driving score streaks',
        'Deployed playable WebGL build directly in the browser via Netlify',
      ],
    },
    metrics: [
      { label: 'Engine', value: 'Unity 6' },
      { label: 'Movement', value: '3-Lane Glide' },
      { label: 'Targets', value: 'Desktop + WebGL' },
    ],
  },
  {
    id: 'gathering-farmhouse-3d',
    title: 'The Gathering Farmhouse',
    category: '3D & Games',
    year: '2026',
    role: '3D Web Developer',
    deployment: 'Vercel & Netlify',
    tagline: 'Interactive 3D architectural web prototype engineered with React Three Fiber and Next.js.',
    summary:
      'An architectural visualization web application allowing visitors to inspect spatial massing, courtyard orientation, lighting moods, and structural layouts directly inside the browser.',
    stack: ['React Three Fiber', 'Next.js', 'WebGL', 'Vercel', 'Netlify'],
    featured: true,
    demoType: 'farmhouse',
    liveUrl: 'https://the-gathering-farmhouse.netlify.app',
    overview: {
      context:
        'A browser-native architectural showcase designed so stakeholders can explore farmhouse spatial proportions and exterior volumes interactively without installing desktop CAD tools.',
      challenge:
        'Delivering expressive architectural geometry, clean camera orbiting, and crisp daylight/dusk lighting while keeping initial page load fast across desktop and mobile devices.',
      solution:
        'Combined modular Next.js routing with React Three Fiber declarative scene composition, enabling smooth interactive viewing modes and deployment redundancy across Vercel and Netlify.',
    },
    architecture: {
      components: [
        {
          name: 'Scene Graph Composition',
          detail: 'Declarative React Three Fiber hierarchy grouping pavilion wings, roof overhangs, veranda, and courtyard pool.',
        },
        {
          name: 'Interactive Orbit Camera',
          detail: 'Constrained elevation and azimuth drag controls preventing clipping below the ground plane.',
        },
        {
          name: 'Lighting & View Modes',
          detail: 'Switchable daylight, dusk, and structural wireframe inspections for fast design review.',
        },
        {
          name: 'Dual Cloud Hosting',
          detail: 'Production deployments maintained across both Vercel and Netlify for shareable preview links.',
        },
      ],
      highlights: [
        'Real-time interactive 3D architectural visualization in the browser',
        'Responsive camera interaction tuned for mouse drag and touch',
        'Deployed live prototypes via Vercel and Netlify',
      ],
    },
    metrics: [
      { label: '3D Stack', value: 'R3F + WebGL' },
      { label: 'Framework', value: 'Next.js' },
      { label: 'Hosting', value: 'Vercel & Netlify' },
    ],
  },
  {
    id: 'qr-order-webapp',
    title: 'QR-ORDER Web Application',
    category: 'Web Apps',
    year: '2026',
    role: 'Web Developer & DevOps Setup',
    deployment: 'GitHub Codespaces Cloud',
    tagline: 'Cloud-hosted, version-controlled web ordering system designed around table QR workflows.',
    summary:
      'Configured cloud development environments, repository workflows, and web-based ordering flows enabling diners to browse a digital menu, build an order by table number, and submit seamlessly.',
    stack: ['GitHub Codespaces', 'Cloud Hosting', 'HTML5', 'CSS3', 'JavaScript'],
    featured: false,
    demoType: 'qr-order',
    liveUrl: 'https://mirchi360-qr-code.netlify.app/',
    repoUrl: 'https://github.com/muhammadmoizsaleh762-star/QR-ORDER',
    overview: {
      context:
        'A practical web-based ordering prototype reducing manual menu wait times by turning every table into a direct digital ordering entrypoint.',
      challenge:
        'Establishing a reproducible cloud-hosted development workflow so changes to the ordering application stay cleanly versioned and immediately previewable.',
      solution:
        'Configured cloud hosting and version-controlled Git repositories directly in GitHub Codespaces, structuring the web app cleanly around table QR selection and real-time cart totals.',
    },
    architecture: {
      components: [
        {
          name: 'Cloud Environment',
          detail: 'GitHub Codespaces configuration enabling consistent zero-local-setup builds and live previews.',
        },
        {
          name: 'Version Control Workflow',
          detail: 'Structured branch and commit discipline tracking UI updates and ordering features.',
        },
        {
          name: 'Table-Bound Order Flow',
          detail: 'Interactive cart state tracking table identifiers, item counts, and itemized totals.',
        },
      ],
      highlights: [
        'Configured cloud hosting and version-controlled repos in GitHub Codespaces',
        'Streamlined menu-to-order flow suitable for mobile QR scanning',
        'Clear state management for item quantities and order confirmation',
      ],
    },
    metrics: [
      { label: 'Environment', value: 'Codespaces' },
      { label: 'Workflow', value: 'Git Versioned' },
      { label: 'Focus', value: 'Web Ordering' },
    ],
  },
  {
    id: 'apex-mobile-gear',
    title: 'Apex Mobile & Gear',
    category: 'Web Apps',
    year: '2025',
    role: 'Frontend Designer & Developer',
    deployment: 'Multi-Page Static Web',
    tagline: 'Responsive multi-page electronics showcase featuring clean catalog grids and device-adaptive layouts.',
    summary:
      'A multi-page HTML5 and CSS3 storefront prototype presenting smartphones, audio accessories, and everyday tech gear with fluid responsive grids across mobile, tablet, and desktop screens.',
    stack: ['HTML5', 'CSS3', 'Responsive Design', 'Multi-Page UX'],
    featured: false,
    demoType: 'apex',
    liveUrl: 'https://apex-mobile-gear.netlify.app',
    overview: {
      context:
        'Part of a series of multi-page responsive web prototypes created to sharpen semantic markup, layout rhythm, and cross-viewport typography without heavy framework overhead.',
      challenge:
        'Keeping product photography placeholders, pricing hierarchies, and category navigation crisp and balanced across narrow mobile screens and wide desktop monitors.',
      solution:
        'Authored modular CSS grid and flexbox templates across dedicated category and detail pages with consistent spacing tokens and accessible contrast.',
    },
    architecture: {
      components: [
        {
          name: 'Semantic Page Hierarchy',
          detail: 'Clear separation between landing showcase, category listings, and product specification views.',
        },
        {
          name: 'Fluid Responsive Grid',
          detail: 'Media-query driven column transitions from 1-column mobile cards to balanced desktop layouts.',
        },
        {
          name: 'Component Consistency',
          detail: 'Shared header, footer, and card styling rules written in clean vanilla CSS3.',
        },
      ],
      highlights: [
        'Responsive multi-page HTML5/CSS3 electronics catalog',
        'Adapts smoothly across mobile, tablet, and desktop viewports',
        'Clean typographic presentation of product specs and accessories',
      ],
    },
    metrics: [
      { label: 'Markup', value: 'HTML5 + CSS3' },
      { label: 'Layout', value: 'Multi-Page' },
      { label: 'Viewports', value: 'Mobile to Desktop' },
    ],
  },
  {
    id: 'northern-pakistan-portal',
    title: 'Northern Pakistan Travel Portal',
    category: 'Web Apps',
    year: '2025',
    role: 'Web Designer & Developer',
    deployment: 'Multi-Page Static Web',
    tagline: 'Structured multi-page travel itinerary portal covering Pakistan’s iconic northern valleys and routes.',
    summary:
      'An editorial travel planning prototype organizing multi-day routes across Gilgit, Hunza, Attabad Lake, and Skardu into clear regional chapters, stop durations, and scenic highlights.',
    stack: ['HTML5', 'CSS3', 'Information Architecture', 'Responsive Web'],
    featured: false,
    demoType: 'travel',
    overview: {
      context:
        'Built to present rich regional travel itineraries in a calm, scannable multi-page layout inspired by editorial trip planners.',
      challenge:
        'Making multi-day mountain transit schedules, altitudes, and stopover tips digestible on both desktop planners and mobile travelers.',
      solution:
        'Organized destinations by route sequence with consistent day cards, elevation context, and clear cross-page navigation.',
    },
    architecture: {
      components: [
        {
          name: 'Regional Route Index',
          detail: 'Connected destination pages linking Gilgit, Hunza Valley, Attabad Lake, and Skardu.',
        },
        {
          name: 'Day-by-Day Itinerary Blocks',
          detail: 'Structured pacing separating drive times, highlights, and recommended stays.',
        },
        {
          name: 'Mobile-First Readability',
          detail: 'Comfortable line measures and clear visual hierarchy for travelers checking plans on phones.',
        },
      ],
      highlights: [
        'Multi-page itinerary architecture written in semantic HTML5 & CSS3',
        'Clear route progression and elevation overview',
        'Built as part of the Multi-Page Web & Digital Logic Prototypes suite',
      ],
    },
    metrics: [
      { label: 'Format', value: 'Itinerary Portal' },
      { label: 'Stack', value: 'HTML5 + CSS3' },
      { label: 'Regions', value: '4 Key Stops' },
    ],
  },
  {
    id: 'digital-logic-hardware',
    title: 'Digital Logic & Hardware Prototypes',
    category: 'Hardware & Logic',
    year: '2025',
    role: 'Circuit Designer & Builder',
    deployment: 'Physical Breadboard & Lab',
    tagline: '3-Input Majority Voting Circuit, 555 Timer Flashing LED Circuit, and Laser Security System.',
    summary:
      'Hands-on digital logic and electronics mini-projects translating Boolean algebra, timing oscillators, and optical sensor triggers into working lab circuits.',
    stack: ['Digital Logic Design', 'Boolean Algebra', '555 Timer IC', 'Laser Sensor', 'Hardware Prototyping'],
    featured: true,
    demoType: 'logic',
    overview: {
      context:
        'Developed alongside university coursework in Digital Logic & Design to bridge theoretical truth tables with tangible breadboard hardware behavior.',
      challenge:
        'Ensuring clean logical gate wiring, stable 555 timer oscillation duty cycles, and reliable threshold triggering on the optical laser security beam.',
      solution:
        'Derived minimized Boolean expressions via truth tables before assembling three distinct prototypes: the 3-Input Majority Voting Circuit, 555 Timer Flashing LED Circuit, and Laser Security System.',
    },
    architecture: {
      components: [
        {
          name: '3-Input Majority Voting Circuit',
          detail: 'Evaluates Y = AB + BC + AC so the output goes HIGH whenever two or more of the three inputs are active.',
        },
        {
          name: '555 Timer Flashing LED Circuit',
          detail: 'Astable multivibrator topology driving predictable square-wave pulses controlled by RC timing values.',
        },
        {
          name: 'Laser Security System',
          detail: 'Optical beam-break detector triggering an alert output immediately when the laser path is interrupted.',
        },
      ],
      highlights: [
        '3-Input Majority Voting Circuit verified across all 8 truth-table states',
        '555 Timer Flashing LED Circuit with tunable pulse rate',
        'Laser Security System prototype for optical perimeter detection',
      ],
    },
    metrics: [
      { label: 'Prototypes', value: '3 Circuits' },
      { label: 'Logic Form', value: 'AB + BC + AC' },
      { label: 'Core IC', value: '555 Timer' },
    ],
  },
];

export const EDUCATION = [
  {
    degree: 'Bachelor of Science in Information Technology (BSIT)',
    institution: 'Faculty of Engineering and Technology (FET), University of Sindh, Jamshoro',
    period: '2025 – Present',
    meta: 'Roll No: 2K25/IT/95',
    details:
      'Relevant Coursework: Data Structures & Algorithms, Database Systems (SQL / Oracle 11g Express), Computer Graphics & Game Development, Computer Networks, Software Engineering, Digital Logic & Design, Multivariable Calculus.',
  },
  {
    degree: 'Higher Secondary Education (1st Year / Intermediate)',
    institution: 'S.A.L. College, Mirpurkhas',
    period: 'Prior Education',
    meta: 'Mirpurkhas, Sindh',
    details: 'Pre-university foundation supporting undergraduate study in engineering and computing.',
  },
];

export const ACHIEVEMENTS = [
  {
    title: 'Google AI Professional Certificate',
    issuer: 'Coursera',
    year: '2026',
    description:
      'Completed certification covering practical AI workflows, including AI for Brainstorming and Planning.',
  },
  {
    title: 'ASPIRE Pakistan “My FYP My Startup” Program',
    issuer: 'ASPIRE Pakistan',
    year: 'Accepted Applicant',
    description:
      'Accepted into the startup readiness program utilizing AI-assisted startup evaluation tools.',
  },
  {
    title: 'Independent Health & Fitness Content Publisher',
    issuer: 'Blogger CMS · SEO Publishing',
    year: 'Ongoing',
    description:
      'Authored and managed SEO-optimized articles covering health, nutrition, and fitness topics.',
  },
];
