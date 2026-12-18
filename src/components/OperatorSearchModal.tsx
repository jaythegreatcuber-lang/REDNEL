import React, { useState, useMemo } from 'react';
import { Search, X, CornerDownLeft } from 'lucide-react';

export interface BlenderOperatorItem {
  id: string;
  category: string;
  label: string;
  shortcut?: string;
  run: () => void;
}

interface OperatorSearchModalProps {
  open: boolean;
  operators: BlenderOperatorItem[];
  onClose: () => void;
}

export const OperatorSearchModal: React.FC<OperatorSearchModalProps> = ({
  open,
  operators,
  onClose,
}) => {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return operators.slice(0, 18);
    return operators
      .filter(
        (op) =>
          op.label.toLowerCase().includes(q) ||
          op.category.toLowerCase().includes(q)
      )
      .slice(0, 20);
  }, [operators, query]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Blender Operator Search"
      className="fixed inset-0 z-50 bg-black/65 flex items-start justify-center pt-[10vh] px-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg bg-[#232323] border border-[#121212] rounded-[6px] shadow-2xl overflow-hidden text-[12px]">
        {/* Search Input Row */}
        <div className="flex items-center gap-2 px-3 py-2.5 bg-[#1D1D1D] border-b border-[#343434]">
          <Search className="w-4 h-4 text-[#E87D0D] shrink-0" />
          <input
            type="text"
            value={query}
            autoFocus
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose();
              if (e.key === 'Enter' && filtered[0]) {
                filtered[0].run();
                setQuery('');
                onClose();
              }
            }}
            placeholder="Search Blender Operators (e.g. Suzanne, Subdivide, MCP, Render)..."
            aria-label="Search Blender Operators"
            className="flex-1 bg-transparent text-[#F2F2F2] placeholder-[#7D7D7D] outline-none text-[12px]"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Operator Search"
            className="p-1 rounded hover:bg-[#343434] text-[#AAAAAA]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Operator Results */}
        <div className="max-h-[54vh] overflow-y-auto py-1">
          {filtered.length === 0 ? (
            <div className="px-4 py-6 text-center text-[#8A8A8A]">
              No matching Blender operator found.
            </div>
          ) : (
            filtered.map((op, index) => (
              <button
                key={op.id}
                type="button"
                onClick={() => {
                  op.run();
                  setQuery('');
                  onClose();
                }}
                className={`w-full flex items-center justify-between gap-3 px-3 py-2 text-left transition-colors ${
                  index === 0
                    ? 'bg-[#365380]/70 hover:bg-[#4772B3] text-white'
                    : 'text-[#DCDCDC] hover:bg-[#4772B3] hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[10px] font-medium text-[#A4A4A4] w-20 shrink-0 truncate">
                    {op.category}
                  </span>
                  <span className="truncate font-medium">{op.label}</span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {op.shortcut && (
                    <span className="font-mono text-[10px] text-[#E87D0D] bg-[#181818] border border-[#383838] px-1.5 py-0.5 rounded-[3px]">
                      {op.shortcut}
                    </span>
                  )}
                  {index === 0 && <CornerDownLeft className="w-3.5 h-3.5 text-[#D8D8D8]" />}
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
