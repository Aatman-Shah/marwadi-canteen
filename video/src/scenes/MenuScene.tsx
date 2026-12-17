import React from 'react';
import {AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {font, palette} from '../theme';
import {Badge, Cursor, GlassCard} from '../UI';

export const MenuScene: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const enter = spring({frame, fps, config: {damping: 200}});
  const pan = interpolate(frame, [0, 180, 450], [0, -40, -140], {extrapolateRight: 'clamp'});
  const zoom = interpolate(frame, [0, 180, 450], [1.05, 1.1, 1.14], {extrapolateRight: 'clamp'});

  // cursor path: move to a card -> hover -> click add -> move to cart
  const cursorX = interpolate(frame, [40, 90, 140, 170, 210, 260, 320], [1500, 1050, 980, 980, 1040, 1420, 1500], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const cursorY = interpolate(frame, [40, 90, 140, 170, 210, 260, 320], [800, 560, 520, 520, 610, 160, 160], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const clickAdd = 150;
  const clickCart = 275;
  const added = frame > clickAdd + 8;
  const cartBump = spring({frame: frame - clickAdd - 8, fps, config: {damping: 12, stiffness: 180}});

  const callout = (text: string, x: number, y: number, delay: number, color = palette.green) => {
    const s = spring({frame: frame - delay, fps, config: {damping: 200}});
    return (
      <div style={{position: 'absolute', left: x, top: y, opacity: s, transform: `translateY(${(1 - s) * 16}px) scale(${0.96 + s * 0.04})`}}>
        <GlassCard style={{padding: '12px 18px', borderRadius: 14, border: `1px solid ${color}66`, background: 'rgba(12,18,28,0.78)'}}>
          <div style={{fontSize: 18, fontWeight: 700, color: '#eefaf5', whiteSpace: 'nowrap'}}>{text}</div>
        </GlassCard>
      </div>
    );
  };

  return (
    <AbsoluteFill style={{fontFamily: font.body, color: palette.ink}}>
      <div style={{position: 'absolute', left: 100, top: 120, width: 540, opacity: enter, transform: `translateX(${(1 - enter) * -40}px)`}}>
        <Badge text="Student experience" color={palette.green} delay={5} />
        <div style={{marginTop: 26, fontFamily: font.display, fontSize: 72, fontWeight: 800, lineHeight: 0.98, letterSpacing: -2}}>
          Browse real
          <br />
          <span style={{color: palette.green}}>menu items.</span>
        </div>
        <div style={{marginTop: 24, fontSize: 28, lineHeight: 1.45, color: palette.muted}}>
          Real food photos, clear prices, and a fast add-to-cart flow built for campus rush.
        </div>
        <div style={{marginTop: 38, display: 'grid', gap: 16}}>
          {[
            ['Real food photos', 'See what you order with original item images.'],
            ['One-tap add to cart', 'Add items instantly with smooth feedback.'],
            ['Fast search & browse', 'Find favorites without scrolling forever.'],
          ].map(([t, d], i) => {
            const o = spring({frame: frame - 40 - i * 14, fps, config: {damping: 200}});
            return (
              <div key={t} style={{opacity: o, transform: `translateY(${(1 - o) * 16}px)`, display: 'flex', gap: 14}}>
                <div style={{width: 30, height: 30, borderRadius: 10, background: 'rgba(53,214,163,0.16)', border: '1px solid rgba(53,214,163,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: palette.green, fontWeight: 800, flexShrink: 0}}>✓</div>
                <div>
                  <div style={{fontSize: 22, color: '#e8f1fa', fontWeight: 700}}>{t}</div>
                  <div style={{fontSize: 18, color: '#9fb0c6', marginTop: 4, lineHeight: 1.35}}>{d}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div style={{position: 'absolute', right: 70, top: 90, width: 1120, opacity: enter, transform: `translateY(${(1 - enter) * 60}px)`}}>
        <GlassCard style={{padding: 14, borderRadius: 30}}>
          <div style={{borderRadius: 20, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.08)', height: 780, position: 'relative'}}>
            <Img src={staticFile('menu.png')} style={{width: '112%', marginLeft: -20, marginTop: pan, transform: `scale(${zoom})`, transformOrigin: '70% 35%', display: 'block'}} />
            <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, transparent 62%, rgba(7,11,18,0.35))'}} />
            {/* hover highlight */}
            <div style={{position: 'absolute', left: 560, top: 300, width: 330, height: 320, borderRadius: 22, border: `2px solid rgba(53,214,163,${interpolate(frame, [100, 130, 200, 230], [0, 0.7, 0.7, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})})`, boxShadow: '0 0 0 8px rgba(53,214,163,0.08)', opacity: interpolate(frame, [100, 130], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}} />
          </div>
        </GlassCard>
        {callout('Real photos & prices', 70, 70, 45)}
        {callout('Tap to add', 760, 520, 130, '#8af0c9')}
        {callout('Cart updates instantly', 700, 90, 200, palette.purple)}
        {added && (
          <div style={{position: 'absolute', right: 70, top: 30, transform: `scale(${0.9 + cartBump * 0.1})`}}>
            <GlassCard style={{padding: '14px 20px', borderRadius: 999, background: 'rgba(0,176,116,0.22)', border: '1px solid rgba(53,214,163,0.45)'}}>
              <div style={{fontSize: 18, fontWeight: 700, color: '#eafff8'}}>Added to cart ✓</div>
            </GlassCard>
          </div>
        )}
      </div>

      <Cursor x={cursorX} y={cursorY} startFrame={25} clickFrames={[clickAdd, clickCart]} />
    </AbsoluteFill>
  );
};
