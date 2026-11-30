import { CircleHelp, Download, Github, Share2 } from 'lucide-react';

interface HeaderProps {
  onShare: () => void;
  onExport: () => void;
  onGuide: () => void;
}

export function Header({ onShare, onExport, onGuide }: HeaderProps) {
  return (
    <header className="app-header">
      <a className="brand" href="#studio" aria-label="Polyphase home">
        <svg className="brand-mark" viewBox="0 0 44 44" aria-hidden="true">
          <circle cx="22" cy="22" r="16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2 5" />
          <circle cx="22" cy="22" r="9" fill="none" stroke="currentColor" strokeWidth="1.5" opacity=".45" />
          <circle cx="22" cy="6" r="3.5" fill="currentColor" />
          <circle cx="36" cy="27" r="2.5" fill="#ff8466" />
        </svg>
        <span><strong>POLYPHASE</strong><small>Euclidean rhythm studio</small></span>
      </a>
      <nav className="header-actions" aria-label="Project actions">
        <a className="text-button github-link" href="https://github.com/WestSen2/polyphase-studio" target="_blank" rel="noreferrer">
          <Github size={17} aria-hidden="true" /><span>Source</span>
        </a>
        <button type="button" className="text-button" onClick={onGuide}><CircleHelp size={17} aria-hidden="true" /><span>Guide</span></button>
        <button type="button" className="text-button" onClick={onShare}><Share2 size={17} aria-hidden="true" /><span>Share</span></button>
        <button type="button" className="button button-secondary export-button" onClick={onExport}><Download size={17} aria-hidden="true" /><span>Export MIDI</span></button>
      </nav>
    </header>
  );
}
