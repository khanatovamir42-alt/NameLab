import { useState } from 'react';
import { Check, Copy, Menu, X } from 'lucide-react';
import type { AppRoute } from '../types/tag';
import { MagneticButton } from './MagneticButton';

interface HeaderProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onCopyCode: () => void;
  copied: boolean;
}

const NAV_ITEMS: { id: AppRoute; label: string }[] = [
  { id: 'customise', label: 'Customise' },
  { id: 'presets', label: 'Presets' },
  { id: 'how-it-works', label: 'How It Works' },
];

export function Header({ activeRoute, onNavigate, onCopyCode, copied }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNav = (route: AppRoute) => {
    onNavigate(route);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-[#F4F4F2]/94 backdrop-blur-md border-b border-[#E2E2DC]">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Brand mark + wordmark */}
        <a
          href="#/customise"
          onClick={(e) => {
            e.preventDefault();
            handleNav('customise');
          }}
          className="inline-flex items-center gap-2.5 text-lg font-bold tracking-[-0.025em] text-[#141416] whitespace-nowrap shrink-0"
        >
          <img
            src="/assets/aistudio/_______________________________-_______48c90ce2.png"
            alt="NameLab logo"
            className="w-7 h-7 sm:w-8 sm:h-8 object-contain mix-blend-multiply shrink-0"
          />
          <span>NameLab</span>
        </a>

        {/* Zone 2: Customer-facing navigation links only */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#52525B]"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeRoute === item.id;
            return (
              <a
                key={item.id}
                href={`#/${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleNav(item.id);
                }}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors ${
                  isActive ? 'text-[#141416]' : 'text-[#52525B] hover:text-[#141416]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[19px] h-[2px] bg-[#141416]"
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Single primary magnetic action */}
        <div className="flex items-center gap-2 shrink-0">
          <MagneticButton
            variant="primary"
            size="sm"
            onClick={onCopyCode}
            strength={0.24}
            ariaLabel="Copy NameLab design code to clipboard"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy Code'}</span>
          </MagneticButton>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-md border border-[#DCDCD6] bg-white text-[#141416]"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[#E2E2DC] bg-[#F4F4F2] px-4 py-2 flex flex-col"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeRoute === item.id;
            return (
              <a
                key={item.id}
                href={`#/${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  handleNav(item.id);
                }}
                className={`py-3 text-sm font-medium border-b border-[#E6E6E0] last:border-b-0 ${
                  isActive ? 'text-[#141416]' : 'text-[#52525B]'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>
      )}
    </header>
  );
}
