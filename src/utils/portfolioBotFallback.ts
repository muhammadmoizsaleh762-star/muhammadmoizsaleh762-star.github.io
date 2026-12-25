import {
  ACHIEVEMENTS,
  EDUCATION,
  PROFILE,
  PROJECTS,
  SKILL_GROUPS,
} from '../data/portfolioData';

/**
 * Instant, grounded local portfolio reply generator used automatically when
 * the server-side /api/chat endpoint is unavailable (such as on static GitHub Pages).
 */
export function generateLocalPortfolioReply(rawQuestion: string): string {
  const q = rawQuestion.trim().toLowerCase();

  if (!q) {
    return "Ask me anything about Muhammad Moiz's projects, Unity 6 runner, tech stack, education, CV, or how to get in touch!";
  }

  // Greetings
  if (/^(hi|hello|hey|yo|salam|assalam|aoa|good\s+(morning|afternoon|evening))\b/.test(q) && q.length < 40) {
    return `Hi! I'm Moiz's portfolio guide. Ask me about his **6 interactive projects**, **tech stack**, **University of Sindh BSIT** background, or how to **contact him**.`;
  }

  // Specific projects first (highest precision)
  if (/runner|unity|endless|mixamo|orb|lane/.test(q)) {
    const p = PROJECTS.find((x) => x.id === 'endless-runner-unity6')!;
    return [
      `**${p.title}** (${p.year}, ${p.category})`,
      p.summary,
      `- **Stack:** ${p.stack.join(', ')}`,
      `- **Try it:** Click the first project card on this page to play the live 3-lane preview.`,
    ].join('\n');
  }

  if (/farmhouse|gathering|architect|three\s*fiber|r3f|orbit/.test(q)) {
    const p = PROJECTS.find((x) => x.id === 'gathering-farmhouse-3d')!;
    return [
      `**${p.title}** (${p.year}, ${p.category})`,
      p.summary,
      `- **Stack:** ${p.stack.join(', ')}`,
      `- **Deployment:** ${p.deployment}`,
      `- **Try it:** Open the project card to explore the interactive 3D orbit viewer.`,
    ].join('\n');
  }

  if (/qr[\s-]*order|qr\b|table\s*order|codespaces/.test(q)) {
    const p = PROJECTS.find((x) => x.id === 'qr-order-webapp')!;
    return [
      `**${p.title}** (${p.year}, ${p.category})`,
      p.summary,
      `- **Stack:** ${p.stack.join(', ')}`,
      `- **Deployment:** ${p.deployment}`,
    ].join('\n');
  }

  if (/apex|electronics|gadget|gear/.test(q)) {
    const p = PROJECTS.find((x) => x.id === 'apex-mobile-gear')!;
    return [
      `**${p.title}** (${p.year}, ${p.category})`,
      p.summary,
      `- **Stack:** ${p.stack.join(', ')}`,
    ].join('\n');
  }

  if (/northern|pakistan|travel|hunza|skardu|gilgit|attabad|itinerary/.test(q)) {
    const p = PROJECTS.find((x) => x.id === 'northern-pakistan-portal')!;
    return [
      `**${p.title}** (${p.year}, ${p.category})`,
      p.summary,
      `- **Stack:** ${p.stack.join(', ')}`,
    ].join('\n');
  }

  if (/logic|555|timer|laser|majority|circuit|breadboard|hardware|boolean|led/.test(q)) {
    const p = PROJECTS.find((x) => x.id === 'digital-logic-hardware')!;
    return [
      `**${p.title}** (${p.year}, ${p.category})`,
      p.summary,
      `- **Includes:** 3-Input Majority Voting Circuit (**Y = AB + BC + AC**), 555 Timer Flashing LED Circuit, and Laser Security System.`,
      `- **Try it:** Open the Hardware & Logic project card for the interactive truth-table simulator.`,
    ].join('\n');
  }

  // Contact / hire / CV / socials
  if (/contact|hire|email|mail|phone|call|linkedin|github|reach|intern|job|freelance|quote|price|cost|cv|resume|download/.test(q)) {
    return [
      `You can reach **${PROFILE.name}** directly:`,
      `- **Email:** ${PROFILE.email} (or use the **Send Email** form in the Contact section)`,
      `- **Phone:** ${PROFILE.phone}`,
      `- **LinkedIn & GitHub:** Click the icon links in the Hero, Contact, or Footer sections`,
      `- **CV:** Use **Download CV** or **Preview CV** right at the top or bottom of this page`,
    ].join('\n');
  }

  // Certifications & achievements
  if (/certif|google\s*ai|coursera|aspire|startup|fyp|blog|seo|fitness|achiev|award|milestone/.test(q)) {
    return [
      `**Certifications & Highlights:**`,
      ...ACHIEVEMENTS.map((a) => `- **${a.title}** (${a.issuer}, ${a.year}): ${a.description}`),
    ].join('\n');
  }

  // Education / university
  if (/education|university|sindh|bsit|degree|college|roll|study|course|semester|sal\b|jamshoro|mirpurkhas|where/.test(q)) {
    const current = EDUCATION[0];
    return [
      `Moiz is based in **${PROFILE.location}**.`,
      `- **${current.degree}** — ${current.institution} (${current.period}, ${current.meta})`,
      `- **Prior:** ${EDUCATION[1].degree} at ${EDUCATION[1].institution}`,
      `- **Languages spoken:** ${PROFILE.languagesSpoken.join(', ')}`,
    ].join('\n');
  }

  // Tech stack / skills
  if (/skill|stack|tech|language|framework|engine|tool|c\+\+|c#|javascript|html|css|sql|oracle|next\.?js|webgl|opengl|unity/.test(q)) {
    return [
      `**Moiz's Technical Stack:**`,
      ...SKILL_GROUPS.map((g) => `- **${g.title}:** ${g.items.join(', ')}`),
    ].join('\n');
  }

  // All projects overview
  if (/project|work|built|portfolio|demo|app|game|showcase|3d/.test(q)) {
    return [
      `Moiz has shipped **${PROJECTS.length} interactive projects** across 3D, web, and hardware:`,
      ...PROJECTS.map((p) => `- **${p.title}** (${p.category}, ${p.year}) — ${p.tagline}`),
      `Click any project card to explore its breakdown and live demo!`,
    ].join('\n');
  }

  // About / intro
  if (/\b(who\s+(is|are)|about\s+(moiz|him|yourself|you)|tell\s+me\s+about\s+(moiz|him)|bio|intro(duce)?|background)\b/.test(q)) {
    return `${PROFILE.summary} ${PROFILE.subSummary}`;
  }

  // Graceful fallback for unknown / off-topic prompts
  return [
    `I'm focused on **Muhammad Moiz's portfolio**. You can ask me about:`,
    `- His **projects** (Unity 6 Runner, The Gathering Farmhouse, QR-ORDER, Digital Logic)`,
    `- His **tech stack**, **BSIT education**, or **Google AI certification**`,
    `- How to **download his CV** or **contact him** (${PROFILE.email})`,
  ].join('\n');
}

export function shouldUseStaticBotFallback(status: number, contentType: string): boolean {
  if (status === 404 || status === 405 || status === 501 || status === 503) {
    return true;
  }
  if (contentType.includes('text/html')) {
    return true;
  }
  return false;
}
