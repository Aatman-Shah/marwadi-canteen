import React from 'react';
import {AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {font, palette} from '../theme';
import {GlassCard, WordReveal} from '../UI';

export const OutroScene: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const enter = spring({frame, fps, config: {damping: 200}});
  const pulse = 1 + Math.sin(frame / 30) * 0.012;
  const glow = 0.35 + Math.sin(frame / 50) * 0.08;
  const cta = spring({frame: frame - 70, fps, config: {damping: 200}});

  return (
    <AbsoluteFill style={{fontFamily: font.body, color: palette.ink, alignItems: 'center', justifyContent: 'center'}}>
      <div style={{position: 'absolute', width: 1000, height: 1000, borderRadius: 999, background: `radial-gradient(circle, rgba(53,214,163,${glow}) 0%, transparent 68%)`, filter: 'blur(10px)'}} />
      <div style={{position: 'absolute', width: 700, height: 700, right: 200, top: 100, borderRadius: 999, background: `radial-gradient(circle, rgba(125,124,255,${glow * 0.7}) 0%, transparent 68%)`, filter: 'blur(10px)'}} />
      <div style={{textAlign: 'center', opacity: enter, transform: `translateY(${(1 - enter) * 30}px) scale(${pulse})`}}>
        <div style={{display: 'inline-flex', padding: '10px 20px', borderRadius: 999, background: 'rgba(255,255,255,0.06)', border: `1px solid ${palette.line}`, fontSize: 20, color: '#d6e3f1', marginBottom: 28}}>
          marwadi-canteen.vercel.app
        </div>
        <div style={{fontFamily: font.display, fontSize: 100, fontWeight: 800, lineHeight: 0.93, letterSpacing: -3}}>
          <WordReveal text="Order smarter." start={10} />
          <br />
          <span style={{color: palette.green}}><WordReveal text="Run smoother." start={20} /></span>
        </div>
        <div style={{marginTop: 30, fontSize: 34, color: palette.muted}}>
          <WordReveal text="Marwadi Canteen — built for campus life." start={35} stagger={2} />
        </div>
        <div style={{marginTop: 48, display: 'flex', gap: 18, justifyContent: 'center', opacity: cta, transform: `translateY(${(1 - cta) * 20}px)`}}>
          <GlassCard style={{padding: '18px 32px', borderRadius: 18, background: 'linear-gradient(135deg, rgba(0,176,116,0.38), rgba(53,214,163,0.16))', border: '1px solid rgba(53,214,163,0.45)'}}>
            <div style={{fontSize: 24, fontWeight: 700, fontFamily: font.display}}>Try it live</div>
          </GlassCard>
          <GlassCard style={{padding: '18px 32px', borderRadius: 18}}>
            <div style={{fontSize: 24, fontWeight: 700, fontFamily: font.display, color: '#dce7f5'}}>Marwadi University</div>
          </GlassCard>
        </div>
      </div>
      <div style={{position: 'absolute', bottom: 70, fontSize: 18, color: '#8ea0b8', letterSpacing: 2, opacity: interpolate(frame, [40, 70], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}}>
        A PROJECT BY AATMAN SHAH
      </div>
    </AbsoluteFill>
  );
};
