import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { cn } from '../../lib/cn';
import { ToastHost } from '../ui/ToastHost';
import { ToastContext, type ToastMessage } from '../ui/toastContext';
import { GlobalFooter } from './GlobalFooter';
import { Header } from './Header';

const TOAST_TTL_MS = 4500;

export function AppShell() {
  const location = useLocation();
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const timersRef = useRef<Map<string, number>>(new Map());

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timerId) => window.clearTimeout(timerId));
      timers.clear();
    };
  }, []);

  const dismissToast = useCallback((id: string) => {
    const existing = timersRef.current.get(id);
    if (existing !== undefined) {
      window.clearTimeout(existing);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const ttl = toast.durationMs ?? TOAST_TTL_MS;
      setToasts((prev) => [...prev.slice(-2), { ...toast, id }]);
      const timerId = window.setTimeout(() => {
        dismissToast(id);
      }, ttl);
      timersRef.current.set(id, timerId);
    },
    [dismissToast]
  );

  const toastContextValue = useMemo(
    () => ({ pushToast, dismissToast }),
    [pushToast, dismissToast]
  );

  const isCheckoutRoute = location.pathname === '/checkout';

  return (
    <ToastContext.Provider value={toastContextValue}>
      <div
        className={cn(
          'flex min-h-screen flex-col text-[#111111]',
          isCheckoutRoute ? 'bg-[#FAFAFA]' : 'bg-[#F7F5F0]'
        )}
      >
        <Header />
        <main className="flex-1">
          <Outlet />
        </main>
        <GlobalFooter className={isCheckoutRoute ? 'bg-[#FAFAFA]' : undefined} />
        <ToastHost toasts={toasts} onDismiss={dismissToast} />
      </div>
    </ToastContext.Provider>
  );
}
