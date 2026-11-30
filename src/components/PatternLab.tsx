import { Dices, RefreshCw, RotateCcw, Sparkles } from 'lucide-react';
import { PRESETS } from '../state/defaults';

interface PatternLabProps {
  seed: string;
  onSeed: (seed: string) => void;
  onGenerate: () => void;
  onNewSeed: () => void;
  onPreset: (id: string) => void;
  onReset: () => void;
}

export function PatternLab({ seed, onSeed, onGenerate, onNewSeed, onPreset, onReset }: PatternLabProps) {
  return (
    <section className="pattern-lab" aria-labelledby="pattern-lab-title">
      <div className="preset-area"><div className="panel-heading compact"><div><span className="section-index">STARTING POINTS</span><h2 id="pattern-lab-title">Pattern library</h2></div></div><div className="preset-list">{PRESETS.map((preset) => <button type="button" className="preset-button" key={preset.id} onClick={() => onPreset(preset.id)}><Sparkles size={15} aria-hidden="true" /><span><strong>{preset.name}</strong><small>{preset.subtitle}</small></span></button>)}</div></div>
      <div className="generator-area">
        <div className="generator-copy"><span className="section-index">DETERMINISTIC GENERATOR</span><h2>Same seed. Same rhythm.</h2><p>Four interlocking cycles, rebuilt exactly from this phrase.</p></div>
        <form className="seed-form" onSubmit={(event) => { event.preventDefault(); onGenerate(); }}>
          <label><span className="control-label">Pattern seed</span><input type="text" required maxLength={32} value={seed} onChange={(event) => onSeed(event.target.value)} placeholder="Enter a seed" /></label>
          <button type="submit" className="button button-primary"><Dices size={17} aria-hidden="true" /> Generate</button>
          <button type="button" className="icon-button new-seed" onClick={onNewSeed} aria-label="Create and generate from a new random seed" title="New random seed"><RefreshCw size={17} aria-hidden="true" /></button>
        </form>
      </div>
      <button type="button" className="text-button reset-button" onClick={onReset}><RotateCcw size={15} aria-hidden="true" /> Reset studio</button>
    </section>
  );
}
