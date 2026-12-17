import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {font, palette} from '../theme';
import {GlassCard, WordReveal} from '../UI';

const Pain: React.FC<{icon: string; title: string; desc: string; x: number; y: number; delay: number}> = ({icon, title, desc, x, y, delay}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame: frame - delay, fps, config: {damping: 200}});
  return (
    <div style={{position: 'absolute', left: x, top: y, opacity: s, transform: `translateY(${(1 - s) * 40}px) scale(${0.96 + s * 0.04})`}}>
      <GlassCard style={{padding: '26px 28px', width: 360, borderRadius: 24, background: 'linear-gradient(160deg, rgba(255,120,120,0.10), rgba(255,255,255,0.04))', border: '1px solid rgba(255,120,120,0.22)'}}>
        <div style={{fontSize: 34, marginBottom: 10}}>{icon}</div>
        <div style={{fontFamily: font.display, fontSize: 28, fontWeight: 700, color: '#fff0f0'}}>{title}</div>
        <div style={{marginTop: 10, fontSize: 20, lineHeight: 1.45, color: '#d2bcbc'}}>{desc}</div>
      </GlassCard>
    </div>
  );
};

export const ProblemScene: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const head = spring({frame: frame - 5, fps, config: {damping: 200}});
  const solve = spring({frame: frame - 210, fps, config: {damping: 200}});
  const strike = interpolate(frame, [210, 250], [0, 100], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  return (
    <AbsoluteFill style={{fontFamily: font.body, color: palette.ink}}>
      <div style={{position: 'absolute', left: 110, top: 120, opacity: head, transform: `translateY(${(1 - head) * 20}px)`}}>
        <div style={{fontSize: 18, fontWeight: 700, letterSpacing: 2.5, color: '#ffb0a8', textTransform: 'uppercase'}}>The campus rush problem</div>
        <div style={{marginTop: 22, fontFamily: font.display, fontSize: 74, fontWeight: 800, lineHeight: 1.0, letterSpacing: -2, maxWidth: 760}}>
          <WordReveal text="Canteen breaks shouldn't feel like" start={10} stagger={2} />
          <span style={{position: 'relative', display: 'inline-block', marginLeft: 16, color: '#ffb0a8'}}>
            chaos.
            <span style={{position: 'absolute', left: 0, top: '54%', height: 6, width: `${strike}%`, background: '#ff7b7b', borderRadius: 4}} />
          </span>
        </div>
      </div>

      <Pain icon="⏳" title="Long queues" desc="Students waste break time waiting just to place an order." x={110} y={420} delay={35} />
      <Pain icon="📋" title="Manual tracking" desc="Owners juggle orders, availability, and status by hand." x={520} y={420} delay={55} />
      <Pain icon="❓" title="No visibility" desc="No clear way to know what's available or ready." x={930} y={420} delay={75} />

      <div style={{position: 'absolute', right: 120, top: 360, width: 520, opacity: solve, transform: `translateY(${(1 - solve) * 30}px)`}}>
        <GlassCard style={{padding: '34px 36px', borderRadius: 28, background: 'linear-gradient(160deg, rgba(0,176,116,0.18), rgba(255,255,255,0.05))', border: '1px solid rgba(53,214,163,0.35)'}}>
          <div style={{fontSize: 16, fontWeight: 700, letterSpacing: 2, color: '#9ee6cb', textTransform: 'uppercase'}}>The solution</div>
          <div style={{marginTop: 16, fontFamily: font.display, fontSize: 44, fontWeight: 700, lineHeight: 1.1}}>
            One app for <span style={{color: palette.green}}>ordering</span> & <span style={{color: palette.purple}}>managing</span>.
          </div>
          <div style={{marginTop: 16, fontSize: 22, lineHeight: 1.5, color: '#cfe2d8'}}>Marwadi Canteen brings the full flow online — fast, simple, real-time.</div>
        </GlassCard>
      </div>
    </AbsoluteFill>
  );
};
