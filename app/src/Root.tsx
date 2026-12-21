import React from 'react';
import {Composition} from 'remotion';
import {Hook} from './Hook';
import {Full, TOTAL} from './Full';
import {Full as FullVideo1, TOTAL as TOTAL1} from './Full-video1';

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Hook" component={Hook} durationInFrames={210} fps={30} width={1080} height={1920} />
    <Composition id="Full" component={Full} durationInFrames={Math.ceil(TOTAL * 30)} fps={30} width={1080} height={1920} />
    <Composition id="Full1" component={FullVideo1} durationInFrames={Math.ceil(TOTAL1 * 30)} fps={30} width={1080} height={1920} />
  </>
);
