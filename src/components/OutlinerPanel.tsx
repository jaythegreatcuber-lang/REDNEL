import React, { useState } from 'react';
import {
  Box,
  Lightbulb,
  Camera,
  Eye,
  EyeOff,
  Copy,
  Trash2,
  Search,
  FolderOpen,
  Bone,
  Plus,
  Compass,
} from 'lucide-react';
import type { SceneObjectData } from '../types/blender';

interface OutlinerPanelProps {
  objects: SceneObjectData[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onToggleVisible: (id: string) => void;
  onToggleRenderVisible: (id: string) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
  onRename: (id: string, name: string) => void;
  onAddQuickCube: () => void;
}

export const OutlinerPanel: React.FC<OutlinerPanelProps> = ({
  objects,
  selectedId,
  onSelect,
  onToggleVisible,
  onToggleRenderVisible,
  onDuplicate,
  onDelete,
  onRename,
  onAddQuickCube,
}) => {
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');

  const filtered = objects.filter((obj) =>
    obj.name.toLowerCase().includes(search.toLowerCase())
  );

  const renderIcon = (kind: SceneObjectData['kind']) => {
    switch (kind) {
      case 'MESH':
        return <Box className="w-3.5 h-3.5 text-[#E87D0D] shrink-0" />;
      case 'LIGHT':
        return <Lightbulb className="w-3.5 h-3.5 text-[#E9B949] shrink-0" />;
      case 'CAMERA':
        return <Camera className="w-3.5 h-3.5 text-[#87B87F] shrink-0" />;
      case 'ARMATURE':
        return <Bone className="w-3.5 h-3.5 text-[#7CA8E8] shrink-0" />;
      case 'EMPTY':
        return <Compass className="w-3.5 h-3.5 text-[#C792EA] shrink-0" />;
      default:
        return <Box className="w-3.5 h-3.5 text-[#AAAAAA] shrink-0" />;
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#282828] text-[11px] select-none">
      {/* Outliner Header */}
      <div className="h-[28px] px-2 blender-area-header flex items-center justify-between gap-2 shrink-0">
        <span className="font-semibold text-[#DCDCDC] truncate">Outliner</span>
        <div className="flex items-center gap-1 flex-1 max-w-[160px]">
          <div className="flex items-center gap-1 w-full bg-[#1D1D1D] border border-[#3C3C3C] rounded-[3px] px-1.5 h-[20px]">
            <Search className="w-3 h-3 text-[#8E8E8E] shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search..."
              aria-label="Filter outliner objects"
              className="w-full bg-transparent text-[#E5E5E5] placeholder-[#787878] outline-none text-[11px]"
            />
          </div>
          <button
            type="button"
            onClick={onAddQuickCube}
            title="Add Cube to Collection"
            aria-label="Add Cube to Collection"
            className="p-1 rounded-[3px] bg-[#3A3A3A] hover:bg-[#4B4B4B] text-[#E5E5E5] shrink-0"
          >
            <Plus className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Collection Tree */}
      <div className="flex-1 overflow-y-auto py-1">
        <div className="flex items-center gap-1.5 px-2 py-1 text-[#D0D0D0] font-medium">
          <FolderOpen className="w-3.5 h-3.5 text-[#D8B45E]" />
          <span>Scene Collection</span>
          <span className="ml-auto text-[10px] text-[#888888] font-mono tabular-nums">
            {filtered.length}
          </span>
        </div>

        <div className="space-y-0.5 mt-0.5">
          {filtered.map((obj) => {
            const isSelected = obj.id === selectedId;
            return (
              <div
                key={obj.id}
                className={`group flex items-center gap-1.5 pl-5 pr-2 py-1 transition-colors ${
                  isSelected
                    ? 'bg-[#395175] text-white'
                    : 'text-[#D4D4D4] hover:bg-[#323232]'
                }`}
              >
                {editingId === obj.id ? (
                  <input
                    type="text"
                    value={draftName}
                    autoFocus
                    aria-label={`Rename ${obj.name}`}
                    onChange={(e) => setDraftName(e.target.value)}
                    onBlur={() => {
                      if (draftName.trim()) onRename(obj.id, draftName.trim());
                      setEditingId(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        if (draftName.trim()) onRename(obj.id, draftName.trim());
                        setEditingId(null);
                      }
                      if (e.key === 'Escape') setEditingId(null);
                    }}
                    className="flex-1 bg-[#1A1A1A] border border-[#4772B3] rounded px-1 text-[#FFFFFF] outline-none text-[11px]"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => onSelect(obj.id)}
                    onDoubleClick={() => {
                      setEditingId(obj.id);
                      setDraftName(obj.name);
                    }}
                    className="flex-1 flex items-center gap-1.5 text-left min-w-0"
                  >
                    {renderIcon(obj.kind)}
                    <span className="truncate">{obj.name}</span>
                  </button>
                )}

                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleVisible(obj.id)}
                    aria-label={`${obj.visible ? 'Hide' : 'Show'} ${obj.name}`}
                    title={obj.visible ? 'Hide in Viewport' : 'Show in Viewport'}
                    className="p-1 rounded hover:bg-[#484848] text-[#BBBBBB]"
                  >
                    {obj.visible ? (
                      <Eye className="w-3 h-3" />
                    ) : (
                      <EyeOff className="w-3 h-3 text-[#6E6E6E]" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleRenderVisible(obj.id)}
                    aria-label={`Toggle render for ${obj.name}`}
                    title={obj.renderVisible ? 'Enabled in Renders' : 'Disabled in Renders'}
                    className={`p-1 rounded hover:bg-[#484848] ${
                      obj.renderVisible ? 'text-[#BBBBBB]' : 'text-[#5C5C5C]'
                    }`}
                  >
                    <Camera className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDuplicate(obj.id)}
                    aria-label={`Duplicate ${obj.name}`}
                    title="Duplicate (Shift+D)"
                    className="p-1 rounded hover:bg-[#484848] text-[#BBBBBB]"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(obj.id)}
                    aria-label={`Delete ${obj.name}`}
                    title="Delete (X)"
                    className="p-1 rounded hover:bg-[#7A3434] text-[#BBBBBB] hover:text-white"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {filtered.length === 0 && (
          <div className="px-4 py-6 text-center text-[#7E7E7E]">
            No matching objects in Scene Collection.
          </div>
        )}
      </div>
    </div>
  );
};
