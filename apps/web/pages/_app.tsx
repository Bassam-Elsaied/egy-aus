import type { AppProps } from 'next/app';
import localFont from 'next/font/local';
import { ToastProvider } from '@/components/ui/toast';
import { cairo } from '@/lib/fonts';
import '@/styles/globals.css';

const inter = localFont({
  src: '../public/fonts/Inter.woff2',
  display: 'swap',
  variable: '--font-latin',
  preload: false,
});

export default function App({ Component, pageProps }: AppProps) {
  return (
    <div className={`${cairo.variable} ${inter.variable} ${cairo.className} min-h-screen`}>
      <ToastProvider>
        <Component {...pageProps} />
      </ToastProvider>
    </div>
  );
}
