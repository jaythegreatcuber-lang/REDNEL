import React, { useState, useRef } from 'react';
import { BlenderSliderRow } from './BlenderInput';
import type {
  CompositorSettings,
  MaterialConfig,
  ModifierType,
  ProceduralTextureType,
  RenderSettings,
  SceneObjectData,
} from '../types/blender';
import type { EditOperationType } from '../engine/meshGeometry';

interface ShaderNodeEditorProps {
  selectedObject: SceneObjectData | null;
  onUpdateMaterial: (id: string, patch: Partial<MaterialConfig>) => void;
  onEditGeometryOp?: (id: string, op: EditOperationType) => void;
  onAddModifier?: (id: string, type: ModifierType) => void;
  renderSettings?: RenderSettings;
  onUpdateRender?: (patch: Partial<RenderSettings>) => void;
  mode: 'SHADER' | 'UV' | 'GEOMETRY' | 'COMPOSITOR';
  uvPoints?: Float32Array | null;
}

interface NodePos {
  x: number;
  y: number;
}

export const ShaderNodeEditor: React.FC<ShaderNodeEditorProps> = ({
  selectedObject,
  onUpdateMaterial,
  onEditGeometryOp,
  onAddModifier,
  renderSettings,
  onUpdateRender,
  mode,
  uvPoints,
}) => {
  const [nodes, setNodes] = useState<Record<string, NodePos>>({
    tex: { x: 28, y: 34 },
    bsdf: { x: 286, y: 20 },
    output: { x: 584, y: 60 },
  });

  const dragRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const startDrag = (id: string, e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      id,
      startX: e.clientX,
      startY: e.clientY,
      origX: nodes[id]?.x ?? 40,
      origY: nodes[id]?.y ?? 40,
    };
  };

  const moveDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    const id = dragRef.current.id;
    setNodes((prev) => ({
      ...prev,
      [id]: {
        x: Math.max(8, dragRef.current!.origX + dx),
        y: Math.max(8, dragRef.current!.origY + dy),
      },
    }));
  };

  const endDrag = () => {
    dragRef.current = null;
  };

  const makeCurve = (x1: number, y1: number, x2: number, y2: number) => {
    const cx = Math.abs(x2 - x1) * 0.48;
    return `M ${x1} ${y1} C ${x1 + cx} ${y1}, ${x2 - cx} ${y2}, ${x2} ${y2}`;
  };

  // UV IMAGE EDITOR
  if (mode === 'UV') {
    const triLines: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
    if (uvPoints && uvPoints.length >= 6) {
      const limit = Math.min(uvPoints.length, 3600);
      for (let i = 0; i + 5 < limit; i += 6) {
        const u0 = uvPoints[i] * 256;
        const v0 = (1 - uvPoints[i + 1]) * 256;
        const u1 = uvPoints[i + 2] * 256;
        const v1 = (1 - uvPoints[i + 3]) * 256;
        const u2 = uvPoints[i + 4] * 256;
        const v2 = (1 - uvPoints[i + 5]) * 256;
        triLines.push({ x1: u0, y1: v0, x2: u1, y2: v1 });
        triLines.push({ x1: u1, y1: v1, x2: u2, y2: v2 });
        triLines.push({ x1: u2, y1: v2, x2: u0, y2: v0 });
      }
    }

    return (
      <div className="flex flex-col h-full bg-[#242424] text-[11px] select-none">
        <div className="h-[28px] px-2.5 blender-area-header flex items-center justify-between gap-2 shrink-0">
          <span className="font-semibold text-[#E0E0E0] truncate">
            UV Editor {selectedObject ? `— ${selectedObject.name}` : ''}
          </span>
          <span className="text-[#9E9E9E] font-mono tabular-nums shrink-0">
            {Math.floor((uvPoints?.length ?? 0) / 6)} Tris
          </span>
        </div>

        {selectedObject && selectedObject.kind === 'MESH' && onEditGeometryOp && (
          <div className="px-2.5 py-1.5 bg-[#202020] border-b border-[#141414] flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onEditGeometryOp(selectedObject.id, 'PROJECT_UV_BOX')}
              className="px-2 py-1 rounded-[3px] bg-[#363636] hover:bg-[#4772B3] text-[#E6E6E6] hover:text-white text-[10px] font-medium"
            >
              Cube Project UV
            </button>
            <button
              type="button"
              onClick={() => onEditGeometryOp(selectedObject.id, 'PROJECT_UV_SPHERE')}
              className="px-2 py-1 rounded-[3px] bg-[#363636] hover:bg-[#4772B3] text-[#E6E6E6] hover:text-white text-[10px] font-medium"
            >
              Sphere Unwrap
            </button>
          </div>
        )}

        <div className="flex-1 flex items-center justify-center p-3 overflow-hidden bg-[#1D1D1D]">
          <div className="relative w-full max-w-[260px] aspect-square bg-[#2A2A2A] border border-[#444444] rounded-[2px] overflow-hidden">
            <svg viewBox="0 0 256 256" className="w-full h-full">
              {[32, 64, 96, 128, 160, 192, 224].map((p) => (
                <g key={p}>
                  <line x1={p} y1={0} x2={p} y2={256} stroke="#383838" strokeWidth="1" />
                  <line x1={0} y1={p} x2={256} y2={p} stroke="#383838" strokeWidth="1" />
                </g>
              ))}
              {triLines.map((l, idx) => (
                <line
                  key={idx}
                  x1={l.x1}
                  y1={l.y1}
                  x2={l.x2}
                  y2={l.y2}
                  stroke="#E87D0D"
                  strokeWidth="0.9"
                  strokeOpacity="0.85"
                />
              ))}
            </svg>
          </div>
        </div>
      </div>
    );
  }

  // COMPOSITOR NODE GRAPH
  if (mode === 'COMPOSITOR' && renderSettings && onUpdateRender) {
    const comp: CompositorSettings = renderSettings.compositor ?? {
      enabled: true,
      contrast: 1.04,
      saturation: 1.05,
      vignette: 0.15,
      glare: 0.2,
    };
    const updateComp = (patch: Partial<CompositorSettings>) => {
      onUpdateRender({ compositor: { ...comp, ...patch } });
    };

    return (
      <div className="flex flex-col h-full bg-[#1E1E1E] text-[11px] select-none overflow-hidden">
        <div className="h-[28px] px-2.5 blender-area-header flex items-center justify-between shrink-0">
          <span className="font-semibold text-[#E2E2E2]">
            Compositor — Scene Post-Processing
          </span>
          <label className="flex items-center gap-1.5 text-[#D0D0D0] cursor-pointer">
            <input
              type="checkbox"
              checked={comp.enabled}
              onChange={(e) => updateComp({ enabled: e.target.checked })}
              className="accent-[#4772B3]"
            />
            <span>Use Nodes</span>
          </label>
        </div>

        <div
          className="relative flex-1 overflow-auto p-4"
          style={{
            backgroundImage: 'radial-gradient(#343434 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        >
          <div className="relative min-w-[740px] h-[195px]">
            <svg className="absolute inset-0 w-full h-full pointer-events-none">
              <path d={makeCurve(185, 62, 265, 62)} fill="none" stroke="#C9B349" strokeWidth="2.4" />
              <path d={makeCurve(495, 62, 575, 62)} fill="none" stroke="#C9B349" strokeWidth="2.4" />
            </svg>

            <div className="absolute left-4 top-5 w-[170px] rounded-[5px] bg-[#2B2B2B] border border-[#141414] shadow-lg overflow-hidden">
              <div className="px-2.5 py-1 bg-[#7A3030] text-white font-semibold">
                Render Layers
              </div>
              <div className="p-2.5 space-y-1.5 text-[#D0D0D0]">
                <div className="flex items-center justify-between">
                  <span>Image</span>
                  <span className="w-2.5 h-2.5 rounded-full bg-[#C9B349]" />
                </div>
                <div className="text-[10px] text-[#8E8E8E]">
                  {renderSettings.resolutionX}×{renderSettings.resolutionY}
                </div>
              </div>
            </div>

            <div className="absolute left-[265px] top-3 w-[230px] rounded-[5px] bg-[#2B2B2B] border border-[#E87D0D] shadow-lg overflow-hidden">
              <div className="px-2.5 py-1 bg-[#4B3B78] text-white font-semibold">
                Color Balance &amp; Glare
              </div>
              <div className="p-2 space-y-1.5">
                <BlenderSliderRow
                  label="Contrast"
                  value={comp.contrast}
                  min={0.6}
                  max={1.6}
                  step={0.02}
                  onChange={(v) => updateComp({ contrast: v })}
                />
                <BlenderSliderRow
                  label="Saturation"
                  value={comp.saturation}
                  min={0}
                  max={1.8}
                  step={0.05}
                  onChange={(v) => updateComp({ saturation: v })}
                />
                <BlenderSliderRow
                  label="Vignette"
                  value={comp.vignette}
                  min={0}
                  max={0.85}
                  step={0.05}
                  onChange={(v) => updateComp({ vignette: v })}
                />
                <BlenderSliderRow
                  label="Glare Bloom"
                  value={comp.glare}
                  min={0}
                  max={1}
                  step={0.05}
                  onChange={(v) => updateComp({ glare: v })}
                />
              </div>
            </div>

            <div className="absolute left-[575px] top-5 w-[150px] rounded-[5px] bg-[#2B2B2B] border border-[#141414] shadow-lg overflow-hidden">
              <div className="px-2.5 py-1 bg-[#7A3030] text-white font-semibold">
                Composite
              </div>
              <div className="p-2.5 space-y-1.5 text-[#CCCCCC]">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#C9B349]" />
                  <span>Final Image</span>
                </div>
                <div className="text-[10px] text-[#909090]">Applied on F12</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // GEOMETRY NODES WORKSPACE
  if (mode === 'GEOMETRY') {
    return (
      <div className="flex flex-col h-full bg-[#1E1E1E] text-[11px] select-none overflow-hidden">
        <div className="h-[28px] px-2.5 blender-area-header flex items-center justify-between shrink-0">
          <span className="font-semibold text-[#E2E2E2]">
            Geometry Nodes {selectedObject ? `— ${selectedObject.name}` : ''}
          </span>
          <span className="text-[#9E9E9E]">Procedural Modifier Graph</span>
        </div>

        {!selectedObject || selectedObject.kind !== 'MESH' ? (
          <div className="flex-1 flex items-center justify-center text-[#8C8C8C]">
            Select a Mesh object to build procedural Geometry Nodes.
          </div>
        ) : (
          <div
            className="relative flex-1 overflow-auto p-4"
            style={{
              backgroundImage: 'radial-gradient(#343434 1px, transparent 1px)',
              backgroundSize: '20px 20px',
            }}
          >
            <div className="relative min-w-[740px] h-[190px]">
              <svg className="absolute inset-0 w-full h-full pointer-events-none">
                <path d={makeCurve(165, 66, 235, 66)} fill="none" stroke="#48B884" strokeWidth="2.5" />
                <path d={makeCurve(505, 66, 575, 66)} fill="none" stroke="#48B884" strokeWidth="2.5" />
              </svg>

              <div className="absolute left-4 top-6 w-[150px] rounded-[5px] bg-[#2B2B2B] border border-[#141414] shadow-lg overflow-hidden">
                <div className="px-2.5 py-1 bg-[#2D6E4E] text-white font-semibold">
                  Group Input
                </div>
                <div className="p-2.5 flex items-center justify-between text-[#D8D8D8]">
                  <span>Geometry</span>
                  <span className="w-2.5 h-2.5 rounded-full bg-[#48B884]" />
                </div>
              </div>

              <div className="absolute left-[235px] top-3 w-[270px] rounded-[5px] bg-[#2B2B2B] border border-[#E87D0D] shadow-lg overflow-hidden">
                <div className="px-2.5 py-1 bg-[#286173] text-white font-semibold">
                  Procedural Mesh Nodes
                </div>
                <div className="p-2 space-y-1.5">
                  <div className="text-[10px] text-[#B4B4B4]">
                    Active Stack: {selectedObject.modifiers.length} node(s)
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    {(
                      [
                        ['SUBSURF', '+ Subdivide Mesh'],
                        ['ARRAY', '+ Instance Array'],
                        ['DISPLACE', '+ Noise Displace'],
                        ['WAVE', '+ Time Wave'],
                        ['SOLIDIFY', '+ Solidify Shell'],
                        ['SIMPLE_DEFORM', '+ Twist Deform'],
                      ] as Array<[ModifierType, string]>
                    ).map(([mType, label]) => (
                      <button
                        key={mType}
                        type="button"
                        onClick={() => onAddModifier?.(selectedObject.id, mType)}
                        className="px-2 py-1 rounded-[3px] bg-[#1F1F1F] hover:bg-[#4772B3] text-[#E4E4E4] hover:text-white text-left text-[10px] transition-colors"
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="absolute left-[575px] top-6 w-[150px] rounded-[5px] bg-[#2B2B2B] border border-[#141414] shadow-lg overflow-hidden">
                <div className="px-2.5 py-1 bg-[#7A3030] text-white font-semibold">
                  Group Output
                </div>
                <div className="p-2.5 flex items-center gap-2 text-[#D8D8D8]">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#48B884]" />
                  <span>Geometry</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // SHADER NODE EDITOR
  if (!selectedObject) {
    return (
      <div className="h-full bg-[#242424] flex items-center justify-center text-[11px] text-[#8E8E8E]">
        Select a mesh object to edit its Shader Nodes.
      </div>
    );
  }

  const mat = selectedObject.material;
  const texOutX = nodes.tex.x + 210;
  const texOutY = nodes.tex.y + 58;
  const bsdfInX = nodes.bsdf.x;
  const bsdfInY = nodes.bsdf.y + 52;
  const bsdfOutX = nodes.bsdf.x + 240;
  const bsdfOutY = nodes.bsdf.y + 42;
  const outInX = nodes.output.x;
  const outInY = nodes.output.y + 42;

  return (
    <div className="flex flex-col h-full bg-[#1E1E1E] text-[11px] select-none overflow-hidden">
      <div className="h-[28px] px-2.5 blender-area-header flex items-center justify-between shrink-0">
        <span className="font-semibold text-[#E2E2E2]">
          Shader Editor — {mat.name}
        </span>
        <span className="text-[#9E9E9E]">Object · Principled BSDF Graph</span>
      </div>

      <div
        className="relative flex-1 overflow-auto"
        style={{
          backgroundImage:
            'radial-gradient(#343434 1px, transparent 1px), radial-gradient(#262626 1px, transparent 1px)',
          backgroundSize: '20px 20px',
          backgroundColor: '#1E1E1E',
        }}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
      >
        <div className="relative min-w-[780px] min-h-[250px] h-full">
          <svg className="absolute inset-0 w-full h-full pointer-events-none">
            <path
              d={makeCurve(texOutX, texOutY, bsdfInX, bsdfInY)}
              fill="none"
              stroke={mat.proceduralTexture === 'NONE' ? '#666666' : '#E2C044'}
              strokeWidth="2.4"
              strokeDasharray={mat.proceduralTexture === 'NONE' ? '4 4' : undefined}
            />
            <path
              d={makeCurve(bsdfOutX, bsdfOutY, outInX, outInY)}
              fill="none"
              stroke="#48B868"
              strokeWidth="2.6"
            />
          </svg>

          {/* Procedural Texture Node */}
          <div
            style={{ left: nodes.tex.x, top: nodes.tex.y }}
            className="absolute w-[210px] rounded-[5px] bg-[#2B2B2B] border border-[#141414] shadow-lg overflow-hidden"
          >
            <div
              onPointerDown={(e) => startDrag('tex', e)}
              className="px-2.5 py-1 bg-[#7A5934] text-white font-semibold cursor-grab active:cursor-grabbing flex items-center justify-between"
            >
              <span>Procedural Texture</span>
              <span className="w-2.5 h-2.5 rounded-full bg-[#E2C044] border border-[#1A1A1A]" />
            </div>
            <div className="p-2 space-y-1.5">
              <select
                aria-label="Node Texture Type"
                value={mat.proceduralTexture}
                onChange={(e) =>
                  onUpdateMaterial(selectedObject.id, {
                    proceduralTexture: e.target.value as ProceduralTextureType,
                  })
                }
                className="w-full h-[22px] bg-[#1C1C1C] border border-[#3C3C3C] rounded-[3px] px-1.5 text-[#E5E5E5] outline-none"
              >
                <option value="NONE">Solid Color (Bypass)</option>
                <option value="CHECKER">Checker Texture</option>
                <option value="NOISE">Noise Texture</option>
                <option value="VORONOI">Voronoi Texture</option>
                <option value="WAVE">Wave Texture</option>
                <option value="BRICK">Brick Texture</option>
              </select>
              <BlenderSliderRow
                label="Scale"
                value={mat.textureScale}
                min={1}
                max={16}
                step={0.5}
                onChange={(v) =>
                  onUpdateMaterial(selectedObject.id, { textureScale: v })
                }
              />
              <div className="flex items-center justify-between pt-0.5">
                <span className="text-[#C2C2C2]">Color 2</span>
                <input
                  type="color"
                  aria-label="Node Secondary Color"
                  value={mat.secondaryColor}
                  onChange={(e) =>
                    onUpdateMaterial(selectedObject.id, {
                      secondaryColor: e.target.value,
                    })
                  }
                  className="w-10 h-[18px] bg-transparent border border-[#3B3B3B] rounded cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Principled BSDF Node */}
          <div
            style={{ left: nodes.bsdf.x, top: nodes.bsdf.y }}
            className="absolute w-[240px] rounded-[5px] bg-[#2B2B2B] border border-[#E87D0D] shadow-lg overflow-hidden"
          >
            <div
              onPointerDown={(e) => startDrag('bsdf', e)}
              className="px-2.5 py-1 bg-[#2B6644] text-white font-semibold cursor-grab active:cursor-grabbing flex items-center justify-between"
            >
              <span>Principled BSDF</span>
              <span className="w-2.5 h-2.5 rounded-full bg-[#48B868] border border-[#1A1A1A]" />
            </div>
            <div className="p-2 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[#C4C4C4]">Base Color</span>
                <input
                  type="color"
                  aria-label="Node Base Color"
                  value={mat.baseColor}
                  onChange={(e) =>
                    onUpdateMaterial(selectedObject.id, { baseColor: e.target.value })
                  }
                  className="w-12 h-[18px] bg-transparent border border-[#3B3B3B] rounded cursor-pointer"
                />
              </div>
              <BlenderSliderRow
                label="Metallic"
                value={mat.metallic}
                min={0}
                max={1}
                step={0.02}
                onChange={(v) =>
                  onUpdateMaterial(selectedObject.id, { metallic: v })
                }
              />
              <BlenderSliderRow
                label="Roughness"
                value={mat.roughness}
                min={0}
                max={1}
                step={0.02}
                onChange={(v) =>
                  onUpdateMaterial(selectedObject.id, { roughness: v })
                }
              />
              <BlenderSliderRow
                label="Coat Weight"
                value={mat.clearcoat}
                min={0}
                max={1}
                step={0.05}
                onChange={(v) =>
                  onUpdateMaterial(selectedObject.id, { clearcoat: v })
                }
              />
              <BlenderSliderRow
                label="Emit Power"
                value={mat.emissionStrength}
                min={0}
                max={5}
                step={0.1}
                onChange={(v) =>
                  onUpdateMaterial(selectedObject.id, { emissionStrength: v })
                }
              />
            </div>
          </div>

          {/* Material Output Node */}
          <div
            style={{ left: nodes.output.x, top: nodes.output.y }}
            className="absolute w-[155px] rounded-[5px] bg-[#2B2B2B] border border-[#141414] shadow-lg overflow-hidden"
          >
            <div
              onPointerDown={(e) => startDrag('output', e)}
              className="px-2.5 py-1 bg-[#7A3030] text-white font-semibold cursor-grab active:cursor-grabbing"
            >
              Material Output
            </div>
            <div className="p-2.5 space-y-2 text-[#CCCCCC]">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#48B868] border border-[#1A1A1A] -ml-3.5" />
                <span>Surface</span>
              </div>
              <div className="flex items-center gap-2 text-[#888888]">
                <span className="w-2.5 h-2.5 rounded-full bg-[#48B884]/40 border border-[#1A1A1A] -ml-3.5" />
                <span>Volume</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
