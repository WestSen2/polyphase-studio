import { useEffect, useReducer, useState } from 'react';
import { studioReducer } from '../state/reducer';
import { initialState, saveStoredState } from '../state/serialization';

export function useStudioState() {
  const [state, dispatch] = useReducer(studioReducer, undefined, () =>
    initialState(typeof window === 'undefined' ? undefined : window.localStorage, window.location.hash),
  );
  const [selectedTrackId, setSelectedTrackId] = useState(state.tracks[0].id);

  useEffect(() => {
    const timeout = window.setTimeout(() => saveStoredState(window.localStorage, state), 180);
    return () => window.clearTimeout(timeout);
  }, [state]);

  useEffect(() => {
    if (!state.tracks.some((track) => track.id === selectedTrackId)) {
      setSelectedTrackId(state.tracks[0].id);
    }
  }, [state.tracks, selectedTrackId]);

  return { state, dispatch, selectedTrackId, setSelectedTrackId };
}
