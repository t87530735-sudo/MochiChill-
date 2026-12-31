import React, {useMemo} from 'react';

export type FilmMood = 'morning' | 'noon' | 'sunset' | 'rain' | 'lab';

interface CinematicFilmOverlayProps {
  mood: FilmMood;
  enabled?: boolean;
  grainStrength?: number; // 0..1
}

function createNoiseDataUrl(): string {
  if (typeof document === 'undefined') return '';
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 160;
  const ctx = c.getContext('2d');
  if (!ctx) return '';
  const img = ctx.createImageData(160, 160);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = Math.floor(Math.random() * 255);
    d[i] = v;
    d[i + 1] = v;
    d[i + 2] = v;
    d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c.toDataURL('image/png');
}

const MOOD_GRADES: Record<FilmMood, {vignette: string; tint: string; flare: string}> = {
  morning: {
    vignette: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 48%, rgba(12,18,14,0.42) 100%)',
    tint: 'linear-gradient(155deg, rgba(255,216,138,0.12) 0%, rgba(15,38,34,0.06) 65%, rgba(8,18,24,0.22) 100%)',
    flare: 'radial-gradient(circle at 82% 14%, rgba(255,232,168,0.28) 0%, rgba(255,205,120,0.08) 28%, rgba(0,0,0,0) 58%)',
  },
  noon: {
    vignette: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 52%, rgba(10,14,18,0.34) 100%)',
    tint: 'linear-gradient(180deg, rgba(255,244,220,0.06) 0%, rgba(0,0,0,0.04) 60%, rgba(18,28,22,0.14) 100%)',
    flare: 'radial-gradient(circle at 52% 6%, rgba(255,250,235,0.22) 0%, rgba(0,0,0,0) 48%)',
  },
  sunset: {
    vignette: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 42%, rgba(14,8,16,0.52) 100%)',
    tint: 'linear-gradient(135deg, rgba(255,112,67,0.16) 0%, rgba(45,25,48,0.08) 55%, rgba(10,48,64,0.26) 100%)',
    flare: 'radial-gradient(circle at 18% 24%, rgba(255,152,92,0.32) 0%, rgba(255,90,65,0.1) 30%, rgba(0,0,0,0) 60%)',
  },
  rain: {
    vignette: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 40%, rgba(6,12,20,0.58) 100%)',
    tint: 'linear-gradient(180deg, rgba(56,82,110,0.16) 0%, rgba(16,28,42,0.22) 100%)',
    flare: 'none',
  },
  lab: {
    vignette: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 46%, rgba(4,8,16,0.55) 100%)',
    tint: 'linear-gradient(180deg, rgba(16,24,42,0.08) 0%, rgba(8,14,24,0.18) 100%)',
    flare: 'radial-gradient(circle at 50% 8%, rgba(210,230,255,0.16) 0%, rgba(0,0,0,0) 50%)',
  },
};

/** GPU-friendly cinematic post-process overlay: raw photo color grade, moody vignette, sun haze & 35mm film grain. */
export const CinematicFilmOverlay: React.FC<CinematicFilmOverlayProps> = ({
  mood,
  enabled = true,
  grainStrength = 0.085,
}) => {
  const noiseUrl = useMemo(() => createNoiseDataUrl(), []);
  if (!enabled) return null;
  const g = MOOD_GRADES[mood];
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {/* Moody atmospheric grade & teal-orange/golden color pass */}
      <div className="absolute inset-0" style={{background: g.tint, mixBlendMode: 'soft-light'}} />
      {/* Volumetric lens flare / atmospheric scatter halo */}
      {g.flare !== 'none' && (
        <div className="absolute inset-0" style={{background: g.flare, mixBlendMode: 'screen'}} />
      )}
      {/* Anamorphic cinema vignette */}
      <div className="absolute inset-0" style={{background: g.vignette}} />
      {/* Fine animated 35mm raw film grain */}
      {noiseUrl && (
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `url(${noiseUrl})`,
            backgroundSize: '160px 160px',
            opacity: grainStrength,
            mixBlendMode: 'overlay',
          }}
        />
      )}
    </div>
  );
};

/** Composites raw-film vignette, moody tint & subtle grain onto a captured canvas for Photo Mode PNG exports. */
export function compositeRawFilmPhoto(
  sourceCanvas: HTMLCanvasElement,
  mood: FilmMood,
): string {
  const w = sourceCanvas.width;
  const h = sourceCanvas.height;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d');
  if (!ctx) return sourceCanvas.toDataURL('image/png');

  ctx.drawImage(sourceCanvas, 0, 0, w, h);

  // Subtle moody contrast tint
  ctx.save();
  ctx.globalCompositeOperation = 'soft-light';
  const tintGrad = ctx.createLinearGradient(0, 0, w, h);
  if (mood === 'sunset') {
    tintGrad.addColorStop(0, 'rgba(255,128,72,0.28)');
    tintGrad.addColorStop(1, 'rgba(18,52,72,0.34)');
  } else if (mood === 'rain') {
    tintGrad.addColorStop(0, 'rgba(72,102,130,0.3)');
    tintGrad.addColorStop(1, 'rgba(12,24,38,0.34)');
  } else {
    tintGrad.addColorStop(0, 'rgba(255,222,150,0.18)');
    tintGrad.addColorStop(1, 'rgba(16,32,26,0.16)');
  }
  ctx.fillStyle = tintGrad;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();

  // Anamorphic vignette
  const vig = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.28, w / 2, h / 2, Math.max(w, h) * 0.68);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(6,10,14,0.48)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  // Subtle raw film grain
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() - 0.5) * 14;
    d[i] = Math.max(0, Math.min(255, d[i] + n));
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
  }
  ctx.putImageData(img, 0, 0);

  return out.toDataURL('image/png');
}
