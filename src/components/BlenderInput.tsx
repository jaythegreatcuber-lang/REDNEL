import React, { useState, useRef } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';

interface BlenderNumberFieldProps {
  label: string;
  value: number;
  onChange: (val: number) => void;
  step?: number;
  min?: number;
  max?: number;
  unit?: string;
  axisColor?: string;
  ariaLabel?: string;
}

export const BlenderNumberField: React.FC<BlenderNumberFieldProps> = ({
  label,
  value,
  onChange,
  step = 0.1,
  min = -10000,
  max = 10000,
  unit = '',
  axisColor,
  ariaLabel,
}) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const dragRef = useRef<{ startX: number; startVal: number; moved: boolean } | null>(null);

  const clampVal = (v: number) => Math.max(min, Math.min(max, v));

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (editing) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { startX: e.clientX, startVal: value, moved: false };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    if (Math.abs(dx) > 3) {
      dragRef.current.moved = true;
      const next = clampVal(
        Number((dragRef.current.startVal + dx * step * 0.35).toFixed(3))
      );
      onChange(next);
    }
  };

  const handlePointerUp = () => {
    if (dragRef.current && !dragRef.current.moved) {
      setDraft(String(Number(value.toFixed(3))));
      setEditing(true);
    }
    dragRef.current = null;
  };

  const commitDraft = () => {
    const parsed = parseFloat(draft);
    if (!Number.isNaN(parsed)) {
      onChange(clampVal(parsed));
    }
    setEditing(false);
  };

  return (
    <div className="flex items-center h-[24px] rounded-[3px] bg-[#1D1D1D] border border-[#3B3B3B] overflow-hidden text-[11px] hover:border-[#585858] transition-colors">
      {axisColor ? (
        <span
          className="w-[3px] h-full shrink-0"
          style={{ backgroundColor: axisColor }}
          aria-hidden="true"
        />
      ) : null}
      <span className="px-1.5 text-[#A5A5A5] select-none shrink-0 font-medium">
        {label}
      </span>
      {editing ? (
        <input
          type="number"
          step={step}
          value={draft}
          aria-label={ariaLabel ?? label}
          autoFocus
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commitDraft}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commitDraft();
            if (e.key === 'Escape') setEditing(false);
          }}
          className="w-full h-full bg-[#151515] text-right pr-1.5 text-[#F0F0F0] font-mono tabular-nums outline-none text-[11px]"
        />
      ) : (
        <div
          role="spinbutton"
          tabIndex={0}
          aria-label={ariaLabel ?? label}
          aria-valuenow={value}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onKeyDown={(e) => {
            if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
              e.preventDefault();
              onChange(clampVal(Number((value + step).toFixed(3))));
            } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
              e.preventDefault();
              onChange(clampVal(Number((value - step).toFixed(3))));
            } else if (e.key === 'Enter') {
              setDraft(String(Number(value.toFixed(3))));
              setEditing(true);
            }
          }}
          className="flex-1 h-full flex items-center justify-end pr-1.5 text-[#E8E8E8] font-mono tabular-nums cursor-ew-resize select-none"
        >
          {value.toFixed(2)}
          {unit}
        </div>
      )}
    </div>
  );
};

interface BlenderSectionProps {
  title: string;
  defaultOpen?: boolean;
  icon?: React.ReactNode;
  children: React.ReactNode;
}

export const BlenderSection: React.FC<BlenderSectionProps> = ({
  title,
  defaultOpen = true,
  icon,
  children,
}) => {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="bg-[#343434] border border-[#242424] rounded-[4px] overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="w-full flex items-center gap-1.5 px-2 py-1.5 text-left text-[11px] font-semibold text-[#E2E2E2] bg-[#383838] hover:bg-[#414141] transition-colors"
      >
        {open ? (
          <ChevronDown className="w-3.5 h-3.5 text-[#B0B0B0] shrink-0" />
        ) : (
          <ChevronRight className="w-3.5 h-3.5 text-[#B0B0B0] shrink-0" />
        )}
        {icon && <span className="text-[#C8C8C8] shrink-0">{icon}</span>}
        <span className="truncate">{title}</span>
      </button>
      {open && <div className="p-2 space-y-2 bg-[#2E2E2E]">{children}</div>}
    </div>
  );
};

interface BlenderSliderRowProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (val: number) => void;
  unit?: string;
}

export const BlenderSliderRow: React.FC<BlenderSliderRowProps> = ({
  label,
  value,
  min,
  max,
  step = 0.01,
  onChange,
  unit = '',
}) => {
  const pct = Math.max(0, Math.min(100, ((value - min) / (max - min || 1)) * 100));
  return (
    <div className="grid grid-cols-[90px_1fr] items-center gap-2 text-[11px]">
      <span className="text-[#C4C4C4] truncate text-right">{label}</span>
      <div className="relative h-[22px] bg-[#1F1F1F] border border-[#3C3C3C] rounded-[3px] overflow-hidden flex items-center">
        <div
          className="absolute inset-y-0 left-0 bg-[#4772B3]/70 pointer-events-none"
          style={{ width: `${pct}%` }}
        />
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          aria-label={label}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="relative z-10 w-full h-full opacity-0 cursor-ew-resize"
        />
        <span className="absolute right-2 text-[11px] font-mono tabular-nums text-[#EFEFEF] pointer-events-none">
          {value.toFixed(step >= 1 ? 0 : 2)}
          {unit}
        </span>
      </div>
    </div>
  );
};
