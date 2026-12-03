import React from 'react';
import {Audio, Composition, Sequence, staticFile} from 'remotion';
import {FPS, HEIGHT, PRELUDE_SEC, WIDTH, beatToFrame} from './lib/beats';
import {PV} from './PV';
import {Intro} from './scenes/Intro';

// Audio: "LOGIC MAGIC" Prod.Ucchii0 (free version, credit required).
// public/audio/pv.wav is built from logic_magic.wav by scripts/make-audio.sh (it starts with the silent prelude).
const PV_SECONDS = PRELUDE_SEC + 240;

const IntroWithAudio: React.FC = () => (
  <>
    <Intro />
    <Sequence from={PRELUDE_SEC * FPS}>
      <Audio src={staticFile('audio/logic_magic.wav')} />
    </Sequence>
  </>
);

const PVWithAudio: React.FC = () => (
  <>
    <PV />
    <Audio src={staticFile('audio/pv.wav')} />
  </>
);

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="PV"
      component={PVWithAudio}
      durationInFrames={Math.floor(PV_SECONDS * FPS)}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
    <Composition
      id="Intro"
      component={IntroWithAudio}
      durationInFrames={Math.ceil(beatToFrame(64.5))}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
    />
  </>
);
