import "./globals.css";
import AuthModal from "@/components/auth/AuthModal";
import Analytics from "@/components/common/Analytics";

export const metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://praso.in'),
  title: {
    default: "Praso — Real Food. Pure Love. | Fresh Dog Food India",
    template: "%s | Praso",
  },
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/images/praso_logo.png', type: 'image/png' },
    ],
    shortcut: '/favicon.ico',
    apple: [
      { url: '/images/praso_logo.png', sizes: '180x180', type: 'image/png' },
    ],
  },
  description:
    "Fresh, ready-to-eat dog food made with real, human-grade ingredients. No fillers, no preservatives — just honest nutrition for your dog. Shop Praso.",
  keywords: [
    "dog food",
    "fresh dog food",
    "pet food india",
    "natural dog food",
    "praso",
    "ready to eat dog food",
    "human grade dog food",
  ],
  authors: [{ name: "Praso" }],
  creator: "Praso",
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: "Praso",
    title: "Praso — Real Food. Pure Love.",
    description:
      "Fresh, ready-to-eat dog food made with real, human-grade ingredients.",
    images: [{ url: '/images/carousel_1.png', width: 1200, height: 675, alt: 'Praso fresh dog food' }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Praso — Real Food. Pure Love.",
    description: "Fresh, ready-to-eat dog food made with real, human-grade ingredients.",
    images: ['/images/carousel_1.png'],
  },
  alternates: { canonical: '/' },
  robots: {
    index: true,
    follow: true,
  },
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': 'https://praso.in/#organization',
      'name': 'Praso',
      'alternateName': ['Praso Fresh Dog Food', 'Praso India'],
      'url': 'https://praso.in',
      'logo': {
        '@type': 'ImageObject',
        'url': 'https://praso.in/images/praso_logo.png',
        'caption': 'Praso Logo',
      },
      'description': 'Fresh, ready-to-eat cooked dog food made with real human-grade ingredients in India.',
      'telephone': '+91-8076400762',
      'email': 'support.praso@gmail.com',
      'sameAs': [
        'https://instagram.com/praso.in',
        'https://facebook.com/praso.in',
      ],
      'contactPoint': {
        '@type': 'ContactPoint',
        'telephone': '+91-8076400762',
        'contactType': 'customer support',
        'areaServed': 'IN',
        'availableLanguage': ['English', 'Hindi'],
      },
    },
    {
      '@type': 'WebSite',
      '@id': 'https://praso.in/#website',
      'url': 'https://praso.in',
      'name': 'Praso',
      'publisher': {
        '@id': 'https://praso.in/#organization',
      },
      'potentialAction': {
        '@type': 'SearchAction',
        'target': 'https://praso.in/shop?search={search_term_string}',
        'query-input': 'required name=search_term_string',
      },
    },
  ],
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="h-full font-sans" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="min-h-full flex flex-col antialiased font-sans" suppressHydrationWarning>
        <Analytics />
        {children}
        <AuthModal />
      </body>
    </html>
  );
}
