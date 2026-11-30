import { Plus, Volume2 } from 'lucide-react';
import { LIMITS } from '../state/types';
import type { RhythmTrack } from '../state/types';

interface TrackListProps {
  tracks: RhythmTrack[];
  selectedTrackId: string;
  onSelect: (id: string) => void;
  onPatch: (id: string, patch: Partial<RhythmTrack>) => void;
  onAdd: () => void;
  onAudition: (track: RhythmTrack) => void;
}

export function TrackList({ tracks, selectedTrackId, onSelect, onPatch, onAdd, onAudition }: TrackListProps) {
  return (
    <section className="track-list-panel">
      <div className="panel-heading compact"><div><span className="section-index">VOICES</span><h2>Rhythm tracks</h2></div><button type="button" className="icon-button add-track" onClick={onAdd} disabled={tracks.length >= LIMITS.tracks.max} aria-label="Add rhythm track" title={tracks.length >= LIMITS.tracks.max ? 'Six track limit reached' : 'Add rhythm track'}><Plus size={18} aria-hidden="true" /></button></div>
      <div className="track-list">
        {tracks.map((track, index) => (
          <div key={track.id} className={`track-row ${track.id === selectedTrackId ? 'selected' : ''} ${track.muted ? 'muted' : ''}`} style={{ '--track-color': track.color } as React.CSSProperties}>
            <button type="button" className="track-select" onClick={() => onSelect(track.id)} aria-pressed={track.id === selectedTrackId}>
              <span className="track-number">{String(index + 1).padStart(2, '0')}</span>
              <span className="track-color-dot" />
              <span className="track-identity"><strong>{track.name}</strong><small>E({track.pulses},{track.steps}) · {track.sound}</small></span>
            </button>
            <button type="button" className="mini-button audition-button" aria-label={`Audition ${track.name}`} title="Audition sound" onClick={() => onAudition(track)}><Volume2 size={15} aria-hidden="true" /></button>
            <button type="button" className={`mini-button ${track.muted ? 'engaged' : ''}`} aria-label={`${track.muted ? 'Unmute' : 'Mute'} ${track.name}`} aria-pressed={track.muted} onClick={() => onPatch(track.id, { muted: !track.muted })}>M</button>
            <button type="button" className={`mini-button ${track.solo ? 'engaged solo' : ''}`} aria-label={`${track.solo ? 'Unsolo' : 'Solo'} ${track.name}`} aria-pressed={track.solo} onClick={() => onPatch(track.id, { solo: !track.solo })}>S</button>
          </div>
        ))}
      </div>
    </section>
  );
}
