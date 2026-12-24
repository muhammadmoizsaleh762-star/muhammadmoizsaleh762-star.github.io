import { Mail } from 'lucide-react';
import { PROFILE } from '../data/portfolioData';

interface SocialIconLinksProps {
  size?: 'sm' | 'md';
  className?: string;
}

function LinkedInLogo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 1 1 0-4.124 2.062 2.062 0 0 1 0 4.124zM7.119 20.452H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </svg>
  );
}

function GitHubLogo({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}

const ITEMS = [
  {
    key: 'email',
    label: 'Email',
    ariaLabel: `Send email to ${PROFILE.name}`,
    href: `mailto:${PROFILE.email}`,
    external: false,
    hoverClass:
      'hover:border-[#E11D48] hover:text-[#E11D48] dark:hover:border-[#FB7185] dark:hover:text-[#FB7185]',
  },
  {
    key: 'linkedin',
    label: 'LinkedIn',
    ariaLabel: `${PROFILE.name} on LinkedIn`,
    href: PROFILE.linkedinUrl,
    external: true,
    hoverClass:
      'hover:border-[#2563EB] hover:text-[#2563EB] dark:hover:border-[#38BDF8] dark:hover:text-[#38BDF8]',
  },
  {
    key: 'github',
    label: 'GitHub',
    ariaLabel: `${PROFILE.name} on GitHub`,
    href: PROFILE.githubUrl,
    external: true,
    hoverClass:
      'hover:border-[#111120] hover:text-[#111120] dark:hover:border-[#F4F4F8] dark:hover:text-[#F4F4F8]',
  },
] as const;

export function SocialIconLinks({ size = 'md', className = '' }: SocialIconLinksProps) {
  const btnSize = size === 'sm' ? 'h-9 w-9 rounded-lg' : 'h-10 w-10 rounded-xl';
  const iconSize = size === 'sm' ? 'h-4 w-4' : 'h-[18px] w-[18px]';

  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      {ITEMS.map((item) => (
        <a
          key={item.key}
          href={item.href}
          target={item.external ? '_blank' : undefined}
          rel={item.external ? 'noopener noreferrer' : undefined}
          aria-label={item.ariaLabel}
          title={item.label}
          className={`inline-flex ${btnSize} items-center justify-center border border-[#E2E2F0] bg-white/85 text-[#55556D] shadow-xs backdrop-blur-sm transition-[transform,color,border-color,background-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8] dark:border-white/[0.1] dark:bg-[#11111B]/85 dark:text-[#9494AC] ${item.hoverClass}`}
        >
          {item.key === 'email' && <Mail className={iconSize} aria-hidden="true" />}
          {item.key === 'linkedin' && <LinkedInLogo className={iconSize} />}
          {item.key === 'github' && <GitHubLogo className={iconSize} />}
        </a>
      ))}
    </div>
  );
}
