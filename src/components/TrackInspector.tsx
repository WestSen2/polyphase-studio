import { Trash2 } from 'lucide-react';
import { euclidean, patternToString } from '../rhythm/euclidean';
import { LIMITS, SOUND_IDS } from '../state/types';
import type { RhythmTrack } from '../state/types';
import { Stepper } from './Stepper';

interface TrackInspectorProps {
  track: RhythmTrack;
  trackCount: number;
  onPatch: (patch: Partial<RhythmTrack>) => void;
  onRemove: () => void;
}

export function TrackInspector({ track, trackCount, onPatch, onRemove }: TrackInspectorProps) {
  const pattern = euclidean(track.steps, track.pulses, track.rotation);
  return (
    <section className="inspector-panel" style={{ '--track-color': track.color } as React.CSSProperties}>
      <div className="panel-heading compact inspector-title">
        <div><span className="section-index">TRACK INSPECTOR</span><h2>Shape the cycle</h2></div>
        <button type="button" className="icon-button danger-button" onClick={onRemove} disabled={trackCount <= 1} aria-label={`Delete ${track.name}`} title={trackCount <= 1 ? 'At least one track is required' : 'Delete track'}><Trash2 size={16} aria-hidden="true" /></button>
      </div>
      <div className="identity-controls">
        <label><span className="control-label">Name</span><input type="text" maxLength={20} value={track.name} onChange={(event) => onPatch({ name: event.target.value })} /></label>
        <label><span className="control-label">Voice</span><select value={track.sound} onChange={(event) => onPatch({ sound: event.target.value as RhythmTrack['sound'] })}>{SOUND_IDS.map((sound) => <option key={sound} value={sound}>{sound[0].toUpperCase() + sound.slice(1)}</option>)}</select></label>
      </div>
      <div className="pattern-steppers">
        <Stepper label="Pulses" value={track.pulses} min={0} max={track.steps} onChange={(pulses) => onPatch({ pulses })} />
        <Stepper label="Steps" value={track.steps} min={LIMITS.steps.min} max={LIMITS.steps.max} onChange={(steps) => onPatch({ steps })} />
        <Stepper label="Rotate" value={track.rotation} min={-track.steps} max={track.steps} format={(value) => value > 0 ? `+${value}` : String(value)} onChange={(rotation) => onPatch({ rotation })} />
      </div>
      <div className="pattern-readout"><div className="pattern-meta"><span>E({track.pulses},{track.steps})</span><span>{track.pulses} pulses / {track.steps - track.pulses} rests</span></div><code aria-label={`Pattern ${patternToString(pattern)}`}>{patternToString(pattern)}</code><div className="pattern-cells" aria-hidden="true">{pattern.map((active, index) => <i key={index} className={active ? 'active' : ''} />)}</div></div>
      <div className="sound-shaping">
        <Range label="Level" value={track.volume} min={0} max={1} display={`${Math.round(track.volume * 100)}%`} onChange={(volume) => onPatch({ volume })} />
        <Range label="Pitch" value={track.tune} min={0.5} max={2} step={0.01} display={`${track.tune.toFixed(2)}×`} onChange={(tune) => onPatch({ tune })} />
        <Range label="Decay" value={track.decay} min={0.05} max={1.5} step={0.01} display={`${Math.round(track.decay * 1000)} ms`} onChange={(decay) => onPatch({ decay })} />
        <Range label="Pan" value={track.pan} min={-1} max={1} step={0.01} display={track.pan === 0 ? 'Center' : `${Math.round(Math.abs(track.pan) * 100)} ${track.pan < 0 ? 'L' : 'R'}`} onChange={(pan) => onPatch({ pan })} />
      </div>
    </section>
  );
}

interface RangeProps { label: string; value: number; min: number; max: number; step?: number; display: string; onChange: (value: number) => void }
function Range({ label, value, min, max, step = 0.01, display, onChange }: RangeProps) {
  return <label className="range-control inspector-range"><span className="range-heading"><span className="control-label">{label}</span><output>{display}</output></span><input type="range" aria-label={label} min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} /></label>;
}
