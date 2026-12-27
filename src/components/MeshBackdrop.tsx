import { useTheme } from '../context/ThemeContext';

interface BokehOrb {
  id: string;
  size: string;
  top: string;
  left: string;
  colorDark: string;
  colorLight: string;
  blur: string;
  animClass: string;
}

const BOKEH_ORBS: readonly BokehOrb[] = [
  {
    id: 'orb-royal-blue',
    size: '22rem',
    top: '8%',
    left: '10%',
    colorDark:
      'radial-gradient(circle, rgba(30, 58, 138, 0.62) 0%, rgba(59, 130, 246, 0.16) 54%, transparent 74%)',
    colorLight:
      'radial-gradient(circle, rgba(30, 58, 138, 0.24) 0%, rgba(147, 197, 253, 0.1) 56%, transparent 76%)',
    blur: '26px',
    animClass: 'bokeh-float-1',
  },
  {
    id: 'orb-rich-rose',
    size: '19rem',
    top: '15%',
    left: '74%',
    colorDark:
      'radial-gradient(circle, rgba(190, 24, 93, 0.52) 0%, rgba(244, 114, 182, 0.14) 55%, transparent 75%)',
    colorLight:
      'radial-gradient(circle, rgba(190, 24, 93, 0.22) 0%, rgba(244, 114, 182, 0.1) 56%, transparent 76%)',
    blur: '24px',
    animClass: 'bokeh-float-2',
  },
  {
    id: 'orb-midnight-plum',
    size: '26rem',
    top: '56%',
    left: '44%',
    colorDark:
      'radial-gradient(circle, rgba(46, 16, 101, 0.78) 0%, rgba(124, 58, 237, 0.2) 54%, transparent 76%)',
    colorLight:
      'radial-gradient(circle, rgba(109, 40, 217, 0.2) 0%, rgba(196, 181, 253, 0.1) 56%, transparent 76%)',
    blur: '32px',
    animClass: 'bokeh-float-3',
  },
  {
    id: 'orb-warm-gold',
    size: '12rem',
    top: '36%',
    left: '20%',
    colorDark:
      'radial-gradient(circle, rgba(251, 191, 36, 0.24) 0%, rgba(244, 114, 182, 0.1) 60%, transparent 76%)',
    colorLight:
      'radial-gradient(circle, rgba(251, 191, 36, 0.2) 0%, transparent 74%)',
    blur: '16px',
    animClass: 'bokeh-float-2',
  },
  {
    id: 'orb-magenta-glow',
    size: '13rem',
    top: '74%',
    left: '76%',
    colorDark:
      'radial-gradient(circle, rgba(216, 135, 160, 0.28) 0%, rgba(46, 16, 101, 0.16) 60%, transparent 76%)',
    colorLight:
      'radial-gradient(circle, rgba(209, 143, 160, 0.2) 0%, transparent 75%)',
    blur: '18px',
    animClass: 'bokeh-float-3',
  },
];

const TINY_NIGHT_LIGHTS: readonly {
  top: string;
  left: string;
  size: string;
  color: string;
  delay: string;
}[] = [
  { top: '9%', left: '14%', size: '5px', color: '#f5cf86', delay: '0s' },
  { top: '14%', left: '38%', size: '4px', color: '#e8a3b8', delay: '0.6s' },
  { top: '11%', left: '66%', size: '6px', color: '#fae2aa', delay: '1.1s' },
  { top: '18%', left: '88%', size: '4px', color: '#f5cf86', delay: '0.3s' },
  { top: '31%', left: '7%', size: '5px', color: '#e8a3b8', delay: '1.4s' },
  { top: '36%', left: '92%', size: '5px', color: '#fae2aa', delay: '0.9s' },
  { top: '48%', left: '19%', size: '4px', color: '#f5cf86', delay: '1.8s' },
  { top: '53%', left: '81%', size: '5px', color: '#e8a3b8', delay: '0.4s' },
  { top: '67%', left: '11%', size: '6px', color: '#fae2aa', delay: '1.2s' },
  { top: '71%', left: '64%', size: '4px', color: '#f5cf86', delay: '2.0s' },
  { top: '82%', left: '29%', size: '5px', color: '#e8a3b8', delay: '0.7s' },
  { top: '86%', left: '86%', size: '6px', color: '#fae2aa', delay: '1.5s' },
];

export function MeshBackdrop() {
  const { isDark } = useTheme();

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      <div className="mesh-layer mesh-layer-primary mesh-animate-slow" />
      <div className="mesh-layer mesh-layer-secondary mesh-animate-reverse" />

      <div
        className="fixed inset-0"
        style={{
          background: isDark
            ? 'radial-gradient(circle at 50% 35%, transparent 22%, rgba(5, 6, 18, 0.82) 100%)'
            : 'radial-gradient(circle at 50% 35%, transparent 35%, rgba(237, 233, 254, 0.45) 100%)',
        }}
      />

      <div className="paper-grain-overlay fixed inset-0" />

      <div className="fixed inset-0">
        {BOKEH_ORBS.map((orb) => (
          <span
            key={orb.id}
            className={`bokeh-orb ${orb.animClass}`}
            style={{
              width: orb.size,
              height: orb.size,
              top: orb.top,
              left: orb.left,
              background: isDark ? orb.colorDark : orb.colorLight,
              filter: `blur(${orb.blur})`,
            }}
          />
        ))}
        {isDark &&
          TINY_NIGHT_LIGHTS.map((light, idx) => (
            <span
              key={`night-light-${idx}`}
              className="animate-pulse absolute rounded-full"
              style={{
                top: light.top,
                left: light.left,
                width: light.size,
                height: light.size,
                backgroundColor: light.color,
                boxShadow: `0 0 12px 3px ${light.color}aa`,
                animationDelay: light.delay,
                animationDuration: '3.2s',
              }}
            />
          ))}
      </div>
    </div>
  );
}
