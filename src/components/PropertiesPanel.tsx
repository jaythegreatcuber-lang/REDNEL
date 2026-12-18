import React, { useState } from 'react';
import {
  Camera,
  Image,
  Globe,
  Box,
  Wrench,
  Sliders,
  Palette,
  Atom,
  Plus,
  Trash2,
  Eye,
  EyeOff,
  Check,
  Sparkles,
  Link2,
} from 'lucide-react';
import {
  BlenderNumberField,
  BlenderSection,
  BlenderSliderRow,
} from './BlenderInput';
import type {
  LightKind,
  MaterialConfig,
  ModifierType,
  ProceduralTextureType,
  PropertiesTab,
  RenderSettings,
  SceneObjectData,
  WorldSettings,
} from '../types/blender';
import type { EditOperationType } from '../engine/meshGeometry';

interface PropertiesPanelProps {
  activeTab: PropertiesTab;
  onChangeTab: (tab: PropertiesTab) => void;
  selectedObject: SceneObjectData | null;
  objects?: SceneObjectData[];
  onUpdateObject: (id: string, patch: Partial<SceneObjectData>) => void;
  onAddModifier: (id: string, type: ModifierType) => void;
  onUpdateModifier: (
    objId: string,
    modId: string,
    patch: Record<string, unknown>
  ) => void;
  onRemoveModifier: (objId: string, modId: string) => void;
  onApplyModifier: (objId: string, modId: string) => void;
  onEditGeometryOp: (objId: string, op: EditOperationType) => void;
  world: WorldSettings;
  onUpdateWorld: (patch: Partial<WorldSettings>) => void;
  render: RenderSettings;
  onUpdateRender: (patch: Partial<RenderSettings>) => void;
  onRenderImage: () => void;
  onExportGLB: () => void;
  onExportOBJ: () => void;
}

const PROPERTY_TABS: Array<{
  id: PropertiesTab;
  label: string;
  icon: React.ReactNode;
}> = [
  { id: 'RENDER', label: 'Render', icon: <Camera className="w-3.5 h-3.5" /> },
  { id: 'OUTPUT', label: 'Output', icon: <Image className="w-3.5 h-3.5" /> },
  { id: 'WORLD', label: 'World', icon: <Globe className="w-3.5 h-3.5" /> },
  { id: 'OBJECT', label: 'Object', icon: <Box className="w-3.5 h-3.5" /> },
  { id: 'MODIFIERS', label: 'Modifiers', icon: <Wrench className="w-3.5 h-3.5" /> },
  { id: 'DATA', label: 'Data', icon: <Sliders className="w-3.5 h-3.5" /> },
  { id: 'MATERIAL', label: 'Material', icon: <Palette className="w-3.5 h-3.5" /> },
  { id: 'CONSTRAINTS', label: 'Constraints', icon: <Link2 className="w-3.5 h-3.5" /> },
  { id: 'PHYSICS', label: 'Physics', icon: <Atom className="w-3.5 h-3.5" /> },
];

const MATERIAL_PRESETS: Array<{ name: string; patch: Partial<MaterialConfig> }> = [
  {
    name: 'Clay',
    patch: {
      baseColor: '#CCCCCC',
      metallic: 0,
      roughness: 0.65,
      transmission: 0,
      clearcoat: 0,
      emissionStrength: 0,
      proceduralTexture: 'NONE',
    },
  },
  {
    name: 'Chrome',
    patch: {
      baseColor: '#EAEAEA',
      metallic: 1.0,
      roughness: 0.12,
      transmission: 0,
      clearcoat: 0.4,
      emissionStrength: 0,
      proceduralTexture: 'NONE',
    },
  },
  {
    name: 'Gold',
    patch: {
      baseColor: '#F3B643',
      metallic: 0.96,
      roughness: 0.22,
      transmission: 0,
      clearcoat: 0.2,
      emissionStrength: 0,
      proceduralTexture: 'NONE',
    },
  },
  {
    name: 'Car Paint',
    patch: {
      baseColor: '#C92A2A',
      metallic: 0.65,
      roughness: 0.28,
      clearcoat: 1.0,
      transmission: 0,
      emissionStrength: 0,
      proceduralTexture: 'NONE',
    },
  },
  {
    name: 'Glass',
    patch: {
      baseColor: '#E5F4FF',
      metallic: 0,
      roughness: 0.05,
      transmission: 0.92,
      ior: 1.52,
      alpha: 0.45,
      clearcoat: 1.0,
      emissionStrength: 0,
      proceduralTexture: 'NONE',
    },
  },
  {
    name: 'Neon',
    patch: {
      baseColor: '#FF8C1A',
      emissionColor: '#FF7B00',
      emissionStrength: 2.0,
      metallic: 0.1,
      roughness: 0.3,
      proceduralTexture: 'NONE',
    },
  },
];

