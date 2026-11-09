"use client";

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export default function PwaLifecycle() {
  const pathname = usePathname();
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);
  const [isOffline, setIsOffline] = useState(false);
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const [serviceWorkerReady, setServiceWorkerReady] = useState(false);
  const [serviceWorkerSupported, setServiceWorkerSupported] = useState(true);
  const [serviceWorkerError, setServiceWorkerError] = useState(false);
  const [isIosDevice, setIsIosDevice] = useState(false);
  const shouldReload = useRef(false);

  useEffect(() => {
    const updateOnlineStatus = () => setIsOffline(!navigator.onLine);
    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };

    updateOnlineStatus();
    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches ||
      ('standalone' in navigator && navigator.standalone === true);
    setIsIosDevice(isIos);
    setShowInstallGuide(!isStandalone);
    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);
    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);

    if ('serviceWorker' in navigator) {
      let registration: ServiceWorkerRegistration | undefined;

      const onControllerChange = () => {
        if (shouldReload.current) window.location.reload();
      };
      navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);

      navigator.serviceWorker.register('/sw.js')
        .then((result) => {
          registration = result;
          if (result.active) setServiceWorkerReady(true);
          if (result.waiting && navigator.serviceWorker.controller) {
            setWaitingWorker(result.waiting);
          }

          const watchWorker = (worker: ServiceWorker | null) => {
            worker?.addEventListener('statechange', () => {
              if (worker.state === 'activated') setServiceWorkerReady(true);
              if (worker.state === 'redundant' && !navigator.serviceWorker.controller) {
                setServiceWorkerError(true);
              }
            });
          };

          watchWorker(result.installing);
          result.addEventListener('updatefound', () => {
            const installingWorker = result.installing;
            watchWorker(installingWorker);
            installingWorker?.addEventListener('statechange', () => {
              if (
                installingWorker.state === 'installed' &&
                navigator.serviceWorker.controller &&
                result.waiting
              ) {
                setWaitingWorker(result.waiting);
              }
            });
          });
        })
        .catch((error: unknown) => {
          console.error('Service worker registration failed.', error);
          setServiceWorkerError(true);
        });

      const checkForUpdates = () => {
        if (document.visibilityState === 'visible') {
          registration?.update().catch((error: unknown) => {
            console.error('Service worker update check failed.', error);
          });
        }
      };

      document.addEventListener('visibilitychange', checkForUpdates);
      return () => {
        window.removeEventListener('online', updateOnlineStatus);
        window.removeEventListener('offline', updateOnlineStatus);
        window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
        navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
        document.removeEventListener('visibilitychange', checkForUpdates);
      };
    }

    setServiceWorkerSupported(false);
    return () => {
      window.removeEventListener('online', updateOnlineStatus);
      window.removeEventListener('offline', updateOnlineStatus);
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    };
  }, []);

  const installApp = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  const applyUpdate = () => {
    shouldReload.current = true;
    waitingWorker?.postMessage({ type: 'SKIP_WAITING' });
    setWaitingWorker(null);
  };

  const showInstallOptions = pathname === '/';
  if (
    !isOffline &&
    !waitingWorker &&
    (!showInstallOptions || (!installPrompt && !showInstallGuide))
  ) {
    return null;
  }

  return (
    <aside className="pwa-notice" aria-live="polite" aria-label="App status">
      {isOffline && (
        <p className="pwa-notice__message" role="status">
          You’re offline. Previously loaded pages and saved data are still available.
        </p>
      )}
      {!isOffline && waitingWorker && (
        <div className="pwa-notice__row">
          <p className="pwa-notice__message">A new version is ready.</p>
          <button className="pwa-notice__button" onClick={applyUpdate} type="button">
            Update
          </button>
        </div>
      )}
      {!isOffline && showInstallOptions && installPrompt && (
        <div className="pwa-notice__row">
          <p className="pwa-notice__message">Install The Black Bull on this device.</p>
          <button className="pwa-notice__button" onClick={installApp} type="button">
            Install
          </button>
        </div>
      )}
      {!isOffline && showInstallOptions && !installPrompt && showInstallGuide && (
        <p className="pwa-notice__message">
          {!serviceWorkerSupported
            ? 'Install and offline support require a secure HTTPS connection.'
            : serviceWorkerError
              ? 'Offline support could not start. Refresh while online to try again.'
            : serviceWorkerReady && isIosDevice
            ? 'Install The Black Bull: tap Share in Safari, then choose “Add to Home Screen”.'
            : serviceWorkerReady
              ? 'Install The Black Bull from your browser menu using “Install app” or “Add to Home Screen”.'
              : 'Preparing offline support…'}
        </p>
      )}
    </aside>
  );
}
