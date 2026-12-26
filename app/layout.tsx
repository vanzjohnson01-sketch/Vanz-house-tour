import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import './globals.css'

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : 'http://localhost:3000')

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: 'Expedito House — 3D Tour, Photos & Videos',
  description:
    'Explore the full 3-level interactive 3D architectural recreation of Expedito House in Catalunan Grande, Davao City — plus the complete separated archive of 37 real house photos and 18 walkthrough video clips. Developed by Lizandro Mamusog.',
  icons: {
    icon: [
      { url: '/icon-light-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/icon-192x192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512x512.png', sizes: '512x512', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
    apple: [{ url: '/apple-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  openGraph: {
    title: 'Expedito House — 3D Tour, Photos & Videos',
    description:
      'Interactive 3-level 3D architectural tour, 37 real house photos, and 18 walkthrough video clips of Expedito House in Catalunan Grande, Davao City.',
    type: 'website',
    images: [
      {
        url: '/og-image.jpg',
        width: 959,
        height: 958,
        alt: 'Expedito House — 3D Tour, Photos & Videos',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Expedito House — 3D Tour, Photos & Videos',
    description:
      'Interactive 3-level 3D architectural tour, 37 real house photos, and 18 walkthrough video clips of Expedito House in Catalunan Grande, Davao City.',
    images: ['/og-image.jpg'],
  },
}

export const viewport: Viewport = {
  colorScheme: 'dark',
  themeColor: '#15120F',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter+Tight:ital,wght@0,100..900;1,100..900&family=Archivo:ital,wdth,wght@0,62..125,100..900;1,62..125,100..900&family=Playfair+Display:wght@600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased">
        {children}
        {process.env.VERCEL === '1' && <Analytics />}
      </body>
    </html>
  )
}
