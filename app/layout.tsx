import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'jellykit-os — 548 browser tools, nothing uploaded',
  description:
    'An open, self-hostable rebuild of jellykit.site: 548 tools for images, PDFs, data, code and files. Every tool runs locally in your browser.',
  applicationName: 'jellykit-os',
  manifest: '/manifest.webmanifest',
  icons: [{ url: '/icon.svg', type: 'image/svg+xml' }],
};

export const viewport: Viewport = { themeColor: '#f3f0eb' };

/** Applies the persisted theme before first paint. */
const themeScript = `(function(){try{var t=localStorage.getItem('jk-theme');if(!t){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}document.documentElement.dataset.theme=t;}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="" />
        <link rel="stylesheet" href="/fonts/smiley/package/font.css" />
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/cn-fontsource-lxgw-wen-kai-screen@1.0.6/font.css" />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
