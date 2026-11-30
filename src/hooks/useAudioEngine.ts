import { useCallback, useEffect, useRef, useState } from 'react';
import { AudioEngine } from '../audio/engine';
import type { RhythmTrack, StudioState } from '../state/types';

export function useAudioEngine(state: StudioState, onError: (message: string) => void) {
  const engineRef = useRef<AudioEngine | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentStep, setCurrentStep] = useState(-1);

  const getEngine = useCallback(() => {
    if (!engineRef.current) engineRef.current = new AudioEngine(state, { onStep: setCurrentStep });
    return engineRef.current;
  }, [state]);

  useEffect(() => {
    engineRef.current?.updateState(state);
  }, [state]);

  useEffect(() => () => engineRef.current?.dispose(), []);

  const stop = useCallback(() => {
    engineRef.current?.stop();
    setIsPlaying(false);
    setCurrentStep(-1);
  }, []);

  const start = useCallback(async () => {
    try {
      await getEngine().start();
      setIsPlaying(true);
    } catch (error) {
      setIsPlaying(false);
      onError(error instanceof Error ? error.message : 'Audio could not be started.');
    }
  }, [getEngine, onError]);

  const toggle = useCallback(() => {
    if (isPlaying) {
      engineRef.current?.pause();
      setIsPlaying(false);
      setCurrentStep(-1);
    } else void start();
  }, [isPlaying, start]);

  const audition = useCallback(async (track: RhythmTrack) => {
    try {
      await getEngine().audition(track);
    } catch (error) {
      onError(error instanceof Error ? error.message : 'Audio could not be started.');
    }
  }, [getEngine, onError]);

  return { isPlaying, currentStep, start, stop, toggle, audition };
}
