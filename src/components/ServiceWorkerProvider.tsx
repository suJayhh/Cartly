'use client';

import { useEffect } from 'react';
import { useServiceWorker } from '@/hooks/useServiceWorker';
import { useInstallPrompt } from '@/hooks/useInstallPrompt';

export function ServiceWorkerProvider({ children }: { children: React.ReactNode }) {
  const { isSupported, updateAvailable, applyUpdate } = useServiceWorker();
  const { isInstalled, canInstall, deferredPrompt, dismissInstall } = useInstallPrompt();

  // Show update banner when new SW is available
  useEffect(() => {
    if (updateAvailable) {
      console.log('[App] New version available. Refresh to update.');
    }
  }, [updateAvailable]);

  return (
    <>
      {children}
      
      {/* Update available banner */}
      {updateAvailable && (
        <div className="fixed bottom-4 left-4 right-4 z-50 bg-green-600 text-white px-4 py-3 rounded-lg shadow-lg flex items-center justify-between">
          <span className="text-sm font-medium">New version available!</span>
          <button
            onClick={applyUpdate}
            className="px-4 py-1.5 bg-white text-green-600 rounded-md text-sm font-semibold hover:bg-green-50 transition-colors"
          >
            Update Now
          </button>
        </div>
      )}

      {/* Install app banner */}
      {!isInstalled && canInstall && (
        <div className="fixed bottom-4 left-4 right-4 z-50 bg-slate-900 text-white px-4 py-3 rounded-lg shadow-lg flex items-center justify-between">
          <div>
            <p className="text-sm font-medium">Install Cartly</p>
            <p className="text-xs text-slate-300">Add to home screen for a better experience</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={dismissInstall}
              className="px-3 py-1.5 text-sm text-slate-300 hover:text-white transition-colors"
            >
              Later
            </button>
            <button
              onClick={() => deferredPrompt?.prompt()}
              className="px-4 py-1.5 bg-green-500 text-white rounded-md text-sm font-semibold hover:bg-green-600 transition-colors"
            >
              Install
            </button>
          </div>
        </div>
      )}
    </>
  );
}
