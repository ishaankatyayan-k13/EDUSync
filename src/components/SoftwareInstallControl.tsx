import React, { useState } from 'react';
import { Download, Laptop, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface SoftwareInstallControlProps {
  variant?: 'sidebar' | 'header';
}

export const SoftwareInstallControl: React.FC<SoftwareInstallControlProps> = ({
  variant = 'header',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  // Hide install button once running inside installed standalone software / Electron
  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        setShowGuide(true);
      }
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      {variant === 'sidebar' ? (
        <button
          type="button"
          onClick={handleClick}
          className="w-full py-2 px-3 rounded-md bg-[#6B7F5B]/30 border border-[#6B7F5B]/50 text-xs font-medium text-[#F8F6EE] hover:bg-[#6B7F5B]/45 transition-colors flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Install Software</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#D9C9B2] bg-[#FDFCF8] text-xs font-medium text-[#2E3A2F] hover:bg-[#EFECE2] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 text-[#6B7F5B]" />
          <span>Install App</span>
        </button>
      )}

      {showGuide && (
        <div className="fixed inset-0 z-50 bg-[#2E3A2F]/55 flex items-center justify-center p-4 text-[#2E3A2F]">
          <div className="bg-[#FDFCF8] border border-[#D9C9B2] rounded-lg max-w-lg w-full p-6 space-y-5 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-mono text-[#6B7F5B]">STANDALONE SOFTWARE</p>
                <h3 className="font-editorial text-2xl font-semibold text-[#2E3A2F] mt-0.5">
                  Install EduSync on Your Device
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install instructions"
                className="p-1 text-[#5C665B] hover:text-[#2E3A2F] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-sm text-[#5C665B]">
              {isInstallable && (
                <div className="p-4 rounded-md bg-[#6B7F5B]/12 border border-[#6B7F5B]/35 space-y-2.5">
                  <p className="text-xs font-semibold text-[#2E3A2F]">
                    Instant Desktop / Mobile Software Installation Ready
                  </p>
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await install();
                      if (ok) setShowGuide(false);
                    }}
                    className="px-4 py-2 text-xs font-medium bg-[#2E3A2F] text-[#F8F6EE] rounded-md hover:bg-[#243025] transition-colors inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Install EduSync Software Now</span>
                  </button>
                </div>
              )}

              <div className="p-4 rounded-md bg-[#F8F6EE] border border-[#D9C9B2] space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#2E3A2F]">
                  <Laptop className="w-4 h-4 text-[#6B7F5B]" />
                  <span>Windows, macOS &amp; Chromebook (Standalone App Window)</span>
                </div>
                <ol className="list-decimal list-inside text-xs space-y-1 leading-relaxed">
                  <li>Open the EduSync link in Chrome or Microsoft Edge (full tab).</li>
                  <li>
                    Click the <strong>Install EduSync</strong> icon on the right side of the
                    address bar (or open Browser Menu → <em>Save and Share → Install EduSync</em>).
                  </li>
                  <li>
                    EduSync installs directly to your Desktop, Start Menu, or Applications Dock and
                    launches in its own window without browser toolbars.
                  </li>
                </ol>
              </div>

              <div className="p-4 rounded-md bg-[#F8F6EE] border border-[#D9C9B2] space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#2E3A2F]">
                  <Smartphone className="w-4 h-4 text-[#6B7F5B]" />
                  <span>
                    {isIOS ? 'iPhone & iPad (Safari)' : 'iPhone, iPad & Android Phones'}
                  </span>
                </div>
                <p className="text-xs leading-relaxed">
                  In Safari on iOS, tap <strong>Share</strong> →{' '}
                  <strong>Add to Home Screen</strong>. On Android Chrome, tap the menu →{' '}
                  <strong>Install app</strong>.
                </p>
              </div>

              <div className="p-4 rounded-md bg-[#F8F6EE] border border-[#D9C9B2] space-y-2">
                <div className="text-xs font-semibold text-[#2E3A2F]">
                  Native Windows (.exe) &amp; macOS (.dmg) Installer Included
                </div>
                <p className="text-xs leading-relaxed">
                  This project also includes pre-configured Electron desktop packaging files. After
                  downloading the project folder to a school computer with Node.js installed, run{' '}
                  <code className="font-mono text-[#2E3A2F] bg-[#EFECE2] px-1.5 py-0.5 rounded">
                    npm install --save-dev electron electron-builder
                  </code>{' '}
                  followed by{' '}
                  <code className="font-mono text-[#2E3A2F] bg-[#EFECE2] px-1.5 py-0.5 rounded">
                    npm run desktop:build
                  </code>{' '}
                  to compile an offline-capable `.exe` or `.dmg` installer.
                </p>
              </div>
            </div>

            <div className="pt-1 flex justify-end">
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="px-4 py-2 text-xs font-medium bg-[#2E3A2F] text-[#F8F6EE] rounded-md hover:bg-[#243025] cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-md bg-[#C96F4F] px-3.5 py-2 text-xs font-medium text-[#F8F6EE] shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline Mode — Showing cached software assets</span>
    </div>
  );
};
