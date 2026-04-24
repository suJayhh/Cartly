'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useStore } from '@/store/useStore';
import { PiggyBank, Scan, Receipt } from 'lucide-react';

const tabs = [
  { href: '/', label: 'Savings', icon: PiggyBank, showBadge: false },
  { href: '/scan', label: 'Scan', icon: Scan, showBadge: false },
  { href: '/list', label: 'List', icon: Receipt, showBadge: true },
];

export default function Navigation() {
  const pathname = usePathname();
  const { shoppingList } = useStore();
  const cartItemCount = shoppingList.length;

  const isScanPage = pathname === '/scan';

  // Scan page navigation is dark/transparent
  if (isScanPage) {
    return (
      <nav className="bg-black/60 backdrop-blur-xl fixed bottom-0 left-0 w-full flex justify-around items-center px-4 pb-8 pt-4 z-50 rounded-t-3xl border-t border-white/10">
        {tabs.map(({ href, label, icon: Icon, showBadge }) => {
          const isActive = pathname === href || (href !== '/' && pathname.startsWith(href));
          
          if (isActive) {
            return (
              <Link
                key={href}
                href={href}
                className="flex flex-col items-center justify-center text-[#a3f69c] bg-white/5 rounded-2xl px-6 py-2"
              >
                <Icon className="mb-1 h-6 w-6" strokeWidth={2.5} />
                <span className="font-['Inter'] text-[10px] font-medium tracking-wide uppercase">{label}</span>
              </Link>
            );
          }
          
          return (
            <Link
              key={href}
              href={href}
              className="flex flex-col items-center justify-center text-white/60 px-6 py-2 hover:text-white transition-all relative"
            >
              <Icon className="mb-1 h-6 w-6" strokeWidth={2} />
              <span className="font-['Inter'] text-[10px] font-medium tracking-wide uppercase">{label}</span>
              {showBadge && cartItemCount > 0 && (
                <span className="absolute top-1 right-3 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white">
                  {cartItemCount > 99 ? '99+' : cartItemCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
    );
  }

  // Light theme for other pages
  return (
    <nav className="fixed bottom-0 left-0 w-full flex justify-around items-center px-4 pb-6 pt-3 bg-[#ffffff] dark:bg-slate-950 border-t border-slate-100 dark:border-slate-800 shadow-[0_-4px_24px_rgba(7,30,39,0.06)] z-50">
      {tabs.map(({ href, label, icon: Icon, showBadge }) => {
        const isActive = pathname === href || (href !== '/' && pathname.startsWith(href));
        
        if (isActive) {
          return (
            <Link
              key={href}
              href={href}
              className="flex flex-col items-center justify-center bg-[#a3f69c] dark:bg-green-900/40 text-[#00450d] dark:text-green-200 rounded-xl px-4 py-1 active:scale-90 transition-transform duration-200 relative"
            >
              <Icon className="mb-1 h-6 w-6" strokeWidth={2.5} />
              <span className="font-['Inter'] text-[11px] font-medium">{label}</span>
              {showBadge && cartItemCount > 0 && (
                <span className="absolute -top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white">
                  {cartItemCount > 99 ? '99+' : cartItemCount}
                </span>
              )}
            </Link>
          );
        }
        
        return (
          <Link
            key={href}
            href={href}
            className="flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 px-4 py-1 hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-90 transition-transform duration-200 relative"
          >
            <Icon className="mb-1 h-6 w-6" strokeWidth={2} />
            <span className="font-['Inter'] text-[11px] font-medium">{label}</span>
            {showBadge && cartItemCount > 0 && (
              <span className="absolute -top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white">
                {cartItemCount > 99 ? '99+' : cartItemCount}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
