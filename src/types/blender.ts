export type WorkspaceTab =
  | 'Layout'
  | 'Modeling'
  | 'Sculpting'
  | 'UV Editing'
  | 'Texture Paint'
  | 'Shading'
  | 'Geometry Nodes'
  | 'Animation'
  | 'Rendering'
  | 'Compositing';

export type InteractionMode =
  | 'OBJECT'
  | 'EDIT'
  | 'SCULPT'
  | 'VERTEX_PAINT'
  | 'TEXTURE_PAINT'
  | 'WEIGHT_PAINT'
  | 'POSE';

export type ShadingMode = 'WIREFRAME' | 'SOLID' | 'MATERIAL' | 'RENDERED';

export type ToolType =
  | 'SELECT'
  | 'CURSOR'
  | 'MOVE'
  | 'ROTATE'
  | 'SCALE'
  | 'EXTRUDE'
  | 'INSET'
  | 'BEVEL_MESH'
  | 'SUBDIVIDE'
  | 'SMOOTH_MESH'
  | 'SCULPT_DRAW'
  | 'SCULPT_INFLATE'
  | 'SCULPT_SMOOTH'
  | 'SCULPT_GRAB'
  | 'SCULPT_CREASE'
  | 'SCULPT_FLATTEN'
  | 'SCULPT_PINCH'
  | 'SCULPT_CLAY'
  | 'PAINT_BRUSH';

export type PropertiesTab =
  | 'RENDER'
  | 'OUTPUT'
  | 'WORLD'
  | 'OBJECT'
  | 'MODIFIERS'
  | 'DATA'
  | 'MATERIAL'
  | 'CONSTRAINTS'
  | 'PHYSICS';

export type MeshPrimitiveType =
  | 'cube'
  | 'uv_sphere'
  | 'ico_sphere'
  | 'cylinder'
  | 'cone'
  | 'torus'
  | 'plane'
  | 'monkey'
  | 'torus_knot'
  | 'grid'
  | 'circle'
  | 'curve_bezier'
  | 'text3d'
  | 'metaball'
  | 'grease_pencil';

export type ObjectKind = 'MESH' | 'LIGHT' | 'CAMERA' | 'ARMATURE' | 'EMPTY';

export type LightKind = 'POINT' | 'SUN' | 'SPOT' | 'AREA';

export type ProceduralTextureType = 'NONE' | 'CHECKER' | 'NOISE' | 'VORONOI' | 'WAVE' | 'BRICK';

export type ModifierType =
  | 'SUBSURF'
  | 'MIRROR'
  | 'ARRAY'
  | 'BEVEL'
  | 'WIREFRAME'
  | 'DISPLACE'
  | 'DECIMATE'
  | 'SOLIDIFY'
  | 'SIMPLE_DEFORM'
  | 'WAVE';

export interface ModifierConfig {
  id: string;
  type: ModifierType;
  name: string;
  enabled: boolean;
  levels?: number;
  axis?: 'X' | 'Y' | 'Z';
  count?: number;
  offset?: [number, number, number];
  amount?: number;
  thickness?: number;
  strength?: number;
  scale?: number;
  ratio?: number;
  angle?: number;
  deformMode?: 'TWIST' | 'TAPER' | 'BEND';
  speed?: number;
}

export interface MaterialConfig {
  name: string;
  baseColor: string;
  secondaryColor: string;
  metallic: number;
  roughness: number;
  ior: number;
  alpha: number;
  transmission: number;
  clearcoat: number;
  emissionColor: string;
  emissionStrength: number;
  proceduralTexture: ProceduralTextureType;
  textureScale: number;
  bumpStrength: number;
  wireframe: boolean;
  flatShading: boolean;
  useVertexColors?: boolean;
}

export interface LightConfig {
  lightType: LightKind;
  color: string;
  energy: number;
  distance: number;
  spotAngle: number;
  castShadow: boolean;
}

export interface CameraConfig {
  focalLength: number;
  clipStart: number;
  clipEnd: number;
  dofEnabled: boolean;
  focusDistance: number;
}

export interface ArmatureBone {
  id: string;
  name: string;
  head: [number, number, number];
  tail: [number, number, number];
  rotation: [number, number, number];
}

export interface PhysicsConfig {
  rigidBody: 'NONE' | 'ACTIVE' | 'PASSIVE';
  mass: number;
  bounciness: number;
  friction: number;
  velocityY?: number;
}

export interface KeyframeData {
  frame: number;
  position: [number, number, number];
  rotation: [number, number, number];
  scale: [number, number, number];
}

export interface SerializedGeometry {
  positions: number[];
  normals: number[];
  uvs: number[];
  colors?: number[] | null;
  indices: number[] | null;
}

export interface SceneObjectData {
  id: string;
  name: string;
  kind: ObjectKind;
  collection: string;
  visible: boolean;
  renderVisible: boolean;
  locked: boolean;
  position: [number, number, number];
  rotation: [number, number, number]; // Euler in degrees for Blender UI
  scale: [number, number, number];
  meshType?: MeshPrimitiveType;
  textContent?: string;
  customGeometry?: SerializedGeometry;
  material: MaterialConfig;
  modifiers: ModifierConfig[];
  light?: LightConfig;
  camera?: CameraConfig;
  bones?: ArmatureBone[];
  physics?: PhysicsConfig;
  trackToId?: string;
  interpolation?: 'LINEAR' | 'BEZIER' | 'BOUNCE';
  keyframes: KeyframeData[];
}

export interface WorldSettings {
  backgroundColor: string;
  horizonColor: string;
  strength: number;
  hdriPreset: 'STUDIO' | 'SUNSET' | 'NIGHT' | 'CYCLES_GREY';
  fogDensity: number;
  gridVisible: boolean;
  axesVisible: boolean;
  overlaysVisible: boolean;
  xrayMode: boolean;
  backfaceCulling?: boolean;
  cavityShading?: boolean;
}

export interface CompositorSettings {
  enabled: boolean;
  contrast: number;
  saturation: number;
  vignette: number;
  glare: number;
}

export interface RenderSettings {
  engine: 'EEVEE' | 'CYCLES';
  samples: number;
  resolutionX: number;
  resolutionY: number;
  exposure: number;
  shadows: boolean;
  bloom: boolean;
  compositor?: CompositorSettings;
}

export interface TimelineState {
  currentFrame: number;
  startFrame: number;
  endFrame: number;
  fps: number;
  isPlaying: boolean;
  autoKeying: boolean;
}

export interface MeshStats {
  objects: number;
  vertices: number;
  edges: number;
  faces: number;
  triangles: number;
}
