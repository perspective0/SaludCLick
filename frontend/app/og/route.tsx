import { ImageResponse } from 'next/og';
import { SHARE_CARD_SIZE, ShareCard } from '@/components/ShareCard';
import { getSiteUrl, SITE_OG_ALT } from '@/lib/seo';

export const runtime = 'nodejs';

function clamp(value: string | null, max: number) {
  return (value || '').replace(/\s+/g, ' ').trim().slice(0, max);
}

export function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const title = clamp(searchParams.get('title'), 80) || SITE_OG_ALT;
  const subtitle = clamp(searchParams.get('subtitle'), 120);
  const siteHost = getSiteUrl().hostname.replace(/^www\./, '');

  return new ImageResponse(
    (
      <ShareCard
        brand={{ kind: 'compact' }}
        host={siteHost}
        title={title}
        subtitle={subtitle || undefined}
        titleSize={58}
        titleMaxWidth={960}
      />
    ),
    SHARE_CARD_SIZE
  );
}
