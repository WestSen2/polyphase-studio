import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { GuideDialog } from './components/GuideDialog';
import { Header } from './components/Header';
import { PatternLab } from './components/PatternLab';
import { RadialSequencer } from './components/RadialSequencer';
import { TrackInspector } from './components/TrackInspector';
import { TrackList } from './components/TrackList';
import { Transport } from './components/Transport';
import { useAudioEngine } from './hooks/useAudioEngine';
import { useStudioState } from './hooks/useStudioState';
import { downloadMidi } from './midi/download';
import { exportMidi } from './midi/exportMidi';
import { randomSeed } from './rhythm/random';
import { createAdditionalTrack, createDefaultState, generateRandomState, PRESETS } from './state/defaults';
import { shareUrl } from './state/serialization';
import type { RhythmTrack } from './state/types';
import './App.css';

async function copyText(value: string): Promise<boolean> {
  if (navigator.clipboard && window.isSecureContext) {
    try { await navigator.clipboard.writeText(value); return true; } catch { /* Use the DOM fallback. */ }
  }
  const field = document.createElement('textarea');
  field.value = value;
  field.style.position = 'fixed';
  field.style.opacity = '0';
  document.body.appendChild(field);
  field.select();
  const copied = document.execCommand('copy');
  field.remove();
  return copied;
}

export default function App() {
  const { state, dispatch, selectedTrackId, setSelectedTrackId } = useStudioState();
  const [toast, setToast] = useState('');
  const [guideOpen, setGuideOpen] = useState(false);
  const toastTimer = useRef<number | undefined>(undefined);
  const notify = useCallback((message: string) => {
    window.clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = window.setTimeout(() => setToast(''), 3200);
  }, []);
  const { isPlaying, currentStep, stop, toggle, audition } = useAudioEngine(state, notify);
  const selectedTrack = state.tracks.find((track) => track.id === selectedTrackId) ?? state.tracks[0];

  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  const patchTrack = useCallback((id: string, patch: Partial<RhythmTrack>) => {
    dispatch({ type: 'update-track', id, patch });
  }, [dispatch]);

  const generate = useCallback((seed: string) => {
    const cleanSeed = seed.trim();
    if (!cleanSeed) { notify('Enter a seed before generating.'); return; }
    dispatch({ type: 'replace', state: generateRandomState(cleanSeed) });
    notify(`Generated “${cleanSeed}”. Run it again for the exact same pattern.`);
  }, [dispatch, notify]);

  const newSeed = useCallback(() => generate(randomSeed()), [generate]);

  const exportPattern = useCallback(() => {
    try {
      const bytes = exportMidi(state, 4);
      downloadMidi(bytes, state.bpm);
      notify(`MIDI exported: four bars at ${state.bpm} BPM.`);
    } catch (error) {
      notify(error instanceof Error ? error.message : 'MIDI export failed.');
    }
  }, [state, notify]);

  const share = useCallback(async () => {
    const url = shareUrl(state, window.location);
    window.history.replaceState(null, '', url);
    const copied = await copyText(url);
    notify(copied ? 'Share link copied. It contains the complete studio state.' : 'Share URL is ready in your address bar.');
  }, [state, notify]);

  const addTrack = useCallback(() => {
    const id = typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : `track-${Date.now()}`;
    dispatch({ type: 'add-track', track: createAdditionalTrack(state.tracks.length, id) });
    setSelectedTrackId(id);
    notify('New rhythm track added.');
  }, [state.tracks.length, dispatch, setSelectedTrackId, notify]);

  const loadPreset = useCallback((id: string) => {
    const preset = PRESETS.find((candidate) => candidate.id === id);
    if (!preset) return;
    dispatch({ type: 'replace', state: preset.create() });
    notify(`${preset.name} preset loaded.`);
  }, [dispatch, notify]);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as Element | null;
      if (event.key === '?' && !target?.closest('input,textarea')) { event.preventDefault(); setGuideOpen(true); return; }
      if (guideOpen || target?.closest('input,textarea,select,button,[role="button"],[contenteditable="true"]')) return;
      const key = event.key.toLowerCase();
      if (event.code === 'Space') { event.preventDefault(); toggle(); }
      else if (/^[1-6]$/.test(key)) {
        const track = state.tracks[Number(key) - 1];
        if (track) { event.preventDefault(); setSelectedTrackId(track.id); }
      } else if (key === 'm') { event.preventDefault(); patchTrack(selectedTrack.id, { muted: !selectedTrack.muted }); }
      else if (key === 's') { event.preventDefault(); patchTrack(selectedTrack.id, { solo: !selectedTrack.solo }); }
      else if (key === 'r') { event.preventDefault(); newSeed(); }
      else if (key === 'e') { event.preventDefault(); exportPattern(); }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [guideOpen, toggle, state.tracks, selectedTrack, patchTrack, newSeed, exportPattern, setSelectedTrackId]);

  return (
    <div className="app-shell">
      <Header onShare={() => void share()} onExport={exportPattern} onGuide={() => setGuideOpen(true)} />
      <main id="studio">
        <h1 className="sr-only">Polyphase Euclidean rhythm studio</h1>
        <Transport bpm={state.bpm} swing={state.swing} masterVolume={state.masterVolume} isPlaying={isPlaying} onToggle={toggle} onStop={stop} onBpm={(bpm) => dispatch({ type: 'set-bpm', bpm })} onSwing={(swing) => dispatch({ type: 'set-swing', swing })} onMaster={(volume) => dispatch({ type: 'set-master', volume })} />
        <div className="studio-grid">
          <RadialSequencer tracks={state.tracks} currentStep={currentStep} selectedTrackId={selectedTrack.id} bpm={state.bpm} onSelect={setSelectedTrackId} onAudition={(track) => void audition(track)} />
          <aside className="right-rail" aria-label="Track editing">
            <TrackList tracks={state.tracks} selectedTrackId={selectedTrack.id} onSelect={setSelectedTrackId} onPatch={patchTrack} onAdd={addTrack} onAudition={(track) => void audition(track)} />
            <TrackInspector track={selectedTrack} trackCount={state.tracks.length} onPatch={(patch) => patchTrack(selectedTrack.id, patch)} onRemove={() => { dispatch({ type: 'remove-track', id: selectedTrack.id }); notify('Track removed.'); }} />
          </aside>
        </div>
        <PatternLab seed={state.seed} onSeed={(seed) => dispatch({ type: 'set-seed', seed })} onGenerate={() => generate(state.seed)} onNewSeed={newSeed} onPreset={loadPreset} onReset={() => { dispatch({ type: 'replace', state: createDefaultState() }); notify('Studio reset to Polyverse.'); }} />
      </main>
      <footer className="app-footer"><span>POLYPHASE / BROWSER INSTRUMENT 01</span><span>No samples · No tracking · Your patterns stay yours</span><a href="https://github.com/WestSen2/polyphase-studio/blob/main/docs/architecture.md" target="_blank" rel="noreferrer">How the clock works ↗</a></footer>
      <GuideDialog open={guideOpen} onClose={() => setGuideOpen(false)} />
      <div className={`toast ${toast ? 'visible' : ''}`} role="status" aria-live="polite"><CheckCircle2 size={18} aria-hidden="true" /><span>{toast}</span></div>
    </div>
  );
}
