import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

interface GuideDialogProps { open: boolean; onClose: () => void }

export function GuideDialog({ open, onClose }: GuideDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog ref={ref} className="guide-dialog" onCancel={(event) => { event.preventDefault(); onClose(); }} onClose={onClose} onClick={(event) => { if (event.target === ref.current) onClose(); }} aria-labelledby="guide-title">
      <div className="dialog-content">
        <div className="panel-heading"><div><span className="section-index">FIELD MANUAL</span><h2 id="guide-title">Make time interlock.</h2></div><button type="button" className="icon-button" onClick={onClose} aria-label="Close guide"><X size={19} aria-hidden="true" /></button></div>
        <p className="guide-intro">Each ring repeats at its own length. Pulses are distributed as evenly as possible across the steps, so small changes create entirely new families of groove.</p>
        <ol className="guide-steps"><li><strong>Shape a ring.</strong><span>Select a track, then change pulses, steps, and rotation. Rotation shifts the whole pattern without changing its density.</span></li><li><strong>Find a voice.</strong><span>Audition any step, choose a synthesized drum, and tune its pitch, decay, level, and stereo position.</span></li><li><strong>Take it with you.</strong><span>Share a self-contained URL or export four bars as a format-1 Standard MIDI File for your DAW.</span></li></ol>
        <div className="shortcut-section"><h3>Keyboard controls</h3><dl className="shortcuts"><div><dt><kbd>Space</kbd></dt><dd>Play / pause</dd></div><div><dt><kbd>1</kbd>–<kbd>6</kbd></dt><dd>Select a track</dd></div><div><dt><kbd>M</kbd></dt><dd>Mute selected track</dd></div><div><dt><kbd>S</kbd></dt><dd>Solo selected track</dd></div><div><dt><kbd>R</kbd></dt><dd>New random pattern</dd></div><div><dt><kbd>E</kbd></dt><dd>Export MIDI</dd></div><div><dt><kbd>?</kbd></dt><dd>Open this guide</dd></div><div><dt><kbd>Esc</kbd></dt><dd>Close this guide</dd></div></dl></div>
        <p className="guide-note"><strong>Audio note:</strong> Browsers require a click or key press before sound can begin. Polyphase never autoplays. All pattern data stays in your browser unless you share it.</p>
      </div>
    </dialog>
  );
}
