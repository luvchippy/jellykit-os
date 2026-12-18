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

export const viewport: Viewport = { themeColor: '#1b3bd6' };

/** Applies the persisted theme before first paint. */
const themeScript = `(function(){try{var t=localStorage.getItem('jk-theme');if(!t){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}document.documentElement.dataset.theme=t;}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
