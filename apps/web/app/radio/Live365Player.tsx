'use client';

const LIVE365_EMBED_URL =
  'https://live365.com/embeds/v1/player/a71854?s=md&m=dark&c=mp3';

export function Live365Player() {
  return (
    <div
      style={{
        width: '100%',
        maxWidth: 'min(520px, 100%)',
        margin: '0 auto',
        padding: 'clamp(1.5rem, 4vw, 2.5rem) 0',
        fontFamily: 'var(--font-body)',
        color: 'var(--text)',
        textAlign: 'center',
      }}
    >
      <p
        style={{
          fontSize: '0.65rem',
          fontWeight: 700,
          letterSpacing: '0.28em',
          textTransform: 'uppercase',
          color: 'var(--accent)',
          margin: '0 0 1rem',
        }}
      >
        Live stream · Natchez, Mississippi
      </p>

      <div
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: 450,
          margin: '0 auto',
          borderRadius: 10,
          overflow: 'hidden',
          border: '1px solid color-mix(in srgb, var(--text) 12%, transparent)',
          background: 'color-mix(in srgb, var(--surface) 55%, transparent)',
          aspectRatio: '450 / 316',
        }}
      >
        <iframe
          src={LIVE365_EMBED_URL}
          title="Big Muddy Radio — live stream"
          width={450}
          height={316}
          frameBorder={0}
          allow="autoplay"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            border: 0,
          }}
        />
      </div>
    </div>
  );
}
