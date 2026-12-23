import React, { useState } from 'react';
import { Download, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="flex items-center gap-1.5 border border-amber-400/50 bg-[#121723]/90 px-3 py-1.5 text-xs font-semibold tracking-wide text-amber-300 transition hover:border-amber-300 hover:bg-amber-500/20 whitespace-nowrap shrink-0"
      >
        <Download className="h-3.5 w-3.5" />
        Install App
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="flex items-center gap-1.5 border border-slate-500/60 bg-[#121723]/90 px-3 py-1.5 text-xs font-semibold tracking-wide text-slate-200 transition hover:border-amber-400 hover:text-amber-300 whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5" />
          Install on iOS
        </button>
        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
            <div className="relative w-full max-w-sm border border-amber-500/40 bg-[#111722] p-5 text-slate-100 shadow-2xl">
              <button
                type="button"
                aria-label="Close install instructions"
                onClick={() => setShowIOSGuide(false)}
                className="absolute right-3 top-3 p-1 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
              <h3 className="font-display text-2xl font-bold uppercase tracking-wide text-amber-400">
                Add to Home Screen
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                1. Tap the <strong>Share</strong> button in Safari.<br />
                2. Scroll down and select <strong>Add to Home Screen</strong>.<br />
                3. Launch <strong>Iron Crown</strong> full screen in landscape.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 w-full bg-amber-500 py-2 text-xs font-bold uppercase tracking-wider text-slate-950 hover:bg-amber-400"
              >
                Got It
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="pointer-events-none fixed bottom-3 left-1/2 z-50 -translate-x-1/2 border border-amber-500/50 bg-[#111722]/95 px-3 py-1 text-xs font-medium text-amber-300 shadow-lg whitespace-nowrap">
      Offline Mode — Playing from cached files
    </div>
  );
};
