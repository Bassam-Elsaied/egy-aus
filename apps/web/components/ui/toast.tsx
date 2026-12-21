'use client';

import * as ToastPrimitive from '@radix-ui/react-toast';
import { createContext, ReactNode, useCallback, useContext, useMemo, useState } from 'react';

type ToastItem = { id: string; title: string; tone?: 'ok' | 'error' };

const ToastContext = createContext<{ push: (title: string, tone?: 'ok' | 'error') => void } | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const push = useCallback((title: string, tone: 'ok' | 'error' = 'ok') => {
    setItems((current) => [...current, { id: crypto.randomUUID(), title, tone }]);
  }, []);
  const value = useMemo(() => ({ push }), [push]);

  return (
    <ToastContext.Provider value={value}>
      <ToastPrimitive.Provider swipeDirection="left" duration={4000}>
        {children}
        {items.map((item) => (
          <ToastPrimitive.Root
            key={item.id}
            className={`rounded-2xl px-4 py-3 font-bold shadow-lg ${item.tone === 'error' ? 'bg-[#7a2e24] text-ivory' : 'bg-forest text-ivory'}`}
            onOpenChange={(open) => {
              if (!open) setItems((current) => current.filter((entry) => entry.id !== item.id));
            }}
          >
            <ToastPrimitive.Title>{item.title}</ToastPrimitive.Title>
          </ToastPrimitive.Root>
        ))}
        <ToastPrimitive.Viewport className="fixed bottom-4 left-4 z-[60] grid w-[min(360px,calc(100%-32px))] gap-2" />
      </ToastPrimitive.Provider>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const value = useContext(ToastContext);
  if (!value) throw new Error('ToastProvider missing');
  return value;
}
