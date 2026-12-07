/**
 * Tarjeta 1200x630 que se usa como imagen al compartir enlaces (Open Graph y
 * Twitter). Vive aparte de las rutas para que /opengraph-image y /og compartan
 * el mismo fondo, los círculos y la tipografía.
 */
export const SHARE_CARD_SIZE = { width: 1200, height: 630 };

export type ShareCardBrand =
  | { kind: 'logo'; src: string }
  | { kind: 'compact' }
  | { kind: 'stacked' };

type ShareCardProps = {
  brand: ShareCardBrand;
  title: string;
  subtitle?: string;
  host: string;
  titleSize?: number;
  titleMaxWidth?: number;
};

const gradient = 'linear-gradient(135deg, #f8fafc 0%, #ecfeff 46%, #dbeafe 100%)';

function Brand({ brand }: { brand: ShareCardBrand }) {
  if (brand.kind === 'logo') {
    return (
      <div style={{ display: 'flex', alignItems: 'center', minHeight: 161 }}>
        <img
          src={brand.src}
          alt="SaludClick"
          width="500"
          height="161"
          style={{
            width: 500,
            height: 161,
            objectFit: 'contain',
            objectPosition: 'left center',
          }}
        />
      </div>
    );
  }

  if (brand.kind === 'compact') {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          fontSize: 40,
          fontWeight: 800,
          letterSpacing: -1,
        }}
      >
        <div
          style={{
            display: 'flex',
            width: 68,
            height: 68,
            borderRadius: 20,
            alignItems: 'center',
            justifyContent: 'center',
            background: '#38bdf8',
            color: '#05213f',
            fontSize: 32,
            fontWeight: 800,
          }}
        >
          SC
        </div>
        <div style={{ display: 'flex', color: '#004AAC' }}>SaludClick</div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
      <div
        style={{
          display: 'flex',
          width: 104,
          height: 104,
          borderRadius: 30,
          alignItems: 'center',
          justifyContent: 'center',
          background: '#38bdf8',
          color: '#05213f',
          fontSize: 44,
          fontWeight: 800,
        }}
      >
        SC
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div
          style={{
            display: 'flex',
            fontSize: 64,
            fontWeight: 800,
            letterSpacing: -2,
          }}
        >
          <div style={{ display: 'flex', color: '#004AAC' }}>Salud</div>
          <div style={{ display: 'flex', color: '#0A2138' }}>Click</div>
        </div>
        <div
          style={{
            display: 'flex',
            fontSize: 18,
            letterSpacing: 5,
            color: '#0EA5E9',
          }}
        >
          TU SALUD, A UN CLIC DE DISTANCIA
        </div>
      </div>
    </div>
  );
}

export function ShareCard({
  brand,
  title,
  subtitle,
  host,
  titleSize = 56,
  titleMaxWidth = 930,
}: ShareCardProps) {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        position: 'relative',
        overflow: 'hidden',
        padding: '72px 84px',
        background: gradient,
        color: '#0f172a',
        fontFamily: 'Arial, Helvetica, sans-serif',
      }}
    >
      <div
        style={{
          position: 'absolute',
          width: 460,
          height: 460,
          borderRadius: '50%',
          right: -110,
          top: -160,
          background: 'rgba(14, 165, 233, 0.13)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          width: 340,
          height: 340,
          borderRadius: '50%',
          left: -170,
          bottom: -210,
          background: 'rgba(37, 99, 235, 0.11)',
        }}
      />

      <div style={{ display: 'flex', alignItems: 'center', zIndex: 1 }}>
        <Brand brand={brand} />
      </div>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 22,
          maxWidth: titleMaxWidth,
          zIndex: 1,
        }}
      >
        <div
          style={{
            display: 'flex',
            color: '#0f172a',
            fontSize: titleSize,
            fontWeight: 750,
            lineHeight: 1.08,
            letterSpacing: -2,
          }}
        >
          {title}
        </div>
        {subtitle ? (
          <div
            style={{
              display: 'flex',
              color: '#475569',
              fontSize: 27,
              lineHeight: 1.4,
            }}
          >
            {subtitle}
          </div>
        ) : null}
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          color: '#0369a1',
          fontSize: 22,
          fontWeight: 700,
          zIndex: 1,
        }}
      >
        <div
          style={{
            display: 'flex',
            width: 10,
            height: 10,
            borderRadius: '50%',
            background: '#10b981',
          }}
        />
        <div style={{ display: 'flex' }}>{host}</div>
      </div>
    </div>
  );
}
