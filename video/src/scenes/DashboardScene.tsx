import React from 'react';
import {AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {font, palette} from '../theme';
import {Badge, Cursor, GlassCard} from '../UI';

export const DashboardScene: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const enter = spring({frame, fps, config: {damping: 200}});
  const pan = interpolate(frame, [0, 220, 450], [40, -10, -70], {extrapolateRight: 'clamp'});
  const zoom = interpolate(frame, [0, 450], [1.1, 1.02], {extrapolateRight: 'clamp'});

  const cursorX = interpolate(frame, [60, 120, 170, 210, 270, 330], [1400, 980, 980, 980, 760, 760], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const cursorY = interpolate(frame, [60, 120, 170, 210, 270, 330], [820, 340, 340, 420, 540, 540], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const clickStatus = 150;
  const clickSave = 250;
  const updated = frame > clickSave + 8;
  const pulse = spring({frame: frame - clickSave - 8, fps, config: {damping: 12, stiffness: 160}});

  const stat = (label: string, value: string, x: number, y: number, delay: number, color: string) => {
    const s = spring({frame: frame - delay, fps, config: {damping: 200}});
    return (
      <div style={{position: 'absolute', left: x, top: y, opacity: s, transform: `translateY(${(1 - s) * 20}px) scale(${0.96 + s * 0.04})`}}>
        <GlassCard style={{padding: '16px 20px', borderRadius: 18, minWidth: 170, background: 'rgba(15,22,34,0.76)'}}>
          <div style={{fontSize: 14, color: '#b8c7da', fontWeight: 700, letterSpacing: 0.8}}>{label.toUpperCase()}</div>
          <div style={{fontSize: 34, fontFamily: font.display, fontWeight: 700, color, marginTop: 4}}>{value}</div>
        </GlassCard>
      </div>
    );
  };

  return (
    <AbsoluteFill style={{fontFamily: font.body, color: palette.ink}}>
      <div style={{position: 'absolute', left: 100, top: 120, width: 540, opacity: enter, transform: `translateX(${(1 - enter) * -40}px)`}}>
        <Badge text="Owner dashboard" color={palette.purple} delay={5} />
        <div style={{marginTop: 26, fontFamily: font.display, fontSize: 72, fontWeight: 800, lineHeight: 0.98, letterSpacing: -2}}>
          Manage everything
          <br />
          <span style={{color: palette.purple}}>in real time.</span>
        </div>
        <div style={{marginTop: 24, fontSize: 28, lineHeight: 1.45, color: palette.muted}}>
          Owners get a clear view of orders, revenue, and menu controls — all in one place.
        </div>
        <div style={{marginTop: 38, display: 'grid', gap: 16}}>
          {[
            ['Live order tracking', 'See incoming orders and update status fast.'],
            ['Menu & availability', 'Control what’s visible to students.'],
            ['Secure owner login', 'Protected admin access with hashed credentials.'],
          ].map(([t, d], i) => {
            const o = spring({frame: frame - 40 - i * 14, fps, config: {damping: 200}});
            return (
              <div key={t} style={{opacity: o, transform: `translateY(${(1 - o) * 16}px)`, display: 'flex', gap: 14}}>
                <div style={{width: 30, height: 30, borderRadius: 10, background: 'rgba(125,124,255,0.16)', border: '1px solid rgba(125,124,255,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#b9b8ff', fontWeight: 800, flexShrink: 0}}>✓</div>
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
            <Img src={staticFile('owner-dashboard.png')} style={{width: '112%', marginLeft: -30, marginTop: pan, transform: `scale(${zoom})`, transformOrigin: '60% 30%', display: 'block'}} />
            <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, transparent 58%, rgba(7,11,18,0.35))'}} />
            {frame > clickStatus && frame < clickSave + 30 && (
              <div style={{position: 'absolute', left: 520, top: 220, width: 260, height: 70, borderRadius: 16, border: '2px solid rgba(125,124,255,0.85)', boxShadow: '0 0 0 8px rgba(125,124,255,0.12), 0 0 40px rgba(125,124,255,0.25)'}} />
            )}
          </div>
        </GlassCard>
        {stat('Orders today', '128', 60, 40, 30, palette.green)}
        {stat('Pending', updated ? '11' : '12', 260, 40, 45, palette.gold)}
        {stat('Revenue', '₹8.4k', 430, 40, 60, '#b9b8ff')}
        {updated && (
          <div style={{position: 'absolute', right: 90, top: 260, transform: `scale(${0.9 + pulse * 0.1})`}}>
            <GlassCard style={{padding: '14px 20px', borderRadius: 999, background: 'rgba(125,124,255,0.22)', border: '1px solid rgba(125,124,255,0.45)'}}>
              <div style={{fontSize: 18, fontWeight: 700, color: '#efefff'}}>Order marked ready ✓</div>
            </GlassCard>
          </div>
        )}
      </div>

      <Cursor x={cursorX} y={cursorY} startFrame={30} clickFrames={[clickStatus, clickSave]} />
    </AbsoluteFill>
  );
};