export const PropertiesPanel: React.FC<PropertiesPanelProps> = ({
  activeTab,
  onChangeTab,
  selectedObject,
  objects = [],
  onUpdateObject,
  onAddModifier,
  onUpdateModifier,
  onRemoveModifier,
  onApplyModifier,
  onEditGeometryOp,
  world,
  onUpdateWorld,
  render,
  onUpdateRender,
  onRenderImage,
  onExportGLB,
  onExportOBJ,
}) => {
  const [modMenuOpen, setModMenuOpen] = useState(false);

  const updateMat = (patch: Partial<MaterialConfig>) => {
    if (!selectedObject) return;
    onUpdateObject(selectedObject.id, {
      material: { ...selectedObject.material, ...patch },
    });
  };

  return (
    <div className="flex h-full bg-[#282828] text-[11px] overflow-hidden">
      {/* Vertical Blender Properties Icon Rail */}
      <div
        role="tablist"
        aria-label="Properties Tabs"
        className="w-[34px] bg-[#1F1F1F] border-r border-[#141414] flex flex-col items-center py-1 gap-0.5 shrink-0"
      >
        {PROPERTY_TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={`${tab.label} Properties`}
              title={`${tab.label} Properties`}
              onClick={() => onChangeTab(tab.id)}
              className={`w-[28px] h-[28px] rounded-[4px] flex items-center justify-center transition-colors ${
                active
                  ? 'bg-[#4772B3] text-white'
                  : 'text-[#A0A0A0] hover:text-[#EAEAEA] hover:bg-[#2F2F2F]'
              }`}
            >
              {tab.icon}
            </button>
          );
        })}
      </div>

      {/* Properties Body */}
      <div className="flex-1 overflow-y-auto p-2 space-y-2">
        <div className="flex items-center justify-between px-1 pb-1 border-b border-[#383838]">
          <span className="font-semibold text-[#E2E2E2] truncate">
            {PROPERTY_TABS.find((t) => t.id === activeTab)?.label}
            {selectedObject &&
            ['OBJECT', 'MODIFIERS', 'DATA', 'MATERIAL', 'CONSTRAINTS', 'PHYSICS'].includes(activeTab)
              ? ` — ${selectedObject.name}`
              : ''}
          </span>
        </div>

        {/* RENDER PROPERTIES */}
        {activeTab === 'RENDER' && (
          <>
            <BlenderSection title="Render Engine" icon={<Camera className="w-3.5 h-3.5" />}>
              <div className="grid grid-cols-[90px_1fr] items-center gap-2">
                <span className="text-[#C4C4C4] text-right">Engine</span>
                <select
                  aria-label="Render Engine"
                  value={render.engine}
                  onChange={(e) =>
                    onUpdateRender({ engine: e.target.value as 'EEVEE' | 'CYCLES' })
                  }
                  className="h-[24px] bg-[#1D1D1D] border border-[#3B3B3B] rounded-[3px] px-2 text-[#EAEAEA] outline-none"
                >
                  <option value="EEVEE">EEVEE Next (Real-Time)</option>
                  <option value="CYCLES">Cycles (ACES Path)</option>
                </select>
              </div>
              <BlenderSliderRow
                label="Samples"
                value={render.samples}
                min={8}
                max={256}
                step={8}
                onChange={(v) => onUpdateRender({ samples: v })}
              />
              <BlenderSliderRow
                label="Exposure"
                value={render.exposure}
                min={0.4}
                max={2.2}
                step={0.05}
                onChange={(v) => onUpdateRender({ exposure: v })}
              />
              <label className="flex items-center justify-between px-2 py-1 text-[#D2D2D2] cursor-pointer">
                <span>Contact Shadows</span>
                <input
                  type="checkbox"
                  checked={render.shadows}
                  onChange={(e) => onUpdateRender({ shadows: e.target.checked })}
                  className="accent-[#4772B3]"
                />
              </label>
              <label className="flex items-center justify-between px-2 py-1 text-[#D2D2D2] cursor-pointer">
                <span>Bloom / Glare</span>
                <input
                  type="checkbox"
                  checked={render.bloom}
                  onChange={(e) => onUpdateRender({ bloom: e.target.checked })}
                  className="accent-[#4772B3]"
                />
              </label>
              <button
                type="button"
                onClick={onRenderImage}
                className="w-full py-1.5 rounded-[3px] bg-[#4772B3] hover:bg-[#5886CC] text-white font-medium transition-colors"
              >
                Render Image (F12)
              </button>
            </BlenderSection>
          </>
        )}

        {/* OUTPUT PROPERTIES */}
        {activeTab === 'OUTPUT' && (
          <BlenderSection title="Format & Export" icon={<Image className="w-3.5 h-3.5" />}>
            <div className="grid grid-cols-2 gap-1.5">
              <BlenderNumberField
                label="Res X"
                value={render.resolutionX}
                step={10}
                min={320}
                max={3840}
                onChange={(v) => onUpdateRender({ resolutionX: Math.round(v) })}
              />
              <BlenderNumberField
                label="Res Y"
                value={render.resolutionY}
                step={10}
                min={240}
                max={2160}
                onChange={(v) => onUpdateRender({ resolutionY: Math.round(v) })}
              />
            </div>
            <div className="grid grid-cols-2 gap-1.5 pt-1">
              <button
                type="button"
                onClick={onExportGLB}
                className="py-1.5 px-2 rounded-[3px] bg-[#3D3D3D] hover:bg-[#4B4B4B] text-[#E6E6E6] font-medium"
              >
                Export .GLB
              </button>
              <button
                type="button"
                onClick={onExportOBJ}
                className="py-1.5 px-2 rounded-[3px] bg-[#3D3D3D] hover:bg-[#4B4B4B] text-[#E6E6E6] font-medium"
              >
                Export .OBJ
              </button>
            </div>
          </BlenderSection>
        )}

        {/* WORLD PROPERTIES */}
        {activeTab === 'WORLD' && (
          <BlenderSection title="Surface & Environment" icon={<Globe className="w-3.5 h-3.5" />}>
            <div className="grid grid-cols-[90px_1fr] items-center gap-2">
              <span className="text-[#C4C4C4] text-right">HDRI Preset</span>
              <select
                aria-label="World HDRI Preset"
                value={world.hdriPreset}
                onChange={(e) => {
                  const preset = e.target.value as WorldSettings['hdriPreset'];
                  const presets: Record<
                    WorldSettings['hdriPreset'],
                    { bg: string; hz: string; str: number }
                  > = {
                    STUDIO: { bg: '#3A3A3A', hz: '#292929', str: 1.0 },
                    SUNSET: { bg: '#4E393B', hz: '#281F25', str: 1.15 },
                    NIGHT: { bg: '#151926', hz: '#0D1018', str: 0.65 },
                    CYCLES_GREY: { bg: '#484848', hz: '#3D3D3D', str: 1.2 },
                  };
                  onUpdateWorld({
                    hdriPreset: preset,
                    backgroundColor: presets[preset].bg,
                    horizonColor: presets[preset].hz,
                    strength: presets[preset].str,
                  });
                }}
                className="h-[24px] bg-[#1D1D1D] border border-[#3B3B3B] rounded-[3px] px-2 text-[#EAEAEA] outline-none"
              >
                <option value="STUDIO">Studio Softbox</option>
                <option value="SUNSET">Golden Sunset</option>
                <option value="NIGHT">Midnight Rim</option>
                <option value="CYCLES_GREY">Cycles Neutral Grey</option>
              </select>
            </div>

            <div className="grid grid-cols-[90px_1fr] items-center gap-2">
              <span className="text-[#C4C4C4] text-right">Background</span>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  aria-label="World Background Color"
                  value={world.backgroundColor}
                  onChange={(e) => onUpdateWorld({ backgroundColor: e.target.value })}
                  className="w-8 h-[22px] bg-transparent border border-[#3B3B3B] rounded cursor-pointer"
                />
                <span className="font-mono text-[#BDBDBD]">{world.backgroundColor}</span>
              </div>
            </div>

            <BlenderSliderRow
              label="Strength"
              value={world.strength}
              min={0.1}
              max={2.5}
              step={0.05}
              onChange={(v) => onUpdateWorld({ strength: v })}
            />
            <BlenderSliderRow
              label="Fog"
              value={world.fogDensity}
              min={0}
              max={0.08}
              step={0.005}
              onChange={(v) => onUpdateWorld({ fogDensity: v })}
            />
          </BlenderSection>
        )}

        {/* OBJECT TRANSFORM PROPERTIES */}
        {activeTab === 'OBJECT' && selectedObject && (
          <BlenderSection title="Transform" icon={<Box className="w-3.5 h-3.5" />}>
            <div className="space-y-1.5">
              <div className="text-[#B8B8B8] font-medium">Location</div>
              <div className="grid grid-cols-3 gap-1">
                {(['X', 'Y', 'Z'] as const).map((axis, idx) => (
                  <BlenderNumberField
                    key={`loc-${axis}`}
                    label={axis}
                    axisColor={idx === 0 ? '#E84A5F' : idx === 1 ? '#84C334' : '#4A8FE7'}
                    value={selectedObject.position[idx]}
                    ariaLabel={`Location ${axis}`}
                    onChange={(val) => {
                      const next: [number, number, number] = [...selectedObject.position];
                      next[idx] = val;
                      onUpdateObject(selectedObject.id, { position: next });
                    }}
                  />
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-[#B8B8B8] font-medium">Rotation (°)</div>
              <div className="grid grid-cols-3 gap-1">
                {(['X', 'Y', 'Z'] as const).map((axis, idx) => (
                  <BlenderNumberField
                    key={`rot-${axis}`}
                    label={axis}
                    step={2}
                    axisColor={idx === 0 ? '#E84A5F' : idx === 1 ? '#84C334' : '#4A8FE7'}
                    value={selectedObject.rotation[idx]}
                    ariaLabel={`Rotation ${axis}`}
                    onChange={(val) => {
                      const next: [number, number, number] = [...selectedObject.rotation];
                      next[idx] = val;
                      onUpdateObject(selectedObject.id, { rotation: next });
                    }}
                  />
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="text-[#B8B8B8] font-medium">Scale</div>
              <div className="grid grid-cols-3 gap-1">
                {(['X', 'Y', 'Z'] as const).map((axis, idx) => (
                  <BlenderNumberField
                    key={`scl-${axis}`}
                    label={axis}
                    step={0.05}
                    min={0.05}
                    axisColor={idx === 0 ? '#E84A5F' : idx === 1 ? '#84C334' : '#4A8FE7'}
                    value={selectedObject.scale[idx]}
                    ariaLabel={`Scale ${axis}`}
                    onChange={(val) => {
                      const next: [number, number, number] = [...selectedObject.scale];
                      next[idx] = val;
                      onUpdateObject(selectedObject.id, { scale: next });
                    }}
                  />
                ))}
              </div>
            </div>

            <div className="pt-1 flex gap-1.5">
              <button
                type="button"
                onClick={() =>
                  onUpdateObject(selectedObject.id, {
                    position: [0, selectedObject.kind === 'MESH' ? 1 : 0, 0],
                    rotation: [0, 0, 0],
                    scale: [1, 1, 1],
                  })
                }
                className="flex-1 py-1 rounded-[3px] bg-[#3A3A3A] hover:bg-[#494949] text-[#E0E0E0]"
              >
                Reset Transforms
              </button>
            </div>
          </BlenderSection>
        )}

        {/* MODIFIERS */}
        {activeTab === 'MODIFIERS' && selectedObject && (
          <div className="space-y-2">
            {selectedObject.kind !== 'MESH' ? (
              <div className="p-3 bg-[#323232] rounded text-[#9A9A9A] text-center">
                Modifiers are available for Mesh objects.
              </div>
            ) : (
              <>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setModMenuOpen((o) => !o)}
                    className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-[3px] bg-[#4772B3] hover:bg-[#5783C7] text-white font-medium"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Modifier</span>
                  </button>

                  {modMenuOpen && (
                    <div className="absolute left-0 right-0 top-full mt-1 bg-[#222222] border border-[#111111] rounded-[4px] shadow-xl py-1 z-30 max-h-60 overflow-y-auto">
                      {(
                        [
                          ['SUBSURF', 'Subdivision Surface'],
                          ['MIRROR', 'Mirror'],
                          ['ARRAY', 'Array'],
                          ['BEVEL', 'Bevel'],
                          ['SOLIDIFY', 'Solidify'],
                          ['SIMPLE_DEFORM', 'Simple Deform'],
                          ['WAVE', 'Wave (Animated)'],
                          ['DISPLACE', 'Displace'],
                          ['WIREFRAME', 'Wireframe'],
                          ['DECIMATE', 'Decimate'],
                        ] as Array<[ModifierType, string]>
                      ).map(([type, label]) => (
                        <button
                          key={type}
                          type="button"
                          onClick={() => {
                            onAddModifier(selectedObject.id, type);
                            setModMenuOpen(false);
                          }}
                          className="w-full text-left px-3 py-1.5 text-[#E2E2E2] hover:bg-[#4772B3] hover:text-white"
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {selectedObject.modifiers.length === 0 ? (
                  <div className="p-3 bg-[#303030] border border-[#242424] rounded text-[#949494] text-center">
                    No active modifiers. Add Subdivision, Mirror, Array, or Displace above.
                  </div>
                ) : (
                  selectedObject.modifiers.map((mod) => (
                    <div
                      key={mod.id}
                      className="bg-[#333333] border border-[#232323] rounded-[4px] p-2 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-semibold text-[#E8E8E8] truncate">
                          {mod.name}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateModifier(selectedObject.id, mod.id, {
                                enabled: !mod.enabled,
                              })
                            }
                            aria-label={`Toggle ${mod.name}`}
                            className="p-1 rounded bg-[#272727] hover:bg-[#3F3F3F] text-[#CFCFCF]"
                          >
                            {mod.enabled ? (
                              <Eye className="w-3 h-3" />
                            ) : (
                              <EyeOff className="w-3 h-3 text-[#666]" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => onApplyModifier(selectedObject.id, mod.id)}
                            title="Apply Modifier"
                            aria-label={`Apply ${mod.name}`}
                            className="p-1 rounded bg-[#272727] hover:bg-[#4772B3] text-[#CFCFCF] hover:text-white"
                          >
                            <Check className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onRemoveModifier(selectedObject.id, mod.id)}
                            aria-label={`Remove ${mod.name}`}
                            className="p-1 rounded bg-[#272727] hover:bg-[#7A3434] text-[#CFCFCF] hover:text-white"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>

                      {mod.type === 'SUBSURF' && (
                        <BlenderSliderRow
                          label="Levels"
                          value={mod.levels ?? 1}
                          min={1}
                          max={2}
                          step={1}
                          onChange={(v) =>
                            onUpdateModifier(selectedObject.id, mod.id, { levels: v })
                          }
                        />
                      )}
                      {mod.type === 'MIRROR' && (
                        <div className="flex items-center gap-1">
                          <span className="text-[#BDBDBD] mr-2">Axis:</span>
                          {(['X', 'Y', 'Z'] as const).map((ax) => (
                            <button
                              key={ax}
                              type="button"
                              onClick={() =>
                                onUpdateModifier(selectedObject.id, mod.id, { axis: ax })
                              }
                              className={`px-2.5 py-0.5 rounded-[3px] ${
                                mod.axis === ax
                                  ? 'bg-[#4772B3] text-white'
                                  : 'bg-[#222222] text-[#B8B8B8]'
                              }`}
                            >
                              {ax}
                            </button>
                          ))}
                        </div>
                      )}
                      {mod.type === 'ARRAY' && (
                        <>
                          <BlenderSliderRow
                            label="Count"
                            value={mod.count ?? 3}
                            min={1}
                            max={8}
                            step={1}
                            onChange={(v) =>
                              onUpdateModifier(selectedObject.id, mod.id, { count: v })
                            }
                          />
                          <BlenderSliderRow
                            label="Offset X"
                            value={mod.offset?.[0] ?? 2.4}
                            min={-5}
                            max={5}
                            step={0.1}
                            onChange={(v) =>
                              onUpdateModifier(selectedObject.id, mod.id, {
                                offset: [v, mod.offset?.[1] ?? 0, mod.offset?.[2] ?? 0],
                              })
                            }
                          />
                        </>
                      )}
                      {mod.type === 'BEVEL' && (
                        <BlenderSliderRow
                          label="Amount"
                          value={mod.amount ?? 0.14}
                          min={0.02}
                          max={0.45}
                          step={0.02}
                          onChange={(v) =>
                            onUpdateModifier(selectedObject.id, mod.id, { amount: v })
                          }
                        />
                      )}
                      {mod.type === 'DISPLACE' && (
                        <>
                          <BlenderSliderRow
                            label="Strength"
                            value={mod.strength ?? 0.25}
                            min={-0.8}
                            max={0.8}
                            step={0.05}
                            onChange={(v) =>
                              onUpdateModifier(selectedObject.id, mod.id, { strength: v })
                            }
                          />
                          <BlenderSliderRow
                            label="Scale"
                            value={mod.scale ?? 2.2}
                            min={0.5}
                            max={6}
                            step={0.1}
                            onChange={(v) =>
                              onUpdateModifier(selectedObject.id, mod.id, { scale: v })
                            }
                          />
                        </>
                      )}
                      {mod.type === 'DECIMATE' && (
                        <BlenderSliderRow
                          label="Ratio"
                          value={mod.ratio ?? 0.5}
                          min={0.2}
                          max={1}
                          step={0.05}
                          onChange={(v) =>
                            onUpdateModifier(selectedObject.id, mod.id, { ratio: v })
                          }
                        />
                      )}
                      {mod.type === 'WIREFRAME' && (
                        <BlenderSliderRow
                          label="Thickness"
                          value={mod.thickness ?? 0.04}
                          min={0.01}
                          max={0.2}
                          step={0.01}
                          onChange={(v) =>
                            onUpdateModifier(selectedObject.id, mod.id, { thickness: v })
                          }
                        />
                      )}
                      {mod.type === 'SOLIDIFY' && (
                        <BlenderSliderRow
                          label="Thickness"
                          value={mod.thickness ?? 0.12}
                          min={0.02}
                          max={0.6}
                          step={0.02}
                          onChange={(v) =>
                            onUpdateModifier(selectedObject.id, mod.id, { thickness: v })
                          }
                        />
                      )}
                      {mod.type === 'SIMPLE_DEFORM' && (
                        <>
                          <div className="flex items-center gap-1">
                            {(['TWIST', 'TAPER', 'BEND'] as const).map((dm) => (
                              <button
                                key={dm}
                                type="button"
                                onClick={() =>
                                  onUpdateModifier(selectedObject.id, mod.id, { deformMode: dm })
                                }
                                className={`flex-1 py-0.5 rounded-[3px] text-[10px] ${
                                  (mod.deformMode ?? 'TWIST') === dm
                                    ? 'bg-[#4772B3] text-white'
                                    : 'bg-[#222222] text-[#B8B8B8]'
                                }`}
                              >
                                {dm}
                              </button>
                            ))}
                          </div>
                          <BlenderSliderRow
                            label="Angle"
                            value={mod.angle ?? 45}
                            min={-180}
                            max={180}
                            step={5}
                            unit="°"
                            onChange={(v) =>
                              onUpdateModifier(selectedObject.id, mod.id, { angle: v })
                            }
                          />
                        </>
                      )}
                      {mod.type === 'WAVE' && (
                        <>
                          <BlenderSliderRow
                            label="Strength"
                            value={mod.strength ?? 0.18}
                            min={0.02}
                            max={0.6}
                            step={0.02}
                            onChange={(v) =>
                              onUpdateModifier(selectedObject.id, mod.id, { strength: v })
                            }
                          />
                          <BlenderSliderRow
                            label="Scale"
                            value={mod.scale ?? 3.0}
                            min={0.5}
                            max={8.0}
                            step={0.2}
                            onChange={(v) =>
                              onUpdateModifier(selectedObject.id, mod.id, { scale: v })
                            }
                          />
                          <BlenderSliderRow
                            label="Speed"
                            value={mod.speed ?? 0.25}
                            min={0.05}
                            max={1.0}
                            step={0.05}
                            onChange={(v) =>
                              onUpdateModifier(selectedObject.id, mod.id, { speed: v })
                            }
                          />
                        </>
                      )}
                    </div>
                  ))
                )}
              </>
            )}
          </div>
        )}

        {/* OBJECT DATA (MESH EDIT OPS / LIGHT / CAMERA / ARMATURE / TEXT) */}
        {activeTab === 'DATA' && selectedObject && (
          <>
            {selectedObject.kind === 'MESH' && (
              <>
                {selectedObject.meshType === 'text3d' && (
                  <BlenderSection title="3D Font Text" icon={<Sliders className="w-3.5 h-3.5" />}>
                    <div className="grid grid-cols-[70px_1fr] items-center gap-2">
                      <span className="text-[#C4C4C4] text-right">Text</span>
                      <input
                        type="text"
                        aria-label="3D Text Content"
                        value={selectedObject.textContent ?? 'BLENDER'}
                        maxLength={12}
                        onChange={(e) =>
                          onUpdateObject(selectedObject.id, {
                            textContent: e.target.value,
                            customGeometry: undefined,
                          })
                        }
                        className="h-[24px] bg-[#1D1D1D] border border-[#3B3B3B] rounded-[3px] px-2 text-[#EAEAEA] outline-none font-mono uppercase"
                      />
                    </div>
                  </BlenderSection>
                )}

                <BlenderSection title="Mesh Modeling Operations" icon={<Sliders className="w-3.5 h-3.5" />}>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        ['SUBDIVIDE', 'Subdivide'],
                        ['EXTRUDE_TOP', 'Extrude Top'],
                        ['INSET_FACES', 'Inset Cap'],
                        ['BEVEL_MESH', 'Bevel Edges'],
                        ['SMOOTH_VERTICES', 'Smooth'],
                        ['TWIST', 'Twist Deform'],
                        ['TAPER', 'Taper'],
                        ['SPHERIFY', 'To Sphere'],
                        ['FLIP_NORMALS', 'Flip Normals'],
                        ['PROJECT_UV_BOX', 'Cube UV Project'],
                      ] as Array<[EditOperationType, string]>
                    ).map(([op, label]) => (
                      <button
                        key={op}
                        type="button"
                        onClick={() => onEditGeometryOp(selectedObject.id, op)}
                        className="py-1.5 px-2 rounded-[3px] bg-[#3A3A3A] hover:bg-[#4772B3] text-[#E6E6E6] hover:text-white text-left transition-colors"
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </BlenderSection>
              </>
            )}

            {selectedObject.kind === 'LIGHT' && selectedObject.light && (
              <BlenderSection title="Light" icon={<Sparkles className="w-3.5 h-3.5" />}>
                <div className="grid grid-cols-4 gap-1">
                  {(['POINT', 'SUN', 'SPOT', 'AREA'] as LightKind[]).map((lt) => (
                    <button
                      key={lt}
                      type="button"
                      onClick={() =>
                        onUpdateObject(selectedObject.id, {
                          light: { ...selectedObject.light!, lightType: lt },
                        })
                      }
                      className={`py-1 rounded-[3px] text-[10px] font-medium ${
                        selectedObject.light!.lightType === lt
                          ? 'bg-[#4772B3] text-white'
                          : 'bg-[#222222] text-[#B8B8B8] hover:bg-[#353535]'
                      }`}
                    >
                      {lt}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-[90px_1fr] items-center gap-2">
                  <span className="text-[#C4C4C4] text-right">Color</span>
                  <input
                    type="color"
                    aria-label="Light Color"
                    value={selectedObject.light.color}
                    onChange={(e) =>
                      onUpdateObject(selectedObject.id, {
                        light: { ...selectedObject.light!, color: e.target.value },
                      })
                    }
                    className="w-8 h-[22px] bg-transparent border border-[#3B3B3B] rounded cursor-pointer"
                  />
                </div>
                <BlenderSliderRow
                  label="Power"
                  value={selectedObject.light.energy}
                  min={0.5}
                  max={250}
                  step={1}
                  unit="W"
                  onChange={(v) =>
                    onUpdateObject(selectedObject.id, {
                      light: { ...selectedObject.light!, energy: v },
                    })
                  }
                />
                {selectedObject.light.lightType === 'SPOT' && (
                  <BlenderSliderRow
                    label="Spot Size"
                    value={selectedObject.light.spotAngle}
                    min={10}
                    max={85}
                    step={1}
                    unit="°"
                    onChange={(v) =>
                      onUpdateObject(selectedObject.id, {
                        light: { ...selectedObject.light!, spotAngle: v },
                      })
                    }
                  />
                )}
              </BlenderSection>
            )}

            {selectedObject.kind === 'CAMERA' && selectedObject.camera && (
              <BlenderSection title="Lens" icon={<Camera className="w-3.5 h-3.5" />}>
                <BlenderSliderRow
                  label="Focal Length"
                  value={selectedObject.camera.focalLength}
                  min={16}
                  max={135}
                  step={1}
                  unit="mm"
                  onChange={(v) =>
                    onUpdateObject(selectedObject.id, {
                      camera: { ...selectedObject.camera!, focalLength: v },
                    })
                  }
                />
                <BlenderSliderRow
                  label="Clip End"
                  value={selectedObject.camera.clipEnd}
                  min={50}
                  max={2000}
                  step={50}
                  unit="m"
                  onChange={(v) =>
                    onUpdateObject(selectedObject.id, {
                      camera: { ...selectedObject.camera!, clipEnd: v },
                    })
                  }
                />
              </BlenderSection>
            )}

            {selectedObject.kind === 'ARMATURE' && selectedObject.bones && (
              <BlenderSection title="Pose Bones" icon={<Sliders className="w-3.5 h-3.5" />}>
                {selectedObject.bones.map((bone, bIdx) => (
                  <div
                    key={bone.id}
                    className="p-2 rounded bg-[#262626] border border-[#383838] space-y-1.5"
                  >
                    <div className="font-semibold text-[#E5E5E5]">{bone.name}</div>
                    <BlenderSliderRow
                      label="Bend X"
                      value={bone.rotation[0]}
                      min={-80}
                      max={80}
                      step={1}
                      unit="°"
                      onChange={(v) => {
                        const nextBones = [...selectedObject.bones!];
                        nextBones[bIdx] = {
                          ...bone,
                          rotation: [v, bone.rotation[1], bone.rotation[2]],
                        };
                        onUpdateObject(selectedObject.id, { bones: nextBones });
                      }}
                    />
                    <BlenderSliderRow
                      label="Twist Y"
                      value={bone.rotation[1]}
                      min={-80}
                      max={80}
                      step={1}
                      unit="°"
                      onChange={(v) => {
                        const nextBones = [...selectedObject.bones!];
                        nextBones[bIdx] = {
                          ...bone,
                          rotation: [bone.rotation[0], v, bone.rotation[2]],
                        };
                        onUpdateObject(selectedObject.id, { bones: nextBones });
                      }}
                    />
                    <BlenderSliderRow
                      label="Tilt Z"
                      value={bone.rotation[2]}
                      min={-80}
                      max={80}
                      step={1}
                      unit="°"
                      onChange={(v) => {
                        const nextBones = [...selectedObject.bones!];
                        nextBones[bIdx] = {
                          ...bone,
                          rotation: [bone.rotation[0], bone.rotation[1], v],
                        };
                        onUpdateObject(selectedObject.id, { bones: nextBones });
                      }}
                    />
                  </div>
                ))}
              </BlenderSection>
            )}
          </>
        )}

        {/* MATERIAL / PRINCIPLED BSDF */}
        {activeTab === 'MATERIAL' && selectedObject && (
          <>
            <BlenderSection title="Presets" icon={<Sparkles className="w-3.5 h-3.5" />}>
              <div className="grid grid-cols-3 gap-1">
                {MATERIAL_PRESETS.map((p) => (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() => updateMat(p.patch)}
                    className="py-1 px-1.5 rounded-[3px] bg-[#3A3A3A] hover:bg-[#4772B3] text-[#E4E4E4] hover:text-white transition-colors"
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            </BlenderSection>

            <BlenderSection title="Principled BSDF" icon={<Palette className="w-3.5 h-3.5" />}>
              <div className="grid grid-cols-[90px_1fr] items-center gap-2">
                <span className="text-[#C4C4C4] text-right">Base Color</span>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    aria-label="Material Base Color"
                    value={selectedObject.material.baseColor}
                    onChange={(e) => updateMat({ baseColor: e.target.value })}
                    className="w-8 h-[22px] bg-transparent border border-[#3B3B3B] rounded cursor-pointer"
                  />
                  <span className="font-mono text-[#BDBDBD]">
                    {selectedObject.material.baseColor}
                  </span>
                </div>
              </div>

              <BlenderSliderRow
                label="Metallic"
                value={selectedObject.material.metallic}
                min={0}
                max={1}
                step={0.02}
                onChange={(v) => updateMat({ metallic: v })}
              />
              <BlenderSliderRow
                label="Roughness"
                value={selectedObject.material.roughness}
                min={0}
                max={1}
                step={0.02}
                onChange={(v) => updateMat({ roughness: v })}
              />
              <BlenderSliderRow
                label="IOR"
                value={selectedObject.material.ior}
                min={1.0}
                max={2.4}
                step={0.02}
                onChange={(v) => updateMat({ ior: v })}
              />
              <BlenderSliderRow
                label="Clearcoat"
                value={selectedObject.material.clearcoat}
                min={0}
                max={1}
                step={0.05}
                onChange={(v) => updateMat({ clearcoat: v })}
              />
              <BlenderSliderRow
                label="Transmission"
                value={selectedObject.material.transmission}
                min={0}
                max={1}
                step={0.05}
                onChange={(v) => updateMat({ transmission: v })}
              />
              <BlenderSliderRow
                label="Alpha"
                value={selectedObject.material.alpha}
                min={0.05}
                max={1}
                step={0.05}
                onChange={(v) => updateMat({ alpha: v })}
              />

              <div className="pt-1 border-t border-[#3B3B3B] space-y-2">
                <div className="grid grid-cols-[90px_1fr] items-center gap-2">
                  <span className="text-[#C4C4C4] text-right">Texture</span>
                  <select
                    aria-label="Procedural Texture"
                    value={selectedObject.material.proceduralTexture}
                    onChange={(e) =>
                      updateMat({
                        proceduralTexture: e.target.value as ProceduralTextureType,
                      })
                    }
                    className="h-[24px] bg-[#1D1D1D] border border-[#3B3B3B] rounded-[3px] px-2 text-[#EAEAEA] outline-none"
                  >
                    <option value="NONE">None (Solid)</option>
                    <option value="CHECKER">Checker Texture</option>
                    <option value="NOISE">Noise (Perlin)</option>
                    <option value="VORONOI">Voronoi Cells</option>
                    <option value="WAVE">Wave Bands</option>
                    <option value="BRICK">Brick Masonry</option>
                  </select>
                </div>
                {selectedObject.material.proceduralTexture !== 'NONE' && (
                  <>
                    <div className="grid grid-cols-[90px_1fr] items-center gap-2">
                      <span className="text-[#C4C4C4] text-right">Color 2</span>
                      <input
                        type="color"
                        aria-label="Secondary Texture Color"
                        value={selectedObject.material.secondaryColor}
                        onChange={(e) => updateMat({ secondaryColor: e.target.value })}
                        className="w-8 h-[22px] bg-transparent border border-[#3B3B3B] rounded cursor-pointer"
                      />
                    </div>
                    <BlenderSliderRow
                      label="Scale"
                      value={selectedObject.material.textureScale}
                      min={1}
                      max={16}
                      step={0.5}
                      onChange={(v) => updateMat({ textureScale: v })}
                    />
                    <BlenderSliderRow
                      label="Bump"
                      value={selectedObject.material.bumpStrength}
                      min={0}
                      max={1}
                      step={0.05}
                      onChange={(v) => updateMat({ bumpStrength: v })}
                    />
                  </>
                )}
              </div>

              <div className="pt-1 border-t border-[#3B3B3B] space-y-2">
                <div className="grid grid-cols-[90px_1fr] items-center gap-2">
                  <span className="text-[#C4C4C4] text-right">Emission</span>
                  <input
                    type="color"
                    aria-label="Emission Color"
                    value={selectedObject.material.emissionColor}
                    onChange={(e) => updateMat({ emissionColor: e.target.value })}
                    className="w-8 h-[22px] bg-transparent border border-[#3B3B3B] rounded cursor-pointer"
                  />
                </div>
                <BlenderSliderRow
                  label="Emit Power"
                  value={selectedObject.material.emissionStrength}
                  min={0}
                  max={5}
                  step={0.1}
                  onChange={(v) => updateMat({ emissionStrength: v })}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <label className="flex items-center gap-1.5 text-[#D2D2D2] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedObject.material.flatShading}
                    onChange={(e) => updateMat({ flatShading: e.target.checked })}
                    className="accent-[#4772B3]"
                  />
                  <span>Flat Shading</span>
                </label>
                <label className="flex items-center gap-1.5 text-[#D2D2D2] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedObject.material.wireframe}
                    onChange={(e) => updateMat({ wireframe: e.target.checked })}
                    className="accent-[#4772B3]"
                  />
                  <span>Wireframe</span>
                </label>
                <label className="flex items-center gap-1.5 text-[#D2D2D2] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(selectedObject.material.useVertexColors)}
                    onChange={(e) => updateMat({ useVertexColors: e.target.checked })}
                    className="accent-[#4772B3]"
                  />
                  <span>Vertex Colors</span>
                </label>
              </div>
            </BlenderSection>
          </>
        )}

        {/* CONSTRAINTS */}
        {activeTab === 'CONSTRAINTS' && selectedObject && (
          <BlenderSection title="Object Constraints" icon={<Link2 className="w-3.5 h-3.5" />}>
            <div className="grid grid-cols-[90px_1fr] items-center gap-2">
              <span className="text-[#C4C4C4] text-right">Track To</span>
              <select
                aria-label="Track To Constraint Target"
                value={selectedObject.trackToId ?? ''}
                onChange={(e) =>
                  onUpdateObject(selectedObject.id, {
                    trackToId: e.target.value || undefined,
                  })
                }
                className="h-[24px] bg-[#1D1D1D] border border-[#3B3B3B] rounded-[3px] px-2 text-[#EAEAEA] outline-none"
              >
                <option value="">None (Free Rotation)</option>
                {objects
                  .filter((o) => o.id !== selectedObject.id)
                  .map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.name} ({o.kind})
                    </option>
                  ))}
              </select>
            </div>
            {selectedObject.trackToId && (
              <button
                type="button"
                onClick={() => onUpdateObject(selectedObject.id, { trackToId: undefined })}
                className="w-full py-1 rounded-[3px] bg-[#3A3A3A] hover:bg-[#7A3434] text-[#E6E6E6]"
              >
                Clear Track To Constraint
              </button>
            )}
          </BlenderSection>
        )}

        {/* PHYSICS */}
        {activeTab === 'PHYSICS' && selectedObject && (
          <BlenderSection title="Rigid Body Physics" icon={<Atom className="w-3.5 h-3.5" />}>
            <div className="grid grid-cols-3 gap-1">
              {(['NONE', 'ACTIVE', 'PASSIVE'] as const).map((rb) => (
                <button
                  key={rb}
                  type="button"
                  onClick={() =>
                    onUpdateObject(selectedObject.id, {
                      physics: {
                        mass: selectedObject.physics?.mass ?? 1,
                        bounciness: selectedObject.physics?.bounciness ?? 0.2,
                        friction: selectedObject.physics?.friction ?? 0.5,
                        velocityY: 0,
                        rigidBody: rb,
                      },
                    })
                  }
                  className={`py-1 rounded-[3px] text-[10px] font-medium ${
                    (selectedObject.physics?.rigidBody ?? 'NONE') === rb
                      ? 'bg-[#4772B3] text-white'
                      : 'bg-[#222222] text-[#B8B8B8]'
                  }`}
                >
                  {rb}
                </button>
              ))}
            </div>
            {(selectedObject.physics?.rigidBody ?? 'NONE') !== 'NONE' && (
              <>
                <BlenderSliderRow
                  label="Mass"
                  value={selectedObject.physics?.mass ?? 1}
                  min={0.1}
                  max={50}
                  step={0.5}
                  unit="kg"
                  onChange={(v) =>
                    onUpdateObject(selectedObject.id, {
                      physics: { ...selectedObject.physics!, mass: v },
                    })
                  }
                />
                <BlenderSliderRow
                  label="Bounciness"
                  value={selectedObject.physics?.bounciness ?? 0.2}
                  min={0}
                  max={0.95}
                  step={0.05}
                  onChange={(v) =>
                    onUpdateObject(selectedObject.id, {
                      physics: { ...selectedObject.physics!, bounciness: v },
                    })
                  }
                />
                <button
                  type="button"
                  onClick={() =>
                    onUpdateObject(selectedObject.id, {
                      physics: { ...selectedObject.physics!, velocityY: 0 },
                      position: [selectedObject.position[0], 3.0, selectedObject.position[2]],
                    })
                  }
                  className="w-full py-1 rounded-[3px] bg-[#3A3A3A] hover:bg-[#4772B3] text-[#E6E6E6]"
                >
                  Drop from Y = 3.0m
                </button>
              </>
            )}
          </BlenderSection>
        )}

        {!selectedObject &&
          ['OBJECT', 'MODIFIERS', 'DATA', 'MATERIAL', 'CONSTRAINTS', 'PHYSICS'].includes(activeTab) && (
            <div className="p-4 text-center text-[#8C8C8C]">
              Select an object in the 3D Viewport or Outliner to inspect its properties.
            </div>
          )}
      </div>
    </div>
  );
};
