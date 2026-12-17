import React from 'react';
import {AbsoluteFill, Audio, staticFile, interpolate, useCurrentFrame} from 'remotion';
import {TransitionSeries, linearTiming} from '@remotion/transitions';
import {fade} from '@remotion/transitions/fade';
import {slide} from '@remotion/transitions/slide';
import {loadFont as loadPoppins} from '@remotion/google-fonts/Poppins';
import {loadFont as loadBarlow} from '@remotion/google-fonts/Barlow';
import {Background} from './UI';
import {IntroScene} from './scenes/IntroScene';
import {ProblemScene} from './scenes/ProblemScene';
import {MenuScene} from './scenes/MenuScene';
import {CheckoutScene} from './scenes/CheckoutScene';
import {DashboardScene} from './scenes/DashboardScene';
import {FeatureGridScene} from './scenes/FeatureGridScene';
import {OutroScene} from './scenes/OutroScene';

loadPoppins('normal', {weights: ['600', '700', '800'], subsets: ['latin']});
loadBarlow('normal', {weights: ['400', '500', '600', '700'], subsets: ['latin']});

export const MarwadiCanteenPromo: React.FC = () => {
  const frame = useCurrentFrame();
  // Subtle global zoom pulse for life
  const pulse = 1 + Math.sin(frame / 120) * 0.003;

  return (
    <AbsoluteFill style={{backgroundColor: '#070b12'}}>
      <Background />
      <Audio
        src={staticFile('music.mp3')}
        volume={(f) => {
          if (f < 60) return interpolate(f, [0, 60], [0, 0.9]);
          if (f > 2580) return interpolate(f, [2580, 2700], [0.9, 0]);
          return 0.9;
        }}
      />
      <AbsoluteFill style={{transform: `scale(${pulse})`}}>
        <TransitionSeries>
          <TransitionSeries.Sequence durationInFrames={360}>
            <IntroScene />
          </TransitionSeries.Sequence>
          <TransitionSeries.Transition timing={linearTiming({durationInFrames: 20})} presentation={fade()} />

          <TransitionSeries.Sequence durationInFrames={330}>
            <ProblemScene />
          </TransitionSeries.Sequence>
          <TransitionSeries.Transition timing={linearTiming({durationInFrames: 24})} presentation={slide({direction: 'from-right'})} />

          <TransitionSeries.Sequence durationInFrames={450}>
            <MenuScene />
          </TransitionSeries.Sequence>
          <TransitionSeries.Transition timing={linearTiming({durationInFrames: 20})} presentation={fade()} />

          <TransitionSeries.Sequence durationInFrames={390}>
            <CheckoutScene />
          </TransitionSeries.Sequence>
          <TransitionSeries.Transition timing={linearTiming({durationInFrames: 24})} presentation={slide({direction: 'from-left'})} />

          <TransitionSeries.Sequence durationInFrames={450}>
            <DashboardScene />
          </TransitionSeries.Sequence>
          <TransitionSeries.Transition timing={linearTiming({durationInFrames: 20})} presentation={fade()} />

          <TransitionSeries.Sequence durationInFrames={360}>
            <FeatureGridScene />
          </TransitionSeries.Sequence>
          <TransitionSeries.Transition timing={linearTiming({durationInFrames: 20})} presentation={fade()} />

          <TransitionSeries.Sequence durationInFrames={420}>
            <OutroScene />
          </TransitionSeries.Sequence>
        </TransitionSeries>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
