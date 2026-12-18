import React, { useState, useRef, useEffect } from 'react';
import {
  FilePlus,
  FolderOpen,
  Download,
  Undo2,
  Redo2,
  Camera,
  Box,
  HelpCircle,
  Sparkles,
  Search,
  Plug,
  Maximize2,
} from 'lucide-react';
import type { WorkspaceTab } from '../types/blender';

interface TopBarProps {
  activeWorkspace: WorkspaceTab;
  onSelectWorkspace: (ws: WorkspaceTab) => void;
  onNewStartupScene: () => void;
  onLoadShowcaseScene: () => void;
  onSaveProject: () => void;
  onLoadProjectFile: (file: File) => void;
  onImportMeshFile: (file: File) => void;
  onExportGLB: () => void;
  onExportOBJ: () => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onRenderImage: () => void;
  onOpenShortcutsModal: () => void;
  onOpenOperatorSearch: () => void;
  onOpenMcpModal: () => void;
  mcpConnected: boolean;
  quadFullscreen: boolean;
  onToggleFullscreenViewport: () => void;
}

const WORKSPACES: WorkspaceTab[] = [
  'Layout',
  'Modeling',
  'Sculpting',
  'UV Editing',
  'Texture Paint',
  'Shading',
  'Geometry Nodes',
  'Animation',
  'Rendering',
  'Compositing',
];

