import {Composition} from 'remotion';
import {MarwadiCanteenPromo} from './MarwadiCanteenPromo';
import {DURATION, FPS, HEIGHT, WIDTH} from './theme';

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="MarwadiCanteenPromo"
      component={MarwadiCanteenPromo}
      durationInFrames={DURATION}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
  );
};
