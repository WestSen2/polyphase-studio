import { Minus, Pause, Play, Plus, Square, Volume2 } from 'lucide-react';

interface TransportProps {
  bpm: number;
  swing: number;
  masterVolume: number;
  isPlaying: boolean;
  onToggle: () => void;
  onStop: () => void;
  onBpm: (bpm: number) => void;
  onSwing: (swing: number) => void;
  onMaster: (volume: number) => void;
}

export function Transport(props: TransportProps) {
  return (
    <section className="transport" aria-label="Transport controls">
      <div className="transport-playback">
        <button type="button" className={`play-button ${props.isPlaying ? 'is-playing' : ''}`} onClick={props.onToggle} aria-label={props.isPlaying ? 'Pause rhythm' : 'Play rhythm'}>
          {props.isPlaying ? <Pause size={21} fill="currentColor" aria-hidden="true" /> : <Play size={21} fill="currentColor" aria-hidden="true" />}
          <span>{props.isPlaying ? 'Pause' : 'Play'}</span>
        </button>
        <button type="button" className="icon-button stop-button" onClick={props.onStop} disabled={!props.isPlaying} aria-label="Stop and reset playhead"><Square size={16} fill="currentColor" aria-hidden="true" /></button>
      </div>
      <div className="tempo-control">
        <span className="control-label">Tempo</span>
        <div className="tempo-input-wrap">
          <button type="button" className="icon-button" aria-label="Decrease tempo" disabled={props.bpm <= 40} onClick={() => props.onBpm(props.bpm - 1)}><Minus size={15} aria-hidden="true" /></button>
          <label><input aria-label="Tempo in BPM" type="number" min="40" max="220" value={props.bpm} onChange={(event) => { const value = Number(event.target.value); if (Number.isFinite(value)) props.onBpm(value); }} /><span>BPM</span></label>
          <button type="button" className="icon-button" aria-label="Increase tempo" disabled={props.bpm >= 220} onClick={() => props.onBpm(props.bpm + 1)}><Plus size={15} aria-hidden="true" /></button>
        </div>
      </div>
      <label className="range-control swing-control">
        <span className="range-heading"><span className="control-label">Swing</span><output>{Math.round(props.swing * 100)}%</output></span>
        <input type="range" min="0" max="65" step="1" value={Math.round(props.swing * 100)} onChange={(event) => props.onSwing(Number(event.target.value) / 100)} />
      </label>
      <label className="range-control master-control">
        <span className="range-heading"><span className="control-label"><Volume2 size={13} aria-hidden="true" /> Master</span><output>{Math.round(props.masterVolume * 100)}</output></span>
        <input type="range" min="0" max="100" step="1" value={Math.round(props.masterVolume * 100)} onChange={(event) => props.onMaster(Number(event.target.value) / 100)} />
      </label>
      <div className="engine-status"><span className={props.isPlaying ? 'status-dot live' : 'status-dot'} /><span>{props.isPlaying ? 'Audio clock running' : 'Audio ready on play'}</span></div>
    </section>
  );
}
