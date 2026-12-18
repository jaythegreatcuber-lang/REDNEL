import type {
  ArmatureBone,
  LightKind,
  MaterialConfig,
  MeshPrimitiveType,
  ModifierConfig,
  ModifierType,
  RenderSettings,
  SceneObjectData,
  TimelineState,
  WorldSettings,
} from '../types/blender';

export function createDefaultMaterial(name = 'Material', baseColor = '#CCCCCC'): MaterialConfig {
  return {
    name,
    baseColor,
    secondaryColor: '#3B5998',
    metallic: 0.0,
    roughness: 0.5,
    ior: 1.45,
    alpha: 1.0,
    transmission: 0.0,
    clearcoat: 0.0,
    emissionColor: '#000000',
    emissionStrength: 0.0,
    proceduralTexture: 'NONE',
    textureScale: 4.0,
    bumpStrength: 0.25,
    wireframe: false,
    flatShading: false,
    useVertexColors: false,
  };
}

export function createMeshObject(
  id: string,
  name: string,
  meshType: MeshPrimitiveType,
  position: [number, number, number] = [0, 0, 0],
  baseColor = '#CCCCCC',
  textContent?: string
): SceneObjectData {
  return {
    id,
    name,
    kind: 'MESH',
    collection: 'Scene Collection',
    visible: true,
    renderVisible: true,
    locked: false,
    position,
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    meshType,
    textContent: meshType === 'text3d' ? textContent ?? 'BLENDER' : textContent,
    material: createDefaultMaterial(`${name} Mat`, baseColor),
    modifiers: [],
    physics: {
      rigidBody: 'NONE',
      mass: 1.0,
      bounciness: 0.2,
      friction: 0.5,
      velocityY: 0,
    },
    interpolation: 'BEZIER',
    keyframes: [],
  };
}

export function createLightObject(
  id: string,
  name: string,
  lightType: LightKind = 'POINT',
  position: [number, number, number] = [4, 5, 4]
): SceneObjectData {
  return {
    id,
    name,
    kind: 'LIGHT',
    collection: 'Scene Collection',
    visible: true,
    renderVisible: true,
    locked: false,
    position,
    rotation: lightType === 'SUN' || lightType === 'SPOT' ? [-35, 30, 0] : [0, 0, 0],
    scale: [1, 1, 1],
    material: createDefaultMaterial('Light', '#FFF5E4'),
    modifiers: [],
    light: {
      lightType,
      color: lightType === 'SUN' ? '#FFF6E8' : '#FFFFFF',
      energy: lightType === 'SUN' ? 2.8 : 85,
      distance: 25,
      spotAngle: 45,
      castShadow: true,
    },
    keyframes: [],
  };
}

export function createCameraObject(
  id: string,
  name = 'Camera',
  position: [number, number, number] = [-4.6, 3.2, 4.2]
): SceneObjectData {
  return {
    id,
    name,
    kind: 'CAMERA',
    collection: 'Scene Collection',
    visible: true,
    renderVisible: true,
    locked: false,
    position,
    rotation: [-28, 45, 0],
    scale: [1, 1, 1],
    material: createDefaultMaterial('Camera', '#444444'),
    modifiers: [],
    camera: {
      focalLength: 50,
      clipStart: 0.1,
      clipEnd: 1000,
      dofEnabled: false,
      focusDistance: 10,
    },
    keyframes: [],
  };
}

export function createArmatureObject(
  id: string,
  name = 'Armature',
  position: [number, number, number] = [0, 0, 0]
): SceneObjectData {
  const bones: ArmatureBone[] = [
    { id: 'bone_root', name: 'Spine.001', head: [0, 0, 0], tail: [0, 1.1, 0], rotation: [0, 0, 0] },
    { id: 'bone_chest', name: 'Spine.002', head: [0, 1.1, 0], tail: [0, 2.1, 0], rotation: [0, 0, 0] },
    { id: 'bone_head', name: 'Head', head: [0, 2.1, 0], tail: [0, 2.8, 0], rotation: [0, 0, 0] },
  ];
  return {
    id,
    name,
    kind: 'ARMATURE',
    collection: 'Scene Collection',
    visible: true,
    renderVisible: true,
    locked: false,
    position,
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    material: createDefaultMaterial('Bone', '#E5E5E5'),
    modifiers: [],
    bones,
    keyframes: [],
  };
}

export function createEmptyObject(
  id: string,
  name = 'Empty',
  position: [number, number, number] = [0, 1, 0]
): SceneObjectData {
  return {
    id,
    name,
    kind: 'EMPTY',
    collection: 'Scene Collection',
    visible: true,
    renderVisible: false,
    locked: false,
    position,
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    material: createDefaultMaterial('Empty', '#AAAAAA'),
    modifiers: [],
    keyframes: [],
  };
}

