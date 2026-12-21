import localFont from 'next/font/local';

// Dialog portals render outside the font wrapper in _app.
export const cairo = localFont({
  src: '../public/fonts/Cairo.woff2',
  display: 'swap',
  variable: '--font-arabic',
});
