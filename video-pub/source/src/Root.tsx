import React from 'react';
import { Composition } from 'remotion';
import { Pub } from './Pub';
import T from '../timeline.json';

export const Root: React.FC = () => (
  <Composition id="Pub60" component={Pub} durationInFrames={T.total} fps={T.fps} width={1920} height={1080} />
);
