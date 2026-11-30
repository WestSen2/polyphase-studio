import { describe, expect, it } from 'vitest';
import { createDefaultTracks } from '../state/defaults';
import { isTrackAudible } from './audibility';

describe('mute and solo resolution', () => {
  it('plays unmuted tracks when no solo is active', () => {
    const tracks = createDefaultTracks();
    expect(isTrackAudible(tracks[0], tracks)).toBe(true);
    tracks[0].muted = true;
    expect(isTrackAudible(tracks[0], tracks)).toBe(false);
  });

  it('silences every non-solo track when any solo is active', () => {
    const tracks = createDefaultTracks();
    tracks[2].solo = true;
    expect(isTrackAudible(tracks[2], tracks)).toBe(true);
    expect(isTrackAudible(tracks[0], tracks)).toBe(false);
    tracks[2].muted = true;
    expect(isTrackAudible(tracks[2], tracks)).toBe(false);
  });
});
