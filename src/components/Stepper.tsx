import { Minus, Plus } from 'lucide-react';

interface StepperProps {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  format?: (value: number) => string;
}

export function Stepper({ label, value, min, max, onChange, format }: StepperProps) {
  return (
    <div className="stepper">
      <span className="control-label">{label}</span>
      <div className="stepper-control">
        <button type="button" className="icon-button" aria-label={`Decrease ${label}`} disabled={value <= min} onClick={() => onChange(value - 1)}>
          <Minus size={16} aria-hidden="true" />
        </button>
        <output aria-live="polite" aria-label={`${label} value`}>{format ? format(value) : value}</output>
        <button type="button" className="icon-button" aria-label={`Increase ${label}`} disabled={value >= max} onClick={() => onChange(value + 1)}>
          <Plus size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
