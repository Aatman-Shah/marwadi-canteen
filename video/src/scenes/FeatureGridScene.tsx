import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {font, palette} from '../theme';
import {GlassCard, WordReveal} from '../UI';

const features = [
  {icon: '📱', title: 'Mobile-first', desc: 'Optimized for students ordering on the go.', color: palette.green},
  {icon: '🌙', title: 'Dark liquid-glass UI', desc: 'Modern iOS-inspired interface with theme toggle.', color: palette.purple},
  {icon: '⚡', title: 'Real-time flow', desc: 'Live Supabase-backed ordering and updates.', color: '#7fe7ff'},
  {icon: '🔐', title: 'Secure owner access', desc: 'Server-side auth with hashed credentials.', color: palette.gold},
  {icon: '🍽️', title: 'Real food photos', desc: 'Original menu images for confident ordering.', color: '#ffb0a8'},
  {icon: '📊', title: 'Admin controls', desc: 'Stats, orders, and menu management in one dashboard.', color: '#9ee6cb'},
];

export const FeatureGridScene: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{fontFamily: font.body, color: palette.ink}}>
      <div style={{position: 'absolute', left: 0, right: 0, top: 90, textAlign: 'center'}}>
        <div style={{fontSize: 18, fontWeight: 700, letterSpacing: 2.5, color: '#9ee6cb', textTransform: 'uppercase'}}>
          <WordReveal text="Everything in one place" start={0} />
        </div>
        <div style={{marginTop: 18, fontFamily: font.display, fontSize: 72, fontWeight: 800, letterSpacing: -2}}>
          <WordReveal text="Built for real campus use." start={8} />
        </div>
      </div>

      <div style={{position: 'absolute', left: 140, right: 140, top: 300, display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 26}}>
        {features.map((f, i) => {
          const delay = 20 + i * 10;
          const s = spring({frame: frame - delay, fps, config: {damping: 200}});
          const hover = Math.sin((frame + i * 20) / 40) * 3;
          return (
            <div key={f.title} style={{opacity: s, transform: `translateY(${(1 - s) * 40 + hover}px) scale(${0.96 + s * 0.04})`}}>
              <GlassCard style={{padding: '28px 28px', borderRadius: 24, minHeight: 210, background: `linear-gradient(160deg, ${f.color}14, rgba(255,255,255,0.04))`}}>
                <div style={{width: 56, height: 56, borderRadius: 16, background: `${f.color}22`, border: `1px solid ${f.color}44`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28}}>
                  {f.icon}
                </div>
                <div style={{marginTop: 18, fontFamily: font.display, fontSize: 30, fontWeight: 700}}>{f.title}</div>
                <div style={{marginTop: 10, fontSize: 20, lineHeight: 1.45, color: palette.muted}}>{f.desc}</div>
              </GlassCard>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
