import type { Metadata } from 'next';

const FALLBACK_SITE_URL = 'https://salud-c-lick.vercel.app';

export const SITE_NAME = 'SaludClick';
export const SITE_TITLE = 'SaludClick | Citas médicas y salud digital';
export const SITE_DESCRIPTION =
  'Encuentra médicos, agenda citas presenciales o teleconsultas y gestiona tu información de salud de forma fácil y segura.';
export const SITE_OG_IMAGE = '/opengraph-image';
export const SITE_OG_ALT = 'SaludClick, tu salud a un clic de distancia';

export function getSiteUrl(): URL {
  const configuredUrl = process.env.NEXT_PUBLIC_APP_URL;

  try {
    const url = new URL(configuredUrl || FALLBACK_SITE_URL);
    const isLocalUrl = ['localhost', '127.0.0.1'].includes(url.hostname);

    if (process.env.NODE_ENV === 'production' && isLocalUrl) {
      return new URL(FALLBACK_SITE_URL);
    }

    return url;
  } catch {
    return new URL(FALLBACK_SITE_URL);
  }
}

export function absoluteUrl(path = '/'): string {
  return new URL(path, getSiteUrl()).toString();
}

/**
 * Tarjeta de compartir con texto propio (por ejemplo el nombre y la
 * especialidad de un médico). Sin texto devuelve la tarjeta de marca.
 */
export function shareImageUrl({
  title,
  subtitle,
}: {
  title?: string;
  subtitle?: string;
} = {}): string {
  const params = new URLSearchParams();

  if (title) params.set('title', title);
  if (subtitle) params.set('subtitle', subtitle);

  const query = params.toString();
  return query ? `/og?${query}` : SITE_OG_IMAGE;
}

type PageMetadataOptions = {
  title: string;
  description: string;
  path: string;
  noIndex?: boolean;
  type?: 'website' | 'profile' | 'article';
  image?: { url: string; alt: string };
};

export function createPageMetadata({
  title,
  description,
  path,
  noIndex = false,
  type = 'website',
  image = { url: SITE_OG_IMAGE, alt: SITE_OG_ALT },
}: PageMetadataOptions): Metadata {
  const fullTitle = `${title} | ${SITE_NAME}`;

  return {
    title,
    description,
    alternates: {
      canonical: path,
    },
    openGraph: {
      type,
      url: path,
      locale: 'es_DO',
      siteName: SITE_NAME,
      title: fullTitle,
      description,
      images: [
        {
          url: image.url,
          width: 1200,
          height: 630,
          alt: image.alt,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description,
      images: [{ url: image.url, alt: image.alt }],
    },
    robots: noIndex
      ? {
          index: false,
          follow: false,
          noarchive: true,
        }
      : undefined,
  };
}
