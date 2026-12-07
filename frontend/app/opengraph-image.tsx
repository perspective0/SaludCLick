import { headers } from 'next/headers';
import { ImageResponse } from 'next/og';
import { SHARE_CARD_SIZE, ShareCard, type ShareCardBrand } from '@/components/ShareCard';
import { SITE_OG_ALT } from '@/lib/seo';

export const runtime = 'edge';
export const alt = SITE_OG_ALT;
export const size = SHARE_CARD_SIZE;
export const contentType = 'image/png';

async function getRequestOrigin() {
  const requestHeaders = await headers();
  const host =
    requestHeaders.get('x-forwarded-host') ||
    requestHeaders.get('host') ||
    'salud-c-lick.vercel.app';
  const protocol =
    requestHeaders.get('x-forwarded-proto') ||
    (host.startsWith('localhost') || host.startsWith('127.0.0.1')
      ? 'http'
      : 'https');

  return `${protocol}://${host}`;
}

// ImageResponse no puede descargar imágenes desde direcciones privadas
// (protección SSRF), así que en local dibujamos la marca con texto en vez de
// pedir el logo al propio host.
function isPrivateHost(hostname: string) {
  const host = hostname.toLowerCase();

  return (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host === '0.0.0.0' ||
    host === '::1' ||
    /^127\./.test(host) ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(host)
  );
}

export default async function OpenGraphImage() {
  const requestOrigin = await getRequestOrigin();
  const siteHost = new URL(requestOrigin).hostname.replace(/^www\./, '');
  const brand: ShareCardBrand = isPrivateHost(siteHost)
    ? { kind: 'stacked' }
    : { kind: 'logo', src: new URL('/saludclick.png', requestOrigin).toString() };

  return new ImageResponse(
    (
      <ShareCard
        brand={brand}
        host={siteHost}
        title="Tu salud, a un clic de distancia"
        subtitle="Encuentra médicos, agenda citas y accede a atención presencial o por teleconsulta."
      />
    ),
    SHARE_CARD_SIZE
  );
}
