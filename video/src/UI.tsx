import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {palette} from './theme';

export const Background: React.FC<{intensity?: number}> = ({intensity = 1}) => {
  const frame = useCurrentFrame();
  const gX = 18 + Math.sin(frame / 120) * 16;
  const gY = 24 + Math.cos(frame / 140) * 12;
  const pX = 78 + Math.cos(frame / 130) * 14;
  const pY = 28 + Math.sin(frame / 150) * 14;
  const gX2 = 55 + Math.sin(frame / 160 + 1) * 10;
  const gY2 = 75 + Math.cos(frame / 110) * 8;
  return (
    <AbsoluteFill style={{backgroundColor: palette.bg, overflow: 'hidden'}}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(1000px 720px at ${gX}% ${gY}%, rgba(0,176,116,${0.40 * intensity}), transparent 62%),
            radial-gradient(980px 700px at ${pX}% ${pY}%, rgba(112,115,255,${0.38 * intensity}), transparent 64%),
            radial-gradient(700px 520px at ${gX2}% ${gY2}%, rgba(247,198,4,${0.08 * intensity}), transparent 64%)`,
          filter: 'blur(10px)',
          transform: `scale(${1.06 + Math.sin(frame / 180) * 0.02})`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.016) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.016) 1px, transparent 1px)',
          backgroundSize: '88px 88px',
          opacity: 0.35,
          transform: `translateY(${(frame % 176) * -0.2}px)`,
        }}
      />
      <div style={{position: 'absolute', inset: -200, background: 'radial-gradient(circle at 50% 45%, transparent 25%, rgba(0,0,0,0.50) 100%)'}} />
    </AbsoluteFill>
  );
};

export const GlassCard: React.FC<{children?: React.ReactNode; style?: React.CSSProperties}> = ({children, style}) => (
  <div
    style={{
      background: 'linear-gradient(155deg, rgba(255,255,255,0.13), rgba(255,255,255,0.04))',
      border: `1px solid ${palette.line}`,
      boxShadow: '0 28px 70px rgba(0,0,0,0.42), inset 0 1px 0 rgba(255,255,255,0.22)',
      backdropFilter: 'blur(18px)',
      borderRadius: 28,
      ...style,
    }}
  >
    {children}
  </div>
);

export const Cursor: React.FC<{x: number; y: number; clickFrames?: number[]; startFrame?: number; opacity?: number}> = ({
  x,
  y,
  clickFrames = [],
  startFrame = 0,
  opacity = 1,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const appear = spring({frame: frame - startFrame, fps, config: {damping: 200}});
  const click = clickFrames.reduce((acc, cf) => {
    const v = interpolate(frame, [cf, cf + 4, cf + 16], [0, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
    return Math.max(acc, v);
  }, 0);
  const scale = 1 - click * 0.22;
  return (
    <div style={{position: 'absolute', left: x, top: y, opacity: appear * opacity, transform: `scale(${scale})`, transformOrigin: '8px 4px', zIndex: 100, pointerEvents: 'none'}}>
      {clickFrames.map((cf) => {
        const r = interpolate(frame, [cf, cf + 28], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
        const o = interpolate(frame, [cf, cf + 6, cf + 28], [0, 0.7, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
        return (
          <div key={cf} style={{position: 'absolute', left: 10 - 45 * r, top: 10 - 45 * r, width: 90 * r, height: 90 * r, borderRadius: 999, border: '2px solid rgba(53,214,163,0.7)', opacity: o, boxShadow: '0 0 0 8px rgba(53,214,163,0.08)'}} />
        );
      })}
      <svg width="46" height="56" viewBox="0 0 24 24" fill="none" style={{filter: 'drop-shadow(0 10px 14px rgba(0,0,0,0.6))'}}>
        <path d="M5 2.5L18 12L11 13.2L8.2 20.5L5 2.5Z" fill="white" stroke="#111827" strokeWidth="1.2" />
      </svg>
    </div>
  );
};

export const Badge: React.FC<{text: string; color?: string; style?: React.CSSProperties; delay?: number}> = ({text, color = palette.green, style, delay = 0}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame: frame - delay, fps, config: {damping: 200}});
  return (
    <div style={{display: 'inline-flex', alignItems: 'center', gap: 10, padding: '10px 18px', borderRadius: 999, background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.16)', color: palette.ink, fontSize: 20, fontWeight: 600, opacity: s, transform: `translateY(${(1 - s) * 16}px)`, ...style}}>
      <span style={{width: 8, height: 8, borderRadius: 99, background: color, boxShadow: `0 0 0 6px ${color}22`}} />
      {text}
    </div>
  );
};

export const WordReveal: React.FC<{text: string; start: number; style?: React.CSSProperties; stagger?: number}> = ({text, start, style, stagger = 3}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const words = text.split(' ');
  return (
    <span style={{display: 'inline-flex', flexWrap: 'wrap', gap: '0 0.28em', ...style}}>
      {words.map((w, i) => {
        const s = spring({frame: frame - start - i * stagger, fps, config: {damping: 200, stiffness: 180}});
        return (
          <span key={i} style={{display: 'inline-block', opacity: s, transform: `translateY(${(1 - s) * 24}px)`}}>
            {w}
          </span>
        );
      })}
    </span>
  );
};

export const CountUp: React.FC<{from?: number; to: number; start: number; duration?: number; prefix?: string; suffix?: string; style?: React.CSSProperties}> = ({from = 0, to, start, duration = 50, prefix = '', suffix = '', style}) => {
  const frame = useCurrentFrame();
  const v = interpolate(frame, [start, start + duration], [from, to], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return <span style={style}>{prefix}{Math.round(v)}{suffix}</span>;
};

export const PhoneFrame: React.FC<{src: string; style?: React.CSSProperties; scrollY?: number; zoom?: number}> = ({src, style, scrollY = 0, zoom = 1}) => {
  return (
    <GlassCard style={{padding: 12, borderRadius: 34, ...style}}>
      <div style={{borderRadius: 24, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.08)', position: 'relative', background: '#0d1520'}}>
        <img src={src} style={{width: '100%', display: 'block', transform: `translateY(${-scrollY}px) scale(${zoom})`, transformOrigin: 'top center'}} />
      </div>
    </GlassCard>
  );
};

export const Kicker: React.FC<{children: React.ReactNode; style?: React.CSSProperties}> = ({children, style}) => (
  <div style={{fontSize: 16, fontWeight: 700, letterSpacing: 2.2, color: '#9ee6cb', textTransform: 'uppercase', ...style}}>{children}</div>
);