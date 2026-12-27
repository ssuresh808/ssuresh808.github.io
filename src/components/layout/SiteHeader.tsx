import Link from 'next/link';
import { Download, House } from 'lucide-react';
import { navItems } from '@/config/navigation';
import { MobileMenu } from './MobileMenu';
import { ThemeToggle } from './ThemeToggle';

interface Props {
  resumeHref: string;
  resumeDownloadName: string;
}

function NavLinks({ stacked = false }: { stacked?: boolean }) {
  return (
    <ul className={stacked ? 'flex flex-col gap-3' : 'flex gap-6'}>
      {navItems.map((item) => (
        <li key={item.href}>
          <Link href={item.href} className="text-sm font-medium text-ink hover:text-accent">
            {item.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function SiteHeader({ resumeHref, resumeDownloadName }: Props) {
  const resume = (
    <a
      href={resumeHref}
      download={resumeDownloadName}
      className="inline-flex items-center gap-1.5 rounded-button bg-accent px-3 py-1.5 text-sm font-medium text-on-accent hover:opacity-90"
    >
      <Download size={16} aria-hidden="true" />
      Résumé
    </a>
  );
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-bg/95 backdrop-blur">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <div className="mx-auto flex max-w-site items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-button border border-border bg-surface px-3 py-1.5 text-sm font-medium text-ink hover:border-accent"
        >
          <House size={16} aria-hidden="true" />
          Home
        </Link>
        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-6 sm:flex">
            <nav aria-label="Primary">
              <NavLinks />
            </nav>
            {resume}
          </div>
          <ThemeToggle />
          <MobileMenu label="Menu">
          <nav aria-label="Primary">
            <NavLinks stacked />
          </nav>
            <div className="mt-4">{resume}</div>
          </MobileMenu>
        </div>
      </div>
    </header>
  );
}