export function createDefaultModifier(type: ModifierType, id: string): ModifierConfig {
  switch (type) {
    case 'SUBSURF':
      return { id, type, name: 'Subdivision', enabled: true, levels: 1 };
    case 'MIRROR':
      return { id, type, name: 'Mirror', enabled: true, axis: 'X' };
    case 'ARRAY':
      return { id, type, name: 'Array', enabled: true, count: 3, offset: [2.4, 0, 0] };
    case 'BEVEL':
      return { id, type, name: 'Bevel', enabled: true, amount: 0.14 };
    case 'WIREFRAME':
      return { id, type, name: 'Wireframe', enabled: true, thickness: 0.04 };
    case 'DISPLACE':
      return { id, type, name: 'Displace', enabled: true, strength: 0.25, scale: 2.2 };
    case 'DECIMATE':
      return { id, type, name: 'Decimate', enabled: true, ratio: 0.5 };
    case 'SOLIDIFY':
      return { id, type, name: 'Solidify', enabled: true, thickness: 0.12 };
    case 'SIMPLE_DEFORM':
      return {
        id,
        type,
        name: 'SimpleDeform',
        enabled: true,
        deformMode: 'TWIST',
        angle: 45,
      };
    case 'WAVE':
      return {
        id,
        type,
        name: 'Wave',
        enabled: true,
        strength: 0.18,
        scale: 3.0,
        speed: 0.25,
      };
  }
}

export function createStartupSceneObjects(): SceneObjectData[] {
  return [
    createCameraObject('obj_camera', 'Camera', [-4.6, 3.2, 4.2]),
    createMeshObject('obj_cube', 'Cube', 'cube', [0, 1, 0], '#CCCCCC'),
    createLightObject('obj_light', 'Light', 'POINT', [3.2, 3.8, -2.4]),
  ];
}

export function createStudioShowcaseObjects(): SceneObjectData[] {
  const suzanne = createMeshObject('obj_suzanne', 'Suzanne', 'monkey', [0, 1.35, 0], '#E59553');
  suzanne.material.roughness = 0.35;
  suzanne.material.metallic = 0.15;
  suzanne.modifiers = [{ id: 'mod_sub', type: 'SUBSURF', name: 'Subdivision', enabled: true, levels: 1 }];
  suzanne.keyframes = [
    { frame: 1, position: [0, 1.35, 0], rotation: [0, -25, 0], scale: [1, 1, 1] },
    { frame: 30, position: [0, 1.7, 0], rotation: [0, 25, 0], scale: [1, 1, 1] },
    { frame: 60, position: [0, 1.35, 0], rotation: [0, -25, 0], scale: [1, 1, 1] },
  ];

  const pedestal = createMeshObject('obj_pedestal', 'Pedestal', 'cylinder', [0, 0.25, 0], '#3D424A');
  pedestal.scale = [1.8, 0.25, 1.8];
  pedestal.material.metallic = 0.65;
  pedestal.material.roughness = 0.28;

  const torus = createMeshObject('obj_ring', 'Halo Torus', 'torus', [0, 1.45, -0.65], '#4772B3');
  torus.rotation = [12, -10, 0];
  torus.scale = [1.75, 1.75, 0.35];
  torus.material.metallic = 0.85;
  torus.material.roughness = 0.18;

  return [
    createCameraObject('obj_camera', 'Camera', [-4.8, 3.2, 4.6]),
    suzanne,
    pedestal,
    torus,
    createLightObject('obj_key_light', 'Key Light', 'POINT', [4.5, 6.0, 4.0]),
    createLightObject('obj_sun_light', 'Sun Rim', 'SUN', [-4.0, 5.5, -4.0]),
  ];
}

export const INITIAL_WORLD_SETTINGS: WorldSettings = {
  backgroundColor: '#3A3A3A',
  horizonColor: '#292929',
  strength: 1.0,
  hdriPreset: 'STUDIO',
  fogDensity: 0.0,
  gridVisible: true,
  axesVisible: true,
  overlaysVisible: true,
  xrayMode: false,
  backfaceCulling: false,
  cavityShading: true,
};

export const INITIAL_RENDER_SETTINGS: RenderSettings = {
  engine: 'EEVEE',
  samples: 64,
  resolutionX: 1920,
  resolutionY: 1080,
  exposure: 1.05,
  shadows: true,
  bloom: false,
  compositor: {
    enabled: true,
    contrast: 1.04,
    saturation: 1.05,
    vignette: 0.15,
    glare: 0.2,
  },
};

export const INITIAL_TIMELINE_STATE: TimelineState = {
  currentFrame: 1,
  startFrame: 1,
  endFrame: 120,
  fps: 24,
  isPlaying: false,
  autoKeying: false,
};
