import { euclidean } from '../rhythm/euclidean';
import { fullCycleLength } from '../rhythm/cycle';
import type { RhythmTrack } from '../state/types';

interface RadialSequencerProps {
  tracks: RhythmTrack[];
  currentStep: number;
  selectedTrackId: string;
  bpm: number;
  onSelect: (id: string) => void;
  onAudition: (track: RhythmTrack) => void;
}

const point = (angle: number, radius: number) => ({ x: 310 + Math.cos(angle) * radius, y: 310 + Math.sin(angle) * radius });

export function RadialSequencer({ tracks, currentStep, selectedTrackId, bpm, onSelect, onAudition }: RadialSequencerProps) {
  const cycle = fullCycleLength(tracks.map((track) => track.steps));
  return (
    <section className="visual-panel" aria-label="Circular rhythm sequencer">
      <div className="panel-heading visual-heading">
        <div><span className="section-index">LIVE GEOMETRY</span><h2>Phase field</h2></div>
        <div className="cycle-readout"><span>FULL CYCLE</span><strong>{cycle.toLocaleString()} <small>steps</small></strong></div>
      </div>
      <div className="radial-stage">
        <svg className="radial-svg" viewBox="0 0 620 620" role="group" aria-label="Rhythm rings. Activate a step to select its track and audition its sound.">
          <circle cx="310" cy="310" r="292" className="outer-guide" />
          {Array.from({ length: 64 }, (_, index) => {
            const angle = index / 64 * Math.PI * 2 - Math.PI / 2;
            const start = point(angle, 286);
            const end = point(angle, index % 4 === 0 ? 294 : 290);
            return <line key={index} x1={start.x} y1={start.y} x2={end.x} y2={end.y} className="outer-tick" />;
          })}
          {[...tracks].reverse().map((track, reverseIndex) => {
            const index = tracks.length - 1 - reverseIndex;
            const radius = tracks.length === 1 ? 210 : 260 - index * (160 / (tracks.length - 1));
            const pattern = euclidean(track.steps, track.pulses, track.rotation);
            const isSelected = track.id === selectedTrackId;
            return (
              <g key={track.id} className={`track-ring ${isSelected ? 'selected' : ''}`} style={{ '--track-color': track.color } as React.CSSProperties}>
                <circle cx="310" cy="310" r={radius} className="ring-guide" />
                {pattern.map((active, step) => {
                  const angle = step / track.steps * Math.PI * 2 - Math.PI / 2;
                  const start = point(angle, radius - (active ? 12 : 8));
                  const end = point(angle, radius + (active ? 12 : 8));
                  const isCurrent = currentStep >= 0 && currentStep % track.steps === step;
                  const activate = () => { onSelect(track.id); onAudition(track); };
                  return (
                    <g key={step} className={`step ${active ? 'active' : ''} ${isCurrent ? 'current' : ''}`} role="button" tabIndex={0} aria-label={`${track.name}, step ${step + 1}, ${active ? 'pulse' : 'rest'}. Audition sound.`} onClick={activate} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); activate(); } }}>
                      <line x1={start.x} y1={start.y} x2={end.x} y2={end.y} className="step-hit-area" />
                      <line x1={start.x} y1={start.y} x2={end.x} y2={end.y} className="step-mark" />
                    </g>
                  );
                })}
                <text x="310" y={310 - radius - 22} textAnchor="middle" className="ring-label">{String(index + 1).padStart(2, '0')} · E({track.pulses},{track.steps})</text>
              </g>
            );
          })}
          <circle cx="310" cy="310" r="70" className="center-disc" />
          <circle cx="310" cy="310" r="60" className="center-guide" />
        </svg>
        <div className="radial-center" aria-hidden="true">
          <span>{currentStep >= 0 ? 'NOW PLAYING' : 'READY'}</span>
          <strong>{currentStep >= 0 ? String(currentStep + 1).padStart(3, '0') : '000'}</strong>
          <small>{bpm} BPM · 1/16</small>
        </div>
      </div>
      <div className="visual-footer"><span><i className="legend-mark pulse" /> Pulse</span><span><i className="legend-mark rest" /> Rest</span><span className="visual-hint">Select any step to audition its voice</span></div>
    </section>
  );
}
