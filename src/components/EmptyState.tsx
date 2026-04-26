'use client';

import Link from 'next/link';

interface EmptyStateProps {
  icon?: string;
  title: string;
  description: string;
  action?: {
    label: string;
    onClick?: () => void;
    href?: string;
  };
  illustration?: 'cart' | 'search' | 'success';
}

export function EmptyState({ icon = 'shopping_cart', title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-10 px-4 text-center animate-fadeIn">
      {/* Illustration area */}
      <div className="relative mb-5">
        {/* Subtle glow background */}
        <div className="absolute inset-0 w-24 h-24 rounded-full bg-gradient-to-br from-primary/10 to-primary-container/10 blur-xl scale-150 animate-pulse-slow" />
        <div className="relative w-20 h-20 rounded-full bg-gradient-to-br from-primary/20 to-primary-container/20 flex items-center justify-center border border-primary-container/30">
          <span className="material-symbols-outlined text-4xl text-primary-fixed">{icon}</span>
        </div>
      </div>

      <h3 className="text-base font-semibold text-white/90 mb-1.5">{title}</h3>
      <p className="text-sm text-white/50 max-w-xs leading-relaxed mb-5">{description}</p>

      {action && (
        action.href ? (
          <Link
            href={action.href}
            className="inline-flex items-center gap-2 custom-gradient-cta text-on-primary px-5 py-2.5 rounded-xl text-sm font-medium hover:opacity-90 active:scale-[0.97] transition-all min-h-[44px]"
          >
            {action.label === 'Start Scanning' && <span className="material-symbols-outlined text-lg">add</span>}
            {action.label}
          </Link>
        ) : (
          <button
            onClick={action.onClick}
            className="inline-flex items-center gap-2 custom-gradient-cta text-on-primary px-5 py-2.5 rounded-xl text-sm font-medium hover:opacity-90 active:scale-[0.97] transition-all min-h-[44px]"
          >
            {action.label === 'Start Scanning' && <span className="material-symbols-outlined text-lg">add</span>}
            {action.label}
          </button>
        )
      )}
    </div>
  );
}
