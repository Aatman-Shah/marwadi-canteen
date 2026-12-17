import React from 'react';
import {AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {font, palette} from '../theme';
import {Badge, Cursor, GlassCard, WordReveal} from '../UI';

export const IntroScene: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const shotIn = spring({frame: frame - 30, fps, config: {damping: 200}});
  const zoom = interpolate(frame, [0, 360], [1.12, 1.0], {extrapolateRight: 'clamp'});
  const float = Math.sin(frame / 55) * 10;
  const cursorX = interpolate(frame, [90, 160, 190, 240], [1500, 1130, 1130, 1280], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const cursorY = interpolate(frame, [90, 160, 190, 240], [800, 565, 565, 640], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const pill = interpolate(frame, [120, 150], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

  return (
    <AbsoluteFill style={{fontFamily: font.body, color: palette.ink}}>
      <div style={{position: 'absolute', left: 110, top: 150, width: 680}}>
        <Badge text="Built for Marwadi University" delay={5} />
        <div style={{marginTop: 30, fontFamily: font.display, fontSize: 92, fontWeight: 800, lineHeight: 0.95, letterSpacing: -2.5}}>
          <WordReveal text="Marwadi" start={10} />
          <br />
          <span style={{color: palette.green}}><WordReveal text="Canteen" start={18} /></span>
        </div>
        <div style={{marginTop: 30, fontSize: 34, lineHeight: 1.4, color: palette.muted, maxWidth: 580}}>
          <WordReveal text="The smarter way to order campus food." start={35} stagger={2} />
        </div>
        <div style={{marginTop: 46, display: 'flex', gap: 16, flexWrap: 'wrap'}}>
          {['Browse menu', 'Order fast', 'Track live'].map((t, i) => {
            const o = spring({frame: frame - 70 - i * 10, fps, config: {damping: 200}});
            return (
              <div key={t} style={{opacity: o, transform: `translateY(${(1 - o) * 18}px)`, padding: '14px 22px', borderRadius: 16, background: 'rgba(255,255,255,0.06)', border: `1px solid ${palette.line}`, fontSize: 20, color: '#dce6f2', fontWeight: 600}}>
                {t}
              </div>
            );
          })}
        </div>
      </div>

      <div style={{position: 'absolute', right: 80, top: 110, width: 1040, opacity: shotIn, transform: `translateY(${(1 - shotIn) * 60 + float}px) scale(${zoom})`, transformOrigin: 'center center'}}>
        <GlassCard style={{padding: 16, borderRadius: 30}}>
          <div style={{display: 'flex', gap: 8, padding: '6px 6px 14px'}}>
            {['#ff6b6b', '#f7c604', '#35d6a3'].map((c) => <div key={c} style={{width: 12, height: 12, borderRadius: 99, background: c}} />)}
          </div>
          <div style={{borderRadius: 20, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.08)'}}>
            <Img src={staticFile('landing.png')} style={{width: '100%', display: 'block'}} />
          </div>
        </GlassCard>
        <div style={{position: 'absolute', right: -10, bottom: -30, opacity: pill, transform: `translateY(${(1 - pill) * 20}px)`}}>
          <GlassCard style={{padding: '18px 24px', borderRadius: 20, background: 'linear-gradient(155deg, rgba(0,176,116,0.22), rgba(255,255,255,0.06))'}}>
            <div style={{fontSize: 14, color: '#b8e9d8', fontWeight: 700, letterSpacing: 1.5}}>LIVE WEB APP</div>
            <div style={{fontSize: 28, fontFamily: font.display, fontWeight: 700, marginTop: 4}}>Dark liquid-glass UI</div>
          </GlassCard>
        </div>
      </div>

      <Cursor x={cursorX} y={cursorY} startFrame={70} clickFrames={[175]} />
    </AbsoluteFill>
  );
};
