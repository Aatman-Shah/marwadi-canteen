import React from 'react';
import {AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {font, palette} from '../theme';
import {Badge, Cursor, GlassCard} from '../UI';

export const CheckoutScene: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const enter = spring({frame, fps, config: {damping: 200}});

  const cursorX = interpolate(frame, [60, 120, 170, 210, 260], [1400, 980, 980, 980, 1180], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const cursorY = interpolate(frame, [60, 120, 170, 210, 260], [820, 640, 640, 700, 560], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const clickPlace = 145;
  const placed = frame > clickPlace + 10;
  const success = spring({frame: frame - clickPlace - 10, fps, config: {damping: 14, stiffness: 160}});

  return (
    <AbsoluteFill style={{fontFamily: font.body, color: palette.ink}}>
      <div style={{position: 'absolute', left: 100, top: 130, width: 560, opacity: enter, transform: `translateX(${(1 - enter) * -40}px)`}}>
        <Badge text="Smooth checkout" color={palette.gold} delay={5} />
        <div style={{marginTop: 26, fontFamily: font.display, fontSize: 72, fontWeight: 800, lineHeight: 0.98, letterSpacing: -2}}>
          Place orders
          <br />
          <span style={{color: palette.gold}}>in seconds.</span>
        </div>
        <div style={{marginTop: 24, fontSize: 28, lineHeight: 1.45, color: palette.muted}}>
          Simple details, clear totals, and instant confirmation — no confusion at the counter.
        </div>
        <div style={{marginTop: 38, display: 'grid', gap: 16}}>
          {[
            ['Quick customer details', 'Name + phone, no heavy signup.'],
            ['Clear order summary', 'Know exactly what you’re getting.'],
            ['Instant order placement', 'Send the order and get back to class.'],
          ].map(([t, d], i) => {
            const o = spring({frame: frame - 40 - i * 14, fps, config: {damping: 200}});
            return (
              <div key={t} style={{opacity: o, transform: `translateY(${(1 - o) * 16}px)`, display: 'flex', gap: 14}}>
                <div style={{width: 30, height: 30, borderRadius: 10, background: 'rgba(255,216,107,0.14)', border: '1px solid rgba(255,216,107,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: palette.gold, fontWeight: 800, flexShrink: 0}}>✓</div>
                <div>
                  <div style={{fontSize: 22, color: '#e8f1fa', fontWeight: 700}}>{t}</div>
                  <div style={{fontSize: 18, color: '#9fb0c6', marginTop: 4, lineHeight: 1.35}}>{d}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div style={{position: 'absolute', right: 120, top: 90, width: 980, opacity: enter, transform: `translateY(${(1 - enter) * 60}px)`}}>
        <GlassCard style={{padding: 14, borderRadius: 30}}>
          <div style={{borderRadius: 20, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.08)', height: 780, position: 'relative', background: '#0d1520'}}>
            <Img src={staticFile('menu.png')} style={{width: '120%', marginLeft: -140, marginTop: -180, transform: 'scale(1.05)', display: 'block', filter: placed ? 'blur(2px) brightness(0.7)' : 'none'}} />
            {/* checkout overlay */}
            <div style={{position: 'absolute', right: 40, top: 60, width: 420}}>
              <GlassCard style={{padding: 26, borderRadius: 26, background: 'rgba(16,24,39,0.82)'}}>
                <div style={{fontFamily: font.display, fontSize: 30, fontWeight: 700}}>Your order</div>
                <div style={{marginTop: 18, display: 'grid', gap: 12}}>
                  {[['Veg Sandwich', '₹60'], ['Cold Coffee', '₹50']].map(([n,p]) => (
                    <div key={n} style={{display: 'flex', justifyContent: 'space-between', fontSize: 20, color: '#dbe7f5'}}>
                      <span>{n}</span><span style={{color: '#9ee6cb'}}>{p}</span>
                    </div>
                  ))}
                </div>
                <div style={{marginTop: 18, paddingTop: 16, borderTop: `1px solid ${palette.line}`, display: 'flex', justifyContent: 'space-between', fontSize: 22, fontWeight: 700}}>
                  <span>Total</span><span style={{color: palette.green}}>₹110</span>
                </div>
                <div style={{marginTop: 22, padding: '16px 18px', borderRadius: 16, background: placed ? 'rgba(53,214,163,0.22)' : 'linear-gradient(135deg, rgba(0,176,116,0.45), rgba(53,214,163,0.25))', border: '1px solid rgba(53,214,163,0.45)', textAlign: 'center', fontSize: 20, fontWeight: 700, transform: `scale(${placed ? 1 : 1})`}}>
                  {placed ? 'Order placed ✓' : 'Place order'}
                </div>
              </GlassCard>
            </div>
            {placed && (
              <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                <div style={{transform: `scale(${0.8 + success * 0.2})`, opacity: success}}>
                  <GlassCard style={{padding: '30px 40px', borderRadius: 28, background: 'rgba(10,20,18,0.84)', border: '1px solid rgba(53,214,163,0.45)', textAlign: 'center'}}>
                    <div style={{width: 64, height: 64, borderRadius: 99, background: 'rgba(53,214,163,0.2)', border: '2px solid rgba(53,214,163,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto', fontSize: 30, color: palette.green}}>✓</div>
                    <div style={{marginTop: 16, fontFamily: font.display, fontSize: 34, fontWeight: 700}}>Order confirmed</div>
                    <div style={{marginTop: 8, fontSize: 20, color: '#b9d8cb'}}>Sent to the canteen dashboard instantly</div>
                  </GlassCard>
                </div>
              </div>
            )}
          </div>
        </GlassCard>
      </div>

      <Cursor x={cursorX} y={cursorY} startFrame={30} clickFrames={[clickPlace]} />
    </AbsoluteFill>
  );
};