export const TopBar: React.FC<TopBarProps> = ({
  activeWorkspace,
  onSelectWorkspace,
  onNewStartupScene,
  onLoadShowcaseScene,
  onSaveProject,
  onLoadProjectFile,
  onImportMeshFile,
  onExportGLB,
  onExportOBJ,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  onRenderImage,
  onOpenShortcutsModal,
  onOpenOperatorSearch,
  onOpenMcpModal,
  mcpConnected,
  quadFullscreen,
  onToggleFullscreenViewport,
}) => {
  const [openMenu, setOpenMenu] = useState<'File' | 'Edit' | 'Render' | 'Window' | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const projectInputRef = useRef<HTMLInputElement>(null);
  const meshInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, []);

  return (
    <header
      ref={menuRef}
      className="h-[34px] bg-[#1A1A1A] border-b border-[#0E0E0E] flex items-center justify-between px-2 gap-1.5 text-[11px] shrink-0 relative z-40"
    >
      {/* Left: Blender Logo Mark + Menus */}
      <div className="flex items-center gap-0.5 shrink-0">
        <div
          className="flex items-center gap-1.5 pr-1.5 pl-1 select-none"
          title="Blender Mobile"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <circle cx="13" cy="13" r="6.5" stroke="#E87D0D" strokeWidth="2.6" />
            <circle cx="13" cy="13" r="2.7" fill="#3B82F6" />
            <path
              d="M5 12.5L11.5 7.2M4 17L9.5 13.5M12.5 4.5L16.2 7.4"
              stroke="#E87D0D"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>
          <span className="font-semibold text-[#EFEFEF] tracking-tight hidden xl:inline whitespace-nowrap">
            Blender Mobile
          </span>
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === 'File' ? null : 'File')}
            className={`px-2 py-1 rounded-[3px] whitespace-nowrap transition-colors ${
              openMenu === 'File'
                ? 'bg-[#4772B3] text-white'
                : 'text-[#D8D8D8] hover:bg-[#2F2F2F]'
            }`}
          >
            File
          </button>
          {openMenu === 'File' && (
            <div className="absolute left-0 top-full mt-0.5 w-56 bg-[#232323] border border-[#121212] rounded-[4px] shadow-2xl py-1 z-50">
              <button
                type="button"
                onClick={() => {
                  onNewStartupScene();
                  setOpenMenu(null);
                }}
                className="w-full flex items-center gap-2 px-3 py-1.5 text-left text-[#E2E2E2] hover:bg-[#4772B3] hover:text-white"
              >
                <FilePlus className="w-3.5 h-3.5" />
                <span>New: General (Default Cube)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onLoadShowcaseScene();
                  setOpenMenu(null);
                }}
                className="w-full flex items-center gap-2 px-3 py-1.5 text-left text-[#E2E2E2] hover:bg-[#4772B3] hover:text-white"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>New: Suzanne Showcase</span>
              </button>
              <div className="my-1 border-t border-[#343434]" />
              <button
                type="button"
                onClick={() => {
                  onSaveProject();
                  setOpenMenu(null);
                }}
                className="w-full flex items-center gap-2 px-3 py-1.5 text-left text-[#E2E2E2] hover:bg-[#4772B3] hover:text-white"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Save Scene (.bmob.json)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  projectInputRef.current?.click();
                  setOpenMenu(null);
                }}
                className="w-full flex items-center gap-2 px-3 py-1.5 text-left text-[#E2E2E2] hover:bg-[#4772B3] hover:text-white"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                <span>Open Scene (.bmob.json)</span>
              </button>
              <div className="my-1 border-t border-[#343434]" />
              <button
                type="button"
                onClick={() => {
                  meshInputRef.current?.click();
                  setOpenMenu(null);
                }}
                className="w-full flex items-center gap-2 px-3 py-1.5 text-left text-[#E2E2E2] hover:bg-[#4772B3] hover:text-white"
              >
                <Box className="w-3.5 h-3.5" />
                <span>Import Mesh (OBJ / GLB)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onExportGLB();
                  setOpenMenu(null);
                }}
                className="w-full flex items-center gap-2 px-3 py-1.5 text-left text-[#E2E2E2] hover:bg-[#4772B3] hover:text-white"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export glTF 2.0 (.glb)</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onExportOBJ();
                  setOpenMenu(null);
                }}
                className="w-full flex items-center gap-2 px-3 py-1.5 text-left text-[#E2E2E2] hover:bg-[#4772B3] hover:text-white"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Wavefront (.obj)</span>
              </button>
            </div>
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === 'Edit' ? null : 'Edit')}
            className={`px-2 py-1 rounded-[3px] whitespace-nowrap transition-colors ${
              openMenu === 'Edit'
                ? 'bg-[#4772B3] text-white'
                : 'text-[#D8D8D8] hover:bg-[#2F2F2F]'
            }`}
          >
            Edit
          </button>
          {openMenu === 'Edit' && (
            <div className="absolute left-0 top-full mt-0.5 w-48 bg-[#232323] border border-[#121212] rounded-[4px] shadow-2xl py-1 z-50">
              <button
                type="button"
                disabled={!canUndo}
                onClick={() => {
                  onUndo();
                  setOpenMenu(null);
                }}
                className="w-full flex items-center justify-between px-3 py-1.5 text-left text-[#E2E2E2] hover:bg-[#4772B3] hover:text-white disabled:opacity-40"
              >
                <span className="flex items-center gap-2">
                  <Undo2 className="w-3.5 h-3.5" />
                  Undo
                </span>
                <span className="text-[10px] text-[#9A9A9A]">Ctrl Z</span>
              </button>
              <button
                type="button"
                disabled={!canRedo}
                onClick={() => {
                  onRedo();
                  setOpenMenu(null);
                }}
                className="w-full flex items-center justify-between px-3 py-1.5 text-left text-[#E2E2E2] hover:bg-[#4772B3] hover:text-white disabled:opacity-40"
              >
                <span className="flex items-center gap-2">
                  <Redo2 className="w-3.5 h-3.5" />
                  Redo
                </span>
                <span className="text-[10px] text-[#9A9A9A]">Ctrl Y</span>
              </button>
              <div className="my-1 border-t border-[#343434]" />
              <button
                type="button"
                onClick={() => {
                  onOpenOperatorSearch();
                  setOpenMenu(null);
                }}
                className="w-full flex items-center justify-between px-3 py-1.5 text-left text-[#E2E2E2] hover:bg-[#4772B3] hover:text-white"
              >
                <span className="flex items-center gap-2">
                  <Search className="w-3.5 h-3.5" />
                  Operator Search
                </span>
                <span className="text-[10px] text-[#9A9A9A]">F3</span>
              </button>
            </div>
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === 'Render' ? null : 'Render')}
            className={`px-2 py-1 rounded-[3px] whitespace-nowrap transition-colors ${
              openMenu === 'Render'
                ? 'bg-[#4772B3] text-white'
                : 'text-[#D8D8D8] hover:bg-[#2F2F2F]'
            }`}
          >
            Render
          </button>
          {openMenu === 'Render' && (
            <div className="absolute left-0 top-full mt-0.5 w-48 bg-[#232323] border border-[#121212] rounded-[4px] shadow-2xl py-1 z-50">
              <button
                type="button"
                onClick={() => {
                  onRenderImage();
                  setOpenMenu(null);
                }}
                className="w-full flex items-center justify-between px-3 py-1.5 text-left text-[#E2E2E2] hover:bg-[#4772B3] hover:text-white"
              >
                <span className="flex items-center gap-2">
                  <Camera className="w-3.5 h-3.5" />
                  Render Image
                </span>
                <span className="text-[10px] text-[#9A9A9A]">F12</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onSelectWorkspace('Compositing');
                  setOpenMenu(null);
                }}
                className="w-full flex items-center gap-2 px-3 py-1.5 text-left text-[#E2E2E2] hover:bg-[#4772B3] hover:text-white"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Open Compositor</span>
              </button>
            </div>
          )}
        </div>

        <div className="relative hidden sm:block">
          <button
            type="button"
            onClick={() => setOpenMenu(openMenu === 'Window' ? null : 'Window')}
            className={`px-2 py-1 rounded-[3px] whitespace-nowrap transition-colors ${
              openMenu === 'Window'
                ? 'bg-[#4772B3] text-white'
                : 'text-[#D8D8D8] hover:bg-[#2F2F2F]'
            }`}
          >
            Window
          </button>
          {openMenu === 'Window' && (
            <div className="absolute left-0 top-full mt-0.5 w-52 bg-[#232323] border border-[#121212] rounded-[4px] shadow-2xl py-1 z-50">
              <button
                type="button"
                onClick={() => {
                  onToggleFullscreenViewport();
                  setOpenMenu(null);
                }}
                className="w-full flex items-center justify-between px-3 py-1.5 text-left text-[#E2E2E2] hover:bg-[#4772B3] hover:text-white"
              >
                <span className="flex items-center gap-2">
                  <Maximize2 className="w-3.5 h-3.5" />
                  {quadFullscreen ? 'Restore Split Editors' : 'Expand 3D Viewport'}
                </span>
                <span className="text-[10px] text-[#9A9A9A]">Ctrl Space</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onOpenMcpModal();
                  setOpenMenu(null);
                }}
                className="w-full flex items-center gap-2 px-3 py-1.5 text-left text-[#E2E2E2] hover:bg-[#4772B3] hover:text-white"
              >
                <Plug className="w-3.5 h-3.5 text-[#E87D0D]" />
                <span>MCP AI Bridge Setup</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onOpenShortcutsModal();
                  setOpenMenu(null);
                }}
                className="w-full flex items-center gap-2 px-3 py-1.5 text-left text-[#E2E2E2] hover:bg-[#4772B3] hover:text-white"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>Shortcuts &amp; Gestures</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Center: Authentic Blender Workspace Tabs */}
      <nav
        aria-label="Workspaces"
        className="flex items-center gap-0.5 overflow-x-auto no-scrollbar max-w-full px-1"
      >
        {WORKSPACES.map((ws) => {
          const active = activeWorkspace === ws;
          return (
            <button
              key={ws}
              type="button"
              onClick={() => onSelectWorkspace(ws)}
              className={`px-2 py-1 rounded-t-[4px] text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-[#303030] text-[#FFFFFF] border-t border-x border-[#454545]'
                  : 'text-[#A0A0A0] hover:text-[#EAEAEA] hover:bg-[#262626]'
              }`}
            >
              {ws}
            </button>
          );
        })}
      </nav>

      {/* Right: F3 Search, MCP AI Bridge, Undo/Redo, and Render F12 */}
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={onOpenOperatorSearch}
          aria-label="Search Operators (F3)"
          title="Operator Search (F3)"
          className="px-2 py-1 rounded-[3px] bg-[#262626] hover:bg-[#353535] border border-[#383838] text-[#D8D8D8] flex items-center gap-1 whitespace-nowrap"
        >
          <Search className="w-3 h-3 text-[#A8A8A8]" />
          <span className="hidden lg:inline">F3</span>
        </button>

        <button
          type="button"
          onClick={onOpenMcpModal}
          aria-label="MCP AI Bridge"
          title="Connect AI via Model Context Protocol (MCP)"
          className="px-2 py-1 rounded-[3px] bg-[#262626] hover:bg-[#353535] border border-[#3A3A3A] text-[#E6E6E6] flex items-center gap-1.5 whitespace-nowrap"
        >
          {mcpConnected && (
            <span
              className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"
              aria-hidden="true"
            />
          )}
          <Plug className="w-3 h-3 text-[#E87D0D]" />
          <span>MCP</span>
        </button>

        <div className="hidden md:flex items-center gap-1">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            aria-label="Undo"
            title="Undo (Ctrl+Z)"
            className="p-1 rounded-[3px] text-[#CCCCCC] hover:bg-[#323232] disabled:opacity-35"
          >
            <Undo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            aria-label="Redo"
            title="Redo (Ctrl+Y)"
            className="p-1 rounded-[3px] text-[#CCCCCC] hover:bg-[#323232] disabled:opacity-35"
          >
            <Redo2 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onRenderImage}
            className="px-2.5 py-1 rounded-[3px] bg-[#4772B3] hover:bg-[#5682C5] text-white font-medium whitespace-nowrap transition-colors"
          >
            Render F12
          </button>
        </div>
      </div>

      {/* Hidden File Inputs */}
      <input
        ref={projectInputRef}
        type="file"
        accept=".json,.bmob"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onLoadProjectFile(file);
          e.target.value = '';
        }}
      />
      <input
        ref={meshInputRef}
        type="file"
        accept=".obj,.glb,.gltf"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onImportMeshFile(file);
          e.target.value = '';
        }}
      />
    </header>
  );
};
