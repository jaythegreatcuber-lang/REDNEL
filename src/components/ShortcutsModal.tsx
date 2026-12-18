import React from 'react';
import { X } from 'lucide-react';

interface ShortcutsModalProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUTS = [
  { key: '1-Finger Drag / LMB', action: 'Orbit Viewport (or Sculpt in Sculpt Mode)' },
  { key: '2-Finger Drag / Shift+Drag', action: 'Pan Camera' },
  { key: 'Pinch / Scroll Wheel', action: 'Zoom Viewport' },
  { key: 'G / R / S', action: 'Move (Grab) / Rotate / Scale Gizmo' },
  { key: 'Tab', action: 'Toggle Object Mode / Edit Mode' },
  { key: 'I', action: 'Insert Keyframe at Current Frame' },
  { key: 'Space', action: 'Play / Pause Timeline Animation' },
  { key: 'X / Delete', action: 'Delete Selected Object' },
  { key: 'Shift + D', action: 'Duplicate Selected Object' },
  { key: 'Ctrl + Z / Ctrl + Y', action: 'Undo / Redo' },
  { key: 'N / T', action: 'Toggle Sidebar (N) / Toolbar (T)' },
  { key: 'F12', action: 'Render Active Camera Image' },
];

export const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Blender Mobile Shortcuts"
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md bg-[#282828] border border-[#141414] rounded-[6px] shadow-2xl overflow-hidden text-[12px]">
        <div className="h-[34px] px-3 bg-[#1D1D1D] border-b border-[#111111] flex items-center justify-between">
          <span className="font-semibold text-[#E8E8E8]">
            Controls &amp; Shortcuts
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Shortcuts"
            className="p-1 rounded hover:bg-[#3A3A3A] text-[#CCCCCC]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-3 space-y-1.5 max-h-[70vh] overflow-y-auto">
          {SHORTCUTS.map((item) => (
            <div
              key={item.key}
              className="flex items-center justify-between gap-3 py-1.5 border-b border-[#343434] last:border-0"
            >
              <span className="text-[#D4D4D4]">{item.action}</span>
              <span className="font-mono text-[11px] text-[#E87D0D] bg-[#1D1D1D] border border-[#3B3B3B] px-2 py-0.5 rounded-[3px] whitespace-nowrap">
                {item.key}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
