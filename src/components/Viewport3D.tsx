import React, {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  forwardRef,
} from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  MousePointer,
  Crosshair,
  Move,
  RotateCw,
  Maximize2,
  Plus,
  Layers,
  Eye,
  Grid3x3,
  Camera,
  BoxSelect,
  SlidersHorizontal,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  Hammer,
  Scissors,
  ZoomIn,
  ZoomOut,
  Focus,
  Paintbrush,
  Wand2,
} from 'lucide-react';
import {
  applyEditOperation,
  applyMeshModifiers,
  applySculptBrush,
  applyVertexPaintBrush,
  computeGeometryStats,
  createPrimitiveGeometry,
  deserializeGeometry,
  serializeGeometry,
  type EditOperationType,
  type SculptBrushType,
} from '../engine/meshGeometry';
import { generateProceduralTextures } from '../engine/proceduralTextures';
import { interpolateTransformAtFrame } from '../engine/animationMath';
import { BlenderNumberField, BlenderSliderRow } from './BlenderInput';
import type {
  InteractionMode,
  LightKind,
  MeshPrimitiveType,
  MeshStats,
  RenderSettings,
  SceneObjectData,
  SerializedGeometry,
  ShadingMode,
  ToolType,
  WorldSettings,
} from '../types/blender';

export interface Viewport3DHandle {
  renderCameraToDataUrl: () => { dataUrl: string; timeMs: number } | null;
  getExportGroup: () => THREE.Group;
  getSelectedUvArray: () => Float32Array | null;
  frameSelected: () => void;
}

interface Viewport3DProps {
  objects: SceneObjectData[];
  selectedId: string | null;
  interactionMode: InteractionMode;
  shadingMode: ShadingMode;
  activeTool: ToolType;
  world: WorldSettings;
  renderSettings: RenderSettings;
  currentFrame: number;
  isPlaying: boolean;
  physicsActive: boolean;
  showToolShelf: boolean;
  showNPipeline: boolean;
  onToggleToolShelf: () => void;
  onToggleNPipeline: () => void;
  onSelectObject: (id: string | null) => void;
  onChangeMode: (mode: InteractionMode) => void;
  onChangeShading: (shading: ShadingMode) => void;
  onChangeTool: (tool: ToolType) => void;
  onUpdateObject: (id: string, patch: Partial<SceneObjectData>) => void;
  onCommitSculptGeometry: (id: string, geo: SerializedGeometry) => void;
  onAddMesh: (type: MeshPrimitiveType) => void;
  onAddLight: (type: LightKind) => void;
  onAddCamera: () => void;
  onAddArmature: () => void;
  onAddEmpty?: () => void;
  onEditGeometryOp: (id: string, op: EditOperationType) => void;
  onUpdateWorld: (patch: Partial<WorldSettings>) => void;
  onStatsChange: (stats: MeshStats) => void;
  onSetCursorPosition: (pos: [number, number, number]) => void;
  cursorPosition: [number, number, number];
}

function buildBlenderCameraIconGroup(selected: boolean): THREE.Group {
  const group = new THREE.Group();
  const color = selected ? 0xe87d0d : 0x111111;
  const lineMat = new THREE.LineBasicMaterial({ color });

  const pyramidGeo = new THREE.ConeGeometry(0.55, 0.9, 4);
  pyramidGeo.rotateY(Math.PI / 4);
  pyramidGeo.rotateX(Math.PI / 2);
  const edges = new THREE.EdgesGeometry(pyramidGeo);
  const wire = new THREE.LineSegments(edges, lineMat);
  group.add(wire);
  pyramidGeo.dispose();

  // Up-triangle indicator above camera lens
  const triGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-0.35, 0.48, -0.45),
    new THREE.Vector3(0.35, 0.48, -0.45),
    new THREE.Vector3(0, 0.88, -0.45),
    new THREE.Vector3(-0.35, 0.48, -0.45),
  ]);
  group.add(new THREE.Line(triGeo, lineMat));
  return group;
}

function buildBlenderLightIconGroup(selected: boolean): THREE.Group {
  const group = new THREE.Group();
  const color = selected ? 0xe87d0d : 0x111111;
  const lineMat = new THREE.LineBasicMaterial({ color });

  const sphere = new THREE.SphereGeometry(0.22, 10, 8);
  const wire = new THREE.LineSegments(new THREE.EdgesGeometry(sphere), lineMat);
  group.add(wire);
  sphere.dispose();

  const ringGeo = new THREE.RingGeometry(0.32, 0.34, 24);
  const ring = new THREE.LineLoop(
    new THREE.EdgesGeometry(ringGeo),
    new THREE.LineBasicMaterial({ color: selected ? 0xffa64d : 0x222222 })
  );
  group.add(ring);
  ringGeo.dispose();

  // Blender-style dashed vertical stalk down toward floor
  const stalkGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, -0.32, 0),
    new THREE.Vector3(0, -3.5, 0),
  ]);
  const stalkMat = new THREE.LineDashedMaterial({
    color: selected ? 0xe87d0d : 0x555555,
    dashSize: 0.16,
    gapSize: 0.12,
  });
  const stalk = new THREE.Line(stalkGeo, stalkMat);
  stalk.computeLineDistances();
  group.add(stalk);

  return group;
}

function buildBlenderArmatureGroup(
  bones: NonNullable<SceneObjectData['bones']>,
  selected: boolean
): THREE.Group {
  const root = new THREE.Group();
  let parentNode: THREE.Object3D = root;
  const boneMat = new THREE.MeshStandardMaterial({
    color: selected ? 0xe87d0d : 0x8ea6c8,
    roughness: 0.45,
    metalness: 0.2,
  });

  for (const bone of bones) {
    const pivot = new THREE.Group();
    pivot.position.set(bone.head[0], bone.head[1], bone.head[2]);
    pivot.rotation.set(
      THREE.MathUtils.degToRad(bone.rotation[0]),
      THREE.MathUtils.degToRad(bone.rotation[1]),
      THREE.MathUtils.degToRad(bone.rotation[2])
    );

    const len = Math.max(
      0.2,
      Math.hypot(
        bone.tail[0] - bone.head[0],
        bone.tail[1] - bone.head[1],
        bone.tail[2] - bone.head[2]
      )
    );
    const oct = new THREE.OctahedronGeometry(0.18, 0);
    oct.scale(1, len * 2.7, 1);
    oct.translate(0, len * 0.5, 0);
    const mesh = new THREE.Mesh(oct, boneMat);
    pivot.add(mesh);

    if (parentNode === root) {
      root.add(pivot);
    } else {
      // Position relative to previous bone tail
      pivot.position.set(0, len * 0.9, 0);
      parentNode.add(pivot);
    }
    parentNode = pivot;
  }

  return root;
}

function buildBlenderEmptyAxesGroup(selected: boolean): THREE.Group {
  const root = new THREE.Group();
  const s = 0.65;
  const makeAxis = (a: THREE.Vector3, b: THREE.Vector3, color: number) => {
    const geo = new THREE.BufferGeometry().setFromPoints([a, b]);
    return new THREE.Line(
      geo,
      new THREE.LineBasicMaterial({ color: selected ? 0xe87d0d : color })
    );
  };
  root.add(makeAxis(new THREE.Vector3(-s, 0, 0), new THREE.Vector3(s, 0, 0), 0xe84a5f));
  root.add(makeAxis(new THREE.Vector3(0, -s, 0), new THREE.Vector3(0, s, 0), 0x84c334));
  root.add(makeAxis(new THREE.Vector3(0, 0, -s), new THREE.Vector3(0, 0, s), 0x4a8fe7));
  const hitBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, 0.4, 0.4),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false })
  );
  root.add(hitBox);
  return root;
}

export const Viewport3D = forwardRef<Viewport3DHandle, Viewport3DProps>(
  (
    {
      objects,
      selectedId,
      interactionMode,
      shadingMode,
      activeTool,
      world,
      renderSettings,
      currentFrame,
      physicsActive,
      showToolShelf,
      showNPipeline,
      onToggleToolShelf,
      onToggleNPipeline,
      onSelectObject,
      onChangeMode,
      onChangeShading,
      onChangeTool,
      onUpdateObject,
      onCommitSculptGeometry,
      onAddMesh,
      onAddLight,
      onAddCamera,
      onAddArmature,
      onAddEmpty,
      onEditGeometryOp,
      onUpdateWorld,
      onStatsChange,
      onSetCursorPosition,
      cursorPosition,
    },
    ref
  ) => {
    const mountRef = useRef<HTMLDivElement>(null);
    const [addMenuOpen, setAddMenuOpen] = useState(false);
    const [viewMenuOpen, setViewMenuOpen] = useState(false);
    const [sculptRadius, setSculptRadius] = useState(0.55);
    const [sculptStrength, setSculptStrength] = useState(0.5);
    const [sculptSymmetryX, setSculptSymmetryX] = useState(false);
    const [paintColor, setPaintColor] = useState('#E87D0D');
    const [snapEnabled, setSnapEnabled] = useState(false);
    const [transformSpace, setTransformSpace] = useState<'world' | 'local'>('world');
    const [isOrtho, setIsOrtho] = useState(false);
    const [contextLost, setContextLost] = useState(false);

    // Three.js persistent refs
    const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
    const sceneRef = useRef<THREE.Scene | null>(null);
    const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
    const orbitRef = useRef<OrbitControls | null>(null);
    const transformRef = useRef<TransformControls | null>(null);
    const objectNodesRef = useRef<Map<string, THREE.Object3D>>(new Map());
    const baseGeometriesRef = useRef<Map<string, THREE.BufferGeometry>>(new Map());
    const sceneObjectsGroupRef = useRef<THREE.Group>(new THREE.Group());
    const gridGroupRef = useRef<THREE.Group>(new THREE.Group());
    const cursorGroupRef = useRef<THREE.Group>(new THREE.Group());
    const sculptRingRef = useRef<THREE.Mesh | null>(null);
    const defaultLightsRef = useRef<THREE.Group>(new THREE.Group());
    const requestRenderRef = useRef<() => void>(() => {});
    const isSoftwareGlRef = useRef(false);

    // Latest callback/state refs to avoid tearing down WebGL on React renders
    const stateRef = useRef({
      objects,
      selectedId,
      interactionMode,
      shadingMode,
      activeTool,
      sculptRadius,
      sculptStrength,
      sculptSymmetryX,
      paintColor,
      snapEnabled,
      currentFrame,
      physicsActive,
      onSelectObject,
      onUpdateObject,
      onCommitSculptGeometry,
      onSetCursorPosition,
    });
    stateRef.current = {
      objects,
      selectedId,
      interactionMode,
      shadingMode,
      activeTool,
      sculptRadius,
      sculptStrength,
      sculptSymmetryX,
      paintColor,
      snapEnabled,
      currentFrame,
      physicsActive,
      onSelectObject,
      onUpdateObject,
      onCommitSculptGeometry,
      onSetCursorPosition,
    };

    const selectedObject = objects.find((o) => o.id === selectedId) ?? null;

    // Expose camera render, export group, and UV array
    useImperativeHandle(ref, () => ({
      renderCameraToDataUrl: () => {
        const renderer = rendererRef.current;
        const scene = sceneRef.current;
        const viewportCam = cameraRef.current;
        if (!renderer || !scene || !viewportCam) return null;

        const t0 = performance.now();
        // Temporarily hide viewport overlays (grid, cursor, gizmos) for a clean render
        const prevGrid = gridGroupRef.current.visible;
        const prevCursor = cursorGroupRef.current.visible;
        const transformHelper = transformRef.current?.getHelper() ?? null;
        const prevTransform = transformHelper ? transformHelper.visible : false;

        gridGroupRef.current.visible = false;
        cursorGroupRef.current.visible = false;
        if (transformHelper) transformHelper.visible = false;

        // Hide selection outlines & helper icons during render
        const toggledHelpers: Array<{ obj: THREE.Object3D; vis: boolean }> = [];
        sceneObjectsGroupRef.current.traverse((child) => {
          if (child.userData.isViewportHelper) {
            toggledHelpers.push({ obj: child, vis: child.visible });
            child.visible = false;
          }
        });

        // If a Scene Camera exists, render from its perspective!
        const camObjData = stateRef.current.objects.find((o) => o.kind === 'CAMERA');
        let renderCam: THREE.Camera = viewportCam;
        if (camObjData) {
          const fov =
            2 *
            THREE.MathUtils.radToDeg(
              Math.atan(24 / (2 * (camObjData.camera?.focalLength ?? 50)))
            );
          const cam = new THREE.PerspectiveCamera(
            Math.max(15, Math.min(110, fov)),
            viewportCam.aspect,
            camObjData.camera?.clipStart ?? 0.1,
            camObjData.camera?.clipEnd ?? 1000
          );
          cam.position.set(...camObjData.position);
          cam.lookAt(0, 0.8, 0);
          cam.updateMatrixWorld();
          renderCam = cam;
        }

        const prevExposure = renderer.toneMappingExposure;
        renderer.toneMappingExposure = renderSettings.exposure;
        renderer.render(scene, renderCam);
        const dataUrl = renderer.domElement.toDataURL('image/png');
        renderer.toneMappingExposure = prevExposure;

        // Restore overlays
        gridGroupRef.current.visible = prevGrid;
        cursorGroupRef.current.visible = prevCursor;
        if (transformHelper) transformHelper.visible = prevTransform;
        toggledHelpers.forEach(({ obj, vis }) => {
          obj.visible = vis;
        });
        requestRenderRef.current();

        return { dataUrl, timeMs: Math.max(12, performance.now() - t0) };
      },
      getExportGroup: () => {
        const exportGroup = new THREE.Group();
        stateRef.current.objects.forEach((obj) => {
          if (obj.kind === 'MESH' && obj.visible) {
            const node = objectNodesRef.current.get(obj.id);
            const mainMesh = node?.userData.mainMesh as THREE.Mesh | undefined;
            if (mainMesh) {
              const cloned = new THREE.Mesh(
                mainMesh.geometry.clone(),
                mainMesh.material instanceof THREE.Material
                  ? mainMesh.material.clone()
                  : new THREE.MeshStandardMaterial({ color: 0xcccccc })
              );
              cloned.name = obj.name;
              cloned.position.copy(node!.position);
              cloned.rotation.copy(node!.rotation);
              cloned.scale.copy(node!.scale);
              exportGroup.add(cloned);
            }
          }
        });
        return exportGroup;
      },
      getSelectedUvArray: () => {
        if (!selectedId) return null;
        const node = objectNodesRef.current.get(selectedId);
        const mainMesh = node?.userData.mainMesh as THREE.Mesh | undefined;
        if (!mainMesh || !mainMesh.geometry.attributes.uv) return null;
        return mainMesh.geometry.attributes.uv.array as Float32Array;
      },
      frameSelected: () => {
        const cam = cameraRef.current;
        const orbit = orbitRef.current;
        if (!cam || !orbit) return;
        const sel = stateRef.current.objects.find(
          (o) => o.id === stateRef.current.selectedId
        );
        if (sel) {
          orbit.target.set(...sel.position);
        } else {
          orbit.target.set(0, 0.8, 0);
        }
        cam.position.set(
          orbit.target.x + 5.2,
          orbit.target.y + 3.6,
          orbit.target.z + 5.2
        );
        orbit.update();
        requestRenderRef.current();
      },
    }));

    // Initialize WebGLRenderer & Scene ONCE
    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const isSoftwareGl = (() => {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      })();
      isSoftwareGlRef.current = isSoftwareGl;

      const width = container.clientWidth || 800;
      const height = container.clientHeight || 500;

      const renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
      });
      renderer.setSize(width, height);
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      rendererRef.current = renderer;

      container.appendChild(renderer.domElement);

      const handleContextLost = (e: Event) => {
        e.preventDefault();
        setContextLost(true);
      };
      const handleContextRestored = () => {
        setContextLost(false);
        requestRenderRef.current();
      };
      renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.addEventListener(
        'webglcontextrestored',
        handleContextRestored
      );

      const scene = new THREE.Scene();
      scene.background = new THREE.Color('#323232');
      sceneRef.current = scene;

      // Studio PBR Environment Reflections (on all devices)
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();

      // Default Studio Lights (active in Solid / Material Preview mode)
      const hemi = new THREE.HemisphereLight(0xdbe8ff, 0x3b3532, 0.85);
      const key = new THREE.DirectionalLight(0xfff5e8, 1.35);
      key.position.set(5, 8, 6);
      key.castShadow = !isSoftwareGl;
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.bias = -0.0005;
      const rim = new THREE.DirectionalLight(0xb8d4ff, 0.55);
      rim.position.set(-5, 4, -6);
      defaultLightsRef.current.add(hemi, key, rim);
      scene.add(defaultLightsRef.current);

      // Blender Dual-Level Floor Grid + Red X & Green Y/Z Axis Lines
      const subGrid = new THREE.GridHelper(24, 48, 0x444444, 0x3b3b3b);
      subGrid.position.y = -0.003;
      const majorGrid = new THREE.GridHelper(24, 24, 0x575757, 0x484848);
      majorGrid.position.y = -0.001;
      const xAxisGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-12, 0.002, 0),
        new THREE.Vector3(12, 0.002, 0),
      ]);
      const xAxis = new THREE.Line(
        xAxisGeo,
        new THREE.LineBasicMaterial({ color: 0xbd4251 })
      );
      const zAxisGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0.002, -12),
        new THREE.Vector3(0, 0.002, 12),
      ]);
      const zAxis = new THREE.Line(
        zAxisGeo,
        new THREE.LineBasicMaterial({ color: 0x6b9e33 })
      );
      gridGroupRef.current.add(subGrid, majorGrid, xAxis, zAxis);
      scene.add(gridGroupRef.current);

      // Blender 3D Cursor
      const cursorRing = new THREE.Mesh(
        new THREE.RingGeometry(0.18, 0.22, 24),
        new THREE.MeshBasicMaterial({
          color: 0xe84a5f,
          side: THREE.DoubleSide,
          depthTest: false,
        })
      );
      cursorRing.rotation.x = -Math.PI / 2;
      const cursorRing2 = new THREE.Mesh(
        new THREE.RingGeometry(0.18, 0.22, 24),
        new THREE.MeshBasicMaterial({
          color: 0xffffff,
          side: THREE.DoubleSide,
          depthTest: false,
        })
      );
      const crossPts = [
        new THREE.Vector3(-0.3, 0, 0),
        new THREE.Vector3(0.3, 0, 0),
        new THREE.Vector3(0, -0.3, 0),
        new THREE.Vector3(0, 0.3, 0),
        new THREE.Vector3(0, 0, -0.3),
        new THREE.Vector3(0, 0, 0.3),
      ];
      const cursorCross = new THREE.LineSegments(
        new THREE.BufferGeometry().setFromPoints(crossPts),
        new THREE.LineBasicMaterial({ color: 0x111111, depthTest: false })
      );
      cursorGroupRef.current.add(cursorRing, cursorRing2, cursorCross);
      scene.add(cursorGroupRef.current);

      // Sculpt Brush Ring Indicator
      const sculptRing = new THREE.Mesh(
        new THREE.RingGeometry(0.92, 1.0, 32),
        new THREE.MeshBasicMaterial({
          color: 0xff5a36,
          side: THREE.DoubleSide,
          depthTest: false,
          transparent: true,
          opacity: 0.9,
        })
      );
      sculptRing.visible = false;
      sculptRingRef.current = sculptRing;
      scene.add(sculptRing);

      scene.add(sceneObjectsGroupRef.current);

      const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
      camera.position.set(6.8, 4.6, 6.8);
      cameraRef.current = camera;

      const orbit = new OrbitControls(camera, renderer.domElement);
      orbit.enableDamping = !isSoftwareGl;
      orbit.dampingFactor = 0.08;
      orbit.target.set(0, 0.8, 0);
      orbit.update();
      orbitRef.current = orbit;

      const transformControls = new TransformControls(camera, renderer.domElement);
      transformControls.setSize(0.85);
      const gizmoHelper = transformControls.getHelper();
      scene.add(gizmoHelper);
      transformRef.current = transformControls;

      // On-demand coalesced rendering + software-WebGL pacing
      let frameId = 0;
      let renderBusy = false;
      let renderDirty = false;
      let unmounted = false;

      const afterDraw = (cb: () => void) => {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (unmounted) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      };

      const requestRender = () => {
        if (unmounted) return;
        if (renderBusy) {
          renderDirty = true;
          return;
        }
        renderBusy = true;
        frameId = requestAnimationFrame(() => {
          if (unmounted) return;
          renderDirty = false;
          orbit.update();
          renderer.render(scene, camera);
          const done = () => {
            renderBusy = false;
            if (renderDirty) requestRender();
          };
          if (isSoftwareGl) afterDraw(done);
          else done();
        });
      };
      requestRenderRef.current = requestRender;

      orbit.addEventListener('change', requestRender);

      transformControls.addEventListener('dragging-changed', (event) => {
        orbit.enabled = !event.value;
        if (!event.value && transformControls.object) {
          const objId = transformControls.object.userData.objectId as string | undefined;
          if (objId) {
            const target = transformControls.object;
            stateRef.current.onUpdateObject(objId, {
              position: [
                Number(target.position.x.toFixed(3)),
                Number(target.position.y.toFixed(3)),
                Number(target.position.z.toFixed(3)),
              ],
              rotation: [
                Number(THREE.MathUtils.radToDeg(target.rotation.x).toFixed(2)),
                Number(THREE.MathUtils.radToDeg(target.rotation.y).toFixed(2)),
                Number(THREE.MathUtils.radToDeg(target.rotation.z).toFixed(2)),
              ],
              scale: [
                Number(target.scale.x.toFixed(3)),
                Number(target.scale.y.toFixed(3)),
                Number(target.scale.z.toFixed(3)),
              ],
            });
          }
        }
      });

      transformControls.addEventListener('change', requestRender);

      // Raycasting for Selection, 3D Cursor, and Real-time Sculpting
      const raycaster = new THREE.Raycaster();
      const pointerNDC = new THREE.Vector2();
      let isSculpting = false;
      let pointerDownPos = { x: 0, y: 0 };
      let lastHitWorld = new THREE.Vector3();

      const updateNDC = (clientX: number, clientY: number) => {
        const rect = renderer.domElement.getBoundingClientRect();
        pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      };

      const getSelectedMainMesh = (): THREE.Mesh | null => {
        const sid = stateRef.current.selectedId;
        if (!sid) return null;
        const node = objectNodesRef.current.get(sid);
        return (node?.userData.mainMesh as THREE.Mesh) ?? null;
      };

      const isBrushMode = (mode: InteractionMode, tool: ToolType) =>
        (mode === 'SCULPT' && tool.startsWith('SCULPT_')) ||
        mode === 'VERTEX_PAINT' ||
        mode === 'TEXTURE_PAINT' ||
        mode === 'WEIGHT_PAINT';

      const performSculptHit = (clientX: number, clientY: number, isMove: boolean) => {
        const s = stateRef.current;
        if (!isBrushMode(s.interactionMode, s.activeTool)) {
          return false;
        }
        const mesh = getSelectedMainMesh();
        if (!mesh) return false;

        updateNDC(clientX, clientY);
        raycaster.setFromCamera(pointerNDC, camera);
        const hits = raycaster.intersectObject(mesh, false);
        if (hits.length === 0) {
          sculptRing.visible = false;
          requestRender();
          return false;
        }

        const hit = hits[0];
        const worldNormal = hit.face
          ? hit.face.normal
              .clone()
              .transformDirection(mesh.matrixWorld)
              .normalize()
          : new THREE.Vector3(0, 1, 0);

        sculptRing.visible = true;
        sculptRing.position.copy(hit.point).addScaledVector(worldNormal, 0.015);
        sculptRing.lookAt(hit.point.clone().add(worldNormal));
        sculptRing.scale.setScalar(s.sculptRadius);

        if (isSculpting || !isMove) {
          const localPoint = mesh.worldToLocal(hit.point.clone());
          const invMat = new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld).invert();
          const localNormal = worldNormal.clone().applyMatrix3(invMat).normalize();

          const baseGeo = baseGeometriesRef.current.get(s.selectedId!);
          const targetGeo = baseGeo ?? mesh.geometry;

          let changed = false;
          if (s.interactionMode === 'SCULPT') {
            const grabDelta = isMove
              ? mesh.worldToLocal(hit.point.clone()).sub(mesh.worldToLocal(lastHitWorld.clone()))
              : new THREE.Vector3();

            changed = applySculptBrush(
              targetGeo,
              localPoint,
              localNormal,
              s.activeTool as SculptBrushType,
              s.sculptRadius,
              s.sculptStrength * 0.32,
              grabDelta,
              s.sculptSymmetryX
            );
          } else {
            const activePaintHex =
              s.interactionMode === 'WEIGHT_PAINT' ? '#EF4444' : s.paintColor;
            changed = applyVertexPaintBrush(
              targetGeo,
              localPoint,
              activePaintHex,
              s.sculptRadius,
              s.sculptStrength * 0.65
            );
          }

          if (changed && baseGeo && baseGeo !== mesh.geometry) {
            const objData = s.objects.find((o) => o.id === s.selectedId);
            const rebuilt = applyMeshModifiers(baseGeo, objData?.modifiers ?? [], s.currentFrame);
            mesh.geometry.dispose();
            mesh.geometry = rebuilt;
          }

          lastHitWorld.copy(hit.point);
        }

        requestRender();
        return true;
      };

      const onPointerDown = (e: PointerEvent) => {
        pointerDownPos = { x: e.clientX, y: e.clientY };
        const s = stateRef.current;

        if (isBrushMode(s.interactionMode, s.activeTool)) {
          const mesh = getSelectedMainMesh();
          if (mesh) {
            updateNDC(e.clientX, e.clientY);
            raycaster.setFromCamera(pointerNDC, camera);
            const hits = raycaster.intersectObject(mesh, false);
            if (hits.length > 0) {
              isSculpting = true;
              orbit.enabled = false;
              lastHitWorld.copy(hits[0].point);
              performSculptHit(e.clientX, e.clientY, false);
              return;
            }
          }
        }
      };

      const onPointerMove = (e: PointerEvent) => {
        const s = stateRef.current;
        if (isBrushMode(s.interactionMode, s.activeTool)) {
          performSculptHit(e.clientX, e.clientY, true);
        } else if (sculptRing.visible) {
          sculptRing.visible = false;
          requestRender();
        }
      };

      const onPointerUp = (e: PointerEvent) => {
        const s = stateRef.current;
        if (isSculpting) {
          isSculpting = false;
          orbit.enabled = true;
          const sid = s.selectedId;
          if (sid) {
            const baseGeo =
              baseGeometriesRef.current.get(sid) ?? getSelectedMainMesh()?.geometry;
            if (baseGeo) {
              s.onCommitSculptGeometry(sid, serializeGeometry(baseGeo));
            }
            if (
              s.interactionMode === 'VERTEX_PAINT' ||
              s.interactionMode === 'TEXTURE_PAINT' ||
              s.interactionMode === 'WEIGHT_PAINT'
            ) {
              const objData = s.objects.find((o) => o.id === sid);
              if (objData && !objData.material.useVertexColors) {
                s.onUpdateObject(sid, {
                  material: { ...objData.material, useVertexColors: true },
                });
              }
            }
          }
          return;
        }

        const moved = Math.hypot(
          e.clientX - pointerDownPos.x,
          e.clientY - pointerDownPos.y
        );
        if (moved > 5 || transformControls.dragging) return;

        updateNDC(e.clientX, e.clientY);
        raycaster.setFromCamera(pointerNDC, camera);

        if (s.activeTool === 'CURSOR') {
          const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
          const pt = new THREE.Vector3();
          if (raycaster.ray.intersectPlane(floor, pt)) {
            s.onSetCursorPosition([
              Number(pt.x.toFixed(2)),
              Number(pt.y.toFixed(2)),
              Number(pt.z.toFixed(2)),
            ]);
          }
          return;
        }

        // Object click-to-select
        const pickTargets: THREE.Object3D[] = [];
        objectNodesRef.current.forEach((group) => {
          if (group.visible) {
            group.traverse((child) => {
              if (child.userData.pickId) pickTargets.push(child);
            });
          }
        });
        const hits = raycaster.intersectObjects(pickTargets, false);
        if (hits.length > 0) {
          const hitId = hits[0].object.userData.pickId as string;
          if (hitId && hitId !== s.selectedId) {
            s.onSelectObject(hitId);
          }
        }
      };

      const dom = renderer.domElement;
      dom.addEventListener('pointerdown', onPointerDown);
      dom.addEventListener('pointermove', onPointerMove);
      dom.addEventListener('pointerup', onPointerUp);

      const resizeObserver = new ResizeObserver(() => {
        if (!container || !rendererRef.current || !cameraRef.current) return;
        const w = container.clientWidth || 1;
        const h = container.clientHeight || 1;
        cameraRef.current.aspect = w / h;
        cameraRef.current.updateProjectionMatrix();
        rendererRef.current.setSize(w, h);
        requestRender();
      });
      resizeObserver.observe(container);

      requestRender();

      return () => {
        unmounted = true;
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        resizeObserver.disconnect();
        dom.removeEventListener('pointerdown', onPointerDown);
        dom.removeEventListener('pointermove', onPointerMove);
        dom.removeEventListener('pointerup', onPointerUp);
        dom.removeEventListener('webglcontextlost', handleContextLost);
        dom.removeEventListener('webglcontextrestored', handleContextRestored);
        transformControls.dispose();
        orbit.dispose();
        renderer.dispose();
        if (dom.parentNode === container) container.removeChild(dom);
      };
    }, []);

    // Sync Scene Objects, Materials, Modifiers, World, Shading, Frame Animation & Stats
    useEffect(() => {
      const scene = sceneRef.current;
      const renderer = rendererRef.current;
      const rootGroup = sceneObjectsGroupRef.current;
      if (!scene || !renderer) return;

      // World Background & Fog
      scene.background = new THREE.Color(world.backgroundColor);
      scene.environmentIntensity = world.strength;
      scene.fog =
        world.fogDensity > 0
          ? new THREE.FogExp2(world.horizonColor, world.fogDensity)
          : null;

      // Grid & Overlays Visibility
      gridGroupRef.current.visible = world.overlaysVisible && world.gridVisible;
      cursorGroupRef.current.visible = world.overlaysVisible;
      cursorGroupRef.current.position.set(...cursorPosition);

      // Default Studio lights vs Scene Lights (cycles/rendered mode dims default fill)
      defaultLightsRef.current.visible = shadingMode !== 'RENDERED';

      const maxAniso = renderer.capabilities.getMaxAnisotropy();

      // Remove deleted objects
      const activeIds = new Set(objects.map((o) => o.id));
      for (const [id, node] of objectNodesRef.current.entries()) {
        if (!activeIds.has(id)) {
          rootGroup.remove(node);
          objectNodesRef.current.delete(id);
          baseGeometriesRef.current.delete(id);
        }
      }

      let totalVerts = 0;
      let totalEdges = 0;
      let totalFaces = 0;
      let totalTris = 0;

      objects.forEach((obj) => {
        let group = objectNodesRef.current.get(obj.id);
        if (!group) {
          group = new THREE.Group();
          group.userData.objectId = obj.id;
          objectNodesRef.current.set(obj.id, group);
          rootGroup.add(group);
        }

        // Clear previous children cleanly
        while (group.children.length > 0) {
          const child = group.children[0];
          group.remove(child);
        }

        group.visible = obj.visible;
        const isSelected = obj.id === selectedId;

        // Apply Keyframe Animation Transform when keyframes exist
        const animTransform =
          obj.keyframes.length > 0
            ? interpolateTransformAtFrame(
                obj.keyframes,
                currentFrame,
                {
                  position: obj.position,
                  rotation: obj.rotation,
                  scale: obj.scale,
                },
                obj.interpolation ?? 'BEZIER'
              )
            : {
                position: obj.position,
                rotation: obj.rotation,
                scale: obj.scale,
              };

        group.position.set(...animTransform.position);
        group.rotation.set(
          THREE.MathUtils.degToRad(animTransform.rotation[0]),
          THREE.MathUtils.degToRad(animTransform.rotation[1]),
          THREE.MathUtils.degToRad(animTransform.rotation[2])
        );
        group.scale.set(...animTransform.scale);

        // Apply Track To Object Constraint
        if (obj.trackToId) {
          const targetObj = objects.find((o) => o.id === obj.trackToId);
          if (targetObj) {
            const tAnim =
              targetObj.keyframes.length > 0
                ? interpolateTransformAtFrame(
                    targetObj.keyframes,
                    currentFrame,
                    {
                      position: targetObj.position,
                      rotation: targetObj.rotation,
                      scale: targetObj.scale,
                    },
                    targetObj.interpolation ?? 'BEZIER'
                  )
                : { position: targetObj.position };
            group.lookAt(...tAnim.position);
          }
        }

        const showVertColors = Boolean(
          obj.material.useVertexColors ||
            (isSelected &&
              (interactionMode === 'VERTEX_PAINT' ||
                interactionMode === 'TEXTURE_PAINT' ||
                interactionMode === 'WEIGHT_PAINT'))
        );

        if (obj.kind === 'MESH') {
          const baseGeo = obj.customGeometry
            ? deserializeGeometry(obj.customGeometry)
            : createPrimitiveGeometry(obj.meshType ?? 'cube', obj.textContent);
          baseGeometriesRef.current.set(obj.id, baseGeo);

          const finalGeo = applyMeshModifiers(baseGeo, obj.modifiers, currentFrame);
          const stats = computeGeometryStats(finalGeo);
          totalVerts += stats.vertices;
          totalEdges += stats.edges;
          totalFaces += stats.faces;
          totalTris += stats.triangles;

          let mat: THREE.Material;
          if (shadingMode === 'WIREFRAME') {
            mat = new THREE.MeshBasicMaterial({
              color: isSelected ? 0xff9f40 : 0x181818,
              wireframe: true,
            });
          } else if (shadingMode === 'SOLID') {
            mat = new THREE.MeshStandardMaterial({
              color: obj.material.baseColor,
              roughness: 0.68,
              metalness: 0.08,
              vertexColors: showVertColors,
              flatShading: obj.material.flatShading,
              wireframe: obj.material.wireframe,
              transparent: world.xrayMode,
              opacity: world.xrayMode ? 0.55 : 1.0,
            });
          } else {
            const { map, bumpMap } = generateProceduralTextures(
              obj.material.proceduralTexture,
              obj.material.baseColor,
              obj.material.secondaryColor,
              obj.material.textureScale,
              maxAniso
            );
            const useTransmission =
              !isSoftwareGlRef.current && obj.material.transmission > 0.05;
            const matParams: THREE.MeshPhysicalMaterialParameters = {
              color: map ? 0xffffff : obj.material.baseColor,
              metalness: obj.material.metallic,
              roughness: obj.material.roughness,
              ior: obj.material.ior,
              clearcoat: obj.material.clearcoat,
              transmission: useTransmission ? obj.material.transmission : 0,
              thickness: 1.2,
              vertexColors: showVertColors,
              emissive: new THREE.Color(obj.material.emissionColor),
              emissiveIntensity: obj.material.emissionStrength,
              flatShading: obj.material.flatShading,
              wireframe: obj.material.wireframe,
              transparent:
                world.xrayMode ||
                obj.material.alpha < 0.99 ||
                (isSoftwareGlRef.current && obj.material.transmission > 0.05),
              opacity: world.xrayMode
                ? 0.5
                : isSoftwareGlRef.current && obj.material.transmission > 0.05
                ? 0.4
                : obj.material.alpha,
            };
            if (map) matParams.map = map;
            if (bumpMap) {
              matParams.bumpMap = bumpMap;
              matParams.bumpScale = obj.material.bumpStrength * 0.15;
            }
            mat = new THREE.MeshPhysicalMaterial(matParams);
          }

          const mesh = new THREE.Mesh(finalGeo, mat);
          mesh.castShadow = !isSoftwareGlRef.current && renderSettings.shadows;
          mesh.receiveShadow = !isSoftwareGlRef.current && renderSettings.shadows;
          mesh.userData.pickId = obj.id;
          group.userData.mainMesh = mesh;
          group.add(mesh);

          // Authentic Blender Orange Selection Outline / Edit Mode Wireframe
          if (world.overlaysVisible && (isSelected || interactionMode === 'EDIT')) {
            const isEdit = isSelected && interactionMode === 'EDIT';
            const edgeGeo = new THREE.EdgesGeometry(finalGeo, isEdit ? 1 : 22);
            const edgeMat = new THREE.LineBasicMaterial({
              color: isEdit ? 0xffa834 : 0xe87d0d,
              transparent: true,
              opacity: isEdit ? 0.9 : 0.85,
            });
            const outline = new THREE.LineSegments(edgeGeo, edgeMat);
            outline.scale.setScalar(1.003);
            outline.userData.isViewportHelper = true;
            group.add(outline);

            if (isEdit) {
              const ptsMat = new THREE.PointsMaterial({
                color: 0xffb347,
                size: 0.055,
              });
              const pts = new THREE.Points(finalGeo, ptsMat);
              pts.userData.isViewportHelper = true;
              group.add(pts);
            }
          }
        } else if (obj.kind === 'LIGHT' && obj.light) {
          const lt = obj.light;
          const color = new THREE.Color(lt.color);
          const intensity =
            shadingMode === 'RENDERED' ? lt.energy * 0.65 : lt.energy * 0.25;

          if (lt.lightType === 'SUN') {
            const sun = new THREE.DirectionalLight(color, Math.min(5, lt.energy));
            sun.castShadow = !isSoftwareGlRef.current && lt.castShadow;
            group.add(sun);
          } else if (lt.lightType === 'SPOT') {
            const spot = new THREE.SpotLight(
              color,
              intensity,
              lt.distance,
              THREE.MathUtils.degToRad(lt.spotAngle),
              0.4
            );
            spot.castShadow = !isSoftwareGlRef.current && lt.castShadow;
            group.add(spot);
          } else if (lt.lightType === 'AREA') {
            const area = new THREE.PointLight(color, intensity * 1.15, lt.distance * 1.2);
            area.castShadow = !isSoftwareGlRef.current && lt.castShadow;
            group.add(area);
          } else {
            const pt = new THREE.PointLight(color, intensity, lt.distance);
            pt.castShadow = !isSoftwareGlRef.current && lt.castShadow;
            group.add(pt);
          }

          if (world.overlaysVisible) {
            const icon = buildBlenderLightIconGroup(isSelected);
            if (lt.lightType === 'AREA') {
              const rectGeo = new THREE.EdgesGeometry(new THREE.PlaneGeometry(1.1, 0.7));
              const rectWire = new THREE.LineSegments(
                rectGeo,
                new THREE.LineBasicMaterial({ color: isSelected ? 0xe87d0d : 0xf4d06f })
              );
              rectWire.rotation.x = Math.PI / 2;
              icon.add(rectWire);
            }
            icon.userData.isViewportHelper = true;
            icon.traverse((c) => (c.userData.pickId = obj.id));
            group.add(icon);
          }
        } else if (obj.kind === 'CAMERA') {
          if (world.overlaysVisible) {
            const camIcon = buildBlenderCameraIconGroup(isSelected);
            camIcon.userData.isViewportHelper = true;
            camIcon.traverse((c) => (c.userData.pickId = obj.id));
            group.add(camIcon);
          }
        } else if (obj.kind === 'ARMATURE' && obj.bones) {
          const armGroup = buildBlenderArmatureGroup(obj.bones, isSelected);
          armGroup.traverse((c) => (c.userData.pickId = obj.id));
          group.add(armGroup);
        } else if (obj.kind === 'EMPTY') {
          if (world.overlaysVisible) {
            const emptyAxes = buildBlenderEmptyAxesGroup(isSelected);
            emptyAxes.userData.isViewportHelper = true;
            emptyAxes.traverse((c) => (c.userData.pickId = obj.id));
            group.add(emptyAxes);
          }
        }
      });

      // Attach TransformControls gizmo
      const tc = transformRef.current;
      if (tc) {
        const selectedNode = selectedId ? objectNodesRef.current.get(selectedId) : null;
        if (
          selectedNode &&
          interactionMode === 'OBJECT' &&
          (activeTool === 'MOVE' || activeTool === 'ROTATE' || activeTool === 'SCALE')
        ) {
          tc.attach(selectedNode);
          tc.setMode(
            activeTool === 'MOVE'
              ? 'translate'
              : activeTool === 'ROTATE'
              ? 'rotate'
              : 'scale'
          );
          tc.setSpace(transformSpace);
          tc.setTranslationSnap(snapEnabled ? 0.5 : null);
          tc.setRotationSnap(snapEnabled ? THREE.MathUtils.degToRad(15) : null);
          tc.setScaleSnap(snapEnabled ? 0.25 : null);
          tc.getHelper().visible = true;
        } else {
          tc.detach();
          tc.getHelper().visible = false;
        }
      }

      onStatsChange({
        objects: objects.length,
        vertices: totalVerts,
        edges: totalEdges,
        faces: totalFaces,
        triangles: totalTris,
      });

      requestRenderRef.current();
    }, [
      objects,
      selectedId,
      interactionMode,
      shadingMode,
      activeTool,
      world,
      renderSettings,
      currentFrame,
      cursorPosition,
      snapEnabled,
      transformSpace,
    ]);

    // Camera Gizmo Presets (Front, Right, Top, Perspective/Ortho, Zoom)
    const setCameraView = (view: 'FRONT' | 'RIGHT' | 'TOP' | 'ISO' | 'CAMERA') => {
      const cam = cameraRef.current;
      const orbit = orbitRef.current;
      if (!cam || !orbit) return;

      if (view === 'FRONT') {
        cam.position.set(0, 1.2, 8);
        orbit.target.set(0, 0.8, 0);
      } else if (view === 'RIGHT') {
        cam.position.set(8, 1.2, 0);
        orbit.target.set(0, 0.8, 0);
      } else if (view === 'TOP') {
        cam.position.set(0, 9.5, 0.01);
        orbit.target.set(0, 0, 0);
      } else if (view === 'CAMERA') {
        const camObj = objects.find((o) => o.kind === 'CAMERA');
        if (camObj) {
          cam.position.set(...camObj.position);
          orbit.target.set(0, 0.8, 0);
        }
      } else {
        cam.position.set(5.8, 4.1, 5.8);
        orbit.target.set(0, 0.8, 0);
      }
      orbit.update();
      requestRenderRef.current();
    };

    const zoomCamera = (factor: number) => {
      const cam = cameraRef.current;
      const orbit = orbitRef.current;
      if (!cam || !orbit) return;
      const dir = cam.position.clone().sub(orbit.target);
      dir.multiplyScalar(factor);
      cam.position.copy(orbit.target).add(dir);
      orbit.update();
      requestRenderRef.current();
    };

    const toggleOrthoCamera = () => {
      const cam = cameraRef.current;
      if (!cam) return;
      const next = !isOrtho;
      setIsOrtho(next);
      cam.fov = next ? 16 : 45;
      cam.updateProjectionMatrix();
      requestRenderRef.current();
    };

    const toolsForMode: Array<{
      id: ToolType;
      label: string;
      icon: React.ReactNode;
    }> =
      interactionMode === 'SCULPT'
        ? [
            { id: 'SCULPT_DRAW', label: 'Draw', icon: <Sparkles className="w-4 h-4" /> },
            { id: 'SCULPT_CLAY', label: 'Clay Strips', icon: <Layers className="w-4 h-4" /> },
            { id: 'SCULPT_INFLATE', label: 'Inflate', icon: <Maximize2 className="w-4 h-4" /> },
            { id: 'SCULPT_PINCH', label: 'Pinch', icon: <Wand2 className="w-4 h-4" /> },
            { id: 'SCULPT_CREASE', label: 'Crease', icon: <Scissors className="w-4 h-4" /> },
            { id: 'SCULPT_SMOOTH', label: 'Smooth', icon: <Hammer className="w-4 h-4" /> },
            { id: 'SCULPT_GRAB', label: 'Grab', icon: <Move className="w-4 h-4" /> },
            { id: 'SCULPT_FLATTEN', label: 'Flatten', icon: <BoxSelect className="w-4 h-4" /> },
          ]
        : interactionMode === 'VERTEX_PAINT' ||
          interactionMode === 'TEXTURE_PAINT' ||
          interactionMode === 'WEIGHT_PAINT'
        ? [
            { id: 'PAINT_BRUSH', label: 'Paint Brush', icon: <Paintbrush className="w-4 h-4" /> },
            { id: 'SELECT', label: 'Select', icon: <MousePointer className="w-4 h-4" /> },
          ]
        : interactionMode === 'EDIT'
        ? [
            { id: 'SELECT', label: 'Select', icon: <MousePointer className="w-4 h-4" /> },
            { id: 'MOVE', label: 'Move', icon: <Move className="w-4 h-4" /> },
            { id: 'EXTRUDE', label: 'Extrude Top', icon: <Layers className="w-4 h-4" /> },
            { id: 'INSET', label: 'Inset Cap', icon: <BoxSelect className="w-4 h-4" /> },
            { id: 'BEVEL_MESH', label: 'Bevel', icon: <Scissors className="w-4 h-4" /> },
            { id: 'SUBDIVIDE', label: 'Subdivide', icon: <Grid3x3 className="w-4 h-4" /> },
            { id: 'SMOOTH_MESH', label: 'Smooth', icon: <Hammer className="w-4 h-4" /> },
          ]
        : [
            { id: 'SELECT', label: 'Select Box', icon: <MousePointer className="w-4 h-4" /> },
            { id: 'CURSOR', label: '3D Cursor', icon: <Crosshair className="w-4 h-4" /> },
            { id: 'MOVE', label: 'Move (G)', icon: <Move className="w-4 h-4" /> },
            { id: 'ROTATE', label: 'Rotate (R)', icon: <RotateCw className="w-4 h-4" /> },
            { id: 'SCALE', label: 'Scale (S)', icon: <Maximize2 className="w-4 h-4" /> },
          ];

    return (
      <div className="relative flex flex-col w-full h-full bg-[#2A2A2A] overflow-hidden select-none">
        {/* 3D Viewport Header Bar */}
        <div className="h-[30px] px-2 blender-area-header flex items-center justify-between gap-2 text-[11px] shrink-0 z-20">
          {/* Left: Mode Switcher + Add / View Menus */}
          <div className="flex items-center gap-1.5 min-w-0">
            <select
              aria-label="Interaction Mode"
              value={interactionMode}
              onChange={(e) => onChangeMode(e.target.value as InteractionMode)}
              className="h-[22px] bg-[#222222] border border-[#3E3E3E] rounded-[3px] px-1.5 text-[#EAEAEA] font-medium outline-none cursor-pointer"
            >
              <option value="OBJECT">Object Mode</option>
              <option value="EDIT">Edit Mode</option>
              <option value="SCULPT">Sculpt Mode</option>
              <option value="VERTEX_PAINT">Vertex Paint</option>
              <option value="TEXTURE_PAINT">Texture Paint</option>
              <option value="WEIGHT_PAINT">Weight Paint</option>
              <option value="POSE">Pose Mode</option>
            </select>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setAddMenuOpen((o) => !o);
                  setViewMenuOpen(false);
                }}
                className={`flex items-center gap-1 px-2 py-0.5 rounded-[3px] whitespace-nowrap transition-colors ${
                  addMenuOpen
                    ? 'bg-[#4772B3] text-white'
                    : 'text-[#DCDCDC] hover:bg-[#3D3D3D]'
                }`}
              >
                <Plus className="w-3 h-3" />
                <span>Add</span>
              </button>

              {addMenuOpen && (
                <div className="absolute left-0 top-full mt-1 w-52 bg-[#222222] border border-[#121212] rounded-[4px] shadow-2xl py-1 z-40 max-h-[70vh] overflow-y-auto">
                  <div className="px-2.5 py-1 text-[10px] font-semibold text-[#8E8E8E]">
                    Mesh
                  </div>
                  {(
                    [
                      ['cube', 'Cube'],
                      ['uv_sphere', 'UV Sphere'],
                      ['ico_sphere', 'Ico Sphere'],
                      ['cylinder', 'Cylinder'],
                      ['cone', 'Cone'],
                      ['torus', 'Torus'],
                      ['plane', 'Plane'],
                      ['grid', 'Grid'],
                      ['circle', 'Circle'],
                      ['monkey', 'Monkey (Suzanne)'],
                      ['torus_knot', 'Torus Knot'],
                    ] as Array<[MeshPrimitiveType, string]>
                  ).map(([type, label]) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => {
                        onAddMesh(type);
                        setAddMenuOpen(false);
                      }}
                      className="w-full text-left px-3 py-1.5 text-[#E4E4E4] hover:bg-[#4772B3] hover:text-white"
                    >
                      {label}
                    </button>
                  ))}
                  <div className="my-1 border-t border-[#343434]" />
                  <div className="px-2.5 py-1 text-[10px] font-semibold text-[#8E8E8E]">
                    Curve, Text &amp; Grease Pencil
                  </div>
                  {(
                    [
                      ['curve_bezier', 'Bezier Curve'],
                      ['text3d', 'Text (3D Font)'],
                      ['metaball', 'Metaball'],
                      ['grease_pencil', 'Grease Pencil Stroke'],
                    ] as Array<[MeshPrimitiveType, string]>
                  ).map(([type, label]) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => {
                        onAddMesh(type);
                        setAddMenuOpen(false);
                      }}
                      className="w-full text-left px-3 py-1.5 text-[#E4E4E4] hover:bg-[#4772B3] hover:text-white"
                    >
                      {label}
                    </button>
                  ))}
                  <div className="my-1 border-t border-[#343434]" />
                  <div className="px-2.5 py-1 text-[10px] font-semibold text-[#8E8E8E]">
                    Light, Camera, Rig &amp; Empty
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onAddLight('POINT');
                      setAddMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-1.5 text-[#E4E4E4] hover:bg-[#4772B3] hover:text-white"
                  >
                    Point Light
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onAddLight('SUN');
                      setAddMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-1.5 text-[#E4E4E4] hover:bg-[#4772B3] hover:text-white"
                  >
                    Sun Light
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onAddLight('SPOT');
                      setAddMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-1.5 text-[#E4E4E4] hover:bg-[#4772B3] hover:text-white"
                  >
                    Spot Light
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onAddLight('AREA');
                      setAddMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-1.5 text-[#E4E4E4] hover:bg-[#4772B3] hover:text-white"
                  >
                    Area Light
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onAddArmature();
                      setAddMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-1.5 text-[#E4E4E4] hover:bg-[#4772B3] hover:text-white"
                  >
                    Armature (Bone Chain)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onAddEmpty?.();
                      setAddMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-1.5 text-[#E4E4E4] hover:bg-[#4772B3] hover:text-white"
                  >
                    Empty (Plain Axes)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onAddCamera();
                      setAddMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-1.5 text-[#E4E4E4] hover:bg-[#4772B3] hover:text-white"
                  >
                    Camera
                  </button>
                </div>
              )}
            </div>

            <div className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => {
                  setViewMenuOpen((o) => !o);
                  setAddMenuOpen(false);
                }}
                className={`px-2 py-0.5 rounded-[3px] whitespace-nowrap transition-colors ${
                  viewMenuOpen
                    ? 'bg-[#4772B3] text-white'
                    : 'text-[#DCDCDC] hover:bg-[#3D3D3D]'
                }`}
              >
                View
              </button>
              {viewMenuOpen && (
                <div className="absolute left-0 top-full mt-1 w-44 bg-[#222222] border border-[#121212] rounded-[4px] shadow-2xl py-1 z-40">
                  <button
                    type="button"
                    onClick={() => {
                      setCameraView('CAMERA');
                      setViewMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-1.5 text-[#E4E4E4] hover:bg-[#4772B3] hover:text-white"
                  >
                    Active Camera (Numpad 0)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCameraView('FRONT');
                      setViewMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-1.5 text-[#E4E4E4] hover:bg-[#4772B3] hover:text-white"
                  >
                    Front (Numpad 1)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCameraView('RIGHT');
                      setViewMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-1.5 text-[#E4E4E4] hover:bg-[#4772B3] hover:text-white"
                  >
                    Right (Numpad 3)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCameraView('TOP');
                      setViewMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-1.5 text-[#E4E4E4] hover:bg-[#4772B3] hover:text-white"
                  >
                    Top (Numpad 7)
                  </button>
                  <div className="my-1 border-t border-[#343434]" />
                  <button
                    type="button"
                    onClick={() => {
                      toggleOrthoCamera();
                      setViewMenuOpen(false);
                    }}
                    className="w-full text-left px-3 py-1.5 text-[#E4E4E4] hover:bg-[#4772B3] hover:text-white"
                  >
                    Toggle Ortho / Persp
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Center: Transform Space & Snap (hidden on smallest phones) */}
          <div className="hidden md:flex items-center gap-1 shrink-0">
            <select
              aria-label="Transform Orientation"
              value={transformSpace}
              onChange={(e) => setTransformSpace(e.target.value as 'world' | 'local')}
              className="h-[22px] bg-[#242424] border border-[#3E3E3E] rounded-[3px] px-1.5 text-[#DCDCDC] outline-none"
            >
              <option value="world">Global</option>
              <option value="local">Local</option>
            </select>
            <button
              type="button"
              onClick={() => setSnapEnabled((s) => !s)}
              aria-label="Toggle Increment Snap"
              title="Snap to Grid Increment"
              className={`px-2 py-0.5 rounded-[3px] border text-[10px] font-medium ${
                snapEnabled
                  ? 'bg-[#4772B3] border-[#5B87CB] text-white'
                  : 'bg-[#242424] border-[#3E3E3E] text-[#BBBBBB]'
              }`}
            >
              Snap
            </button>
          </div>

          {/* Right: Overlays, X-Ray, and Iconic 4 Shading Spheres */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              aria-label="Toggle Viewport Overlays"
              title="Show/Hide Overlays (Grid, Cursor, Selection)"
              onClick={() =>
                onUpdateWorld({ overlaysVisible: !world.overlaysVisible })
              }
              className={`px-1.5 py-0.5 rounded-[3px] flex items-center gap-1 text-[10px] transition-colors ${
                world.overlaysVisible
                  ? 'bg-[#4772B3] text-white'
                  : 'bg-[#242424] text-[#9A9A9A] hover:bg-[#363636]'
              }`}
            >
              <Grid3x3 className="w-3 h-3" />
              <span className="hidden lg:inline">Overlays</span>
            </button>

            <button
              type="button"
              aria-label="Toggle X-Ray"
              title="Toggle X-Ray Shading"
              onClick={() => onUpdateWorld({ xrayMode: !world.xrayMode })}
              className={`px-1.5 py-0.5 rounded-[3px] flex items-center gap-1 text-[10px] transition-colors ${
                world.xrayMode
                  ? 'bg-[#4772B3] text-white'
                  : 'bg-[#242424] text-[#9A9A9A] hover:bg-[#363636]'
              }`}
            >
              <Eye className="w-3 h-3" />
              <span className="hidden lg:inline">X-Ray</span>
            </button>

            {/* 4 Blender Shading Modes */}
            <div
              role="group"
              aria-label="Viewport Shading"
              className="flex items-center gap-0.5 bg-[#202020] border border-[#3C3C3C] rounded-[4px] p-0.5"
            >
              {(
                [
                  ['WIREFRAME', 'Wireframe', 'border-2 border-dashed border-[#D8D8D8] bg-transparent'],
                  ['SOLID', 'Solid', 'bg-[#BDBDBD] border border-[#EAEAEA]'],
                  [
                    'MATERIAL',
                    'Material Preview',
                    'bg-gradient-to-tr from-[#2E3A4D] via-[#B4C4D8] to-[#FFFFFF] border border-[#EAEAEA]',
                  ],
                  [
                    'RENDERED',
                    'Rendered',
                    'bg-gradient-to-br from-[#FFAE42] via-[#E87D0D] to-[#281F1A] border border-[#FFCE8A]',
                  ],
                ] as Array<[ShadingMode, string, string]>
              ).map(([mode, label, swatchClass]) => {
                const active = shadingMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    aria-label={`${label} Shading`}
                    title={`${label} Shading`}
                    onClick={() => onChangeShading(mode)}
                    className={`w-[22px] h-[20px] rounded-[3px] flex items-center justify-center transition-colors ${
                      active ? 'bg-[#4772B3]' : 'hover:bg-[#353535]'
                    }`}
                  >
                    <span className={`w-3 h-3 rounded-full ${swatchClass}`} />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Main 3D WebGL Canvas Area */}
        <div className="relative flex-1 w-full h-full overflow-hidden">
          <div
            ref={mountRef}
            data-testid="blender-viewport-canvas"
            className="w-full h-full touch-none"
          />

          {contextLost && (
            <div className="absolute inset-0 bg-[#252525]/95 flex items-center justify-center text-center p-4 z-30">
              <div className="space-y-2">
                <p className="font-semibold text-[#E87D0D]">WebGL Context Paused</p>
                <p className="text-xs text-[#C2C2C2]">
                  Graphics driver reset. Reload or switch shading mode to resume.
                </p>
              </div>
            </div>
          )}

          {/* Top-Left Blender Viewport Info Overlay */}
          {world.overlaysVisible && (
            <div
              className={`absolute top-2 pointer-events-none text-[11px] text-[#E6E6E6]/95 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)] space-y-0.5 transition-all ${
                showToolShelf ? 'left-16' : 'left-3'
              }`}
            >
              <div className="font-medium">
                {isOrtho ? 'User Orthographic' : 'User Perspective'} ·{' '}
                <span className="text-[#FFA84C]">
                  {interactionMode === 'OBJECT'
                    ? 'Object Mode'
                    : interactionMode === 'EDIT'
                    ? 'Edit Mode'
                    : interactionMode === 'SCULPT'
                    ? 'Sculpt Mode'
                    : interactionMode === 'POSE'
                    ? 'Pose Mode'
                    : interactionMode === 'TEXTURE_PAINT'
                    ? 'Texture Paint'
                    : interactionMode === 'WEIGHT_PAINT'
                    ? 'Weight Paint'
                    : 'Vertex Paint'}
                </span>
              </div>
              <div className="text-[10px] text-[#D0D0D0]">
                ({currentFrame}) {selectedObject ? selectedObject.name : 'No Active Object'}
                {physicsActive ? ' · Rigid Body Sim' : ''}
              </div>
            </div>
          )}

          {/* Left Vertical Tool Shelf (T) */}
          {showToolShelf && (
            <div className="absolute left-2 top-2 z-20 flex flex-col gap-1 bg-[#282828]/95 border border-[#181818] rounded-[5px] p-1 shadow-lg">
              {toolsForMode.map((tool) => {
                const active = activeTool === tool.id;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    aria-label={tool.label}
                    title={tool.label}
                    onClick={() => {
                      if (
                        interactionMode === 'EDIT' &&
                        selectedObject &&
                        ['EXTRUDE', 'INSET', 'BEVEL_MESH', 'SUBDIVIDE', 'SMOOTH_MESH'].includes(tool.id)
                      ) {
                        const opMap: Record<string, EditOperationType> = {
                          EXTRUDE: 'EXTRUDE_TOP',
                          INSET: 'INSET_FACES',
                          BEVEL_MESH: 'BEVEL_MESH',
                          SUBDIVIDE: 'SUBDIVIDE',
                          SMOOTH_MESH: 'SMOOTH_VERTICES',
                        };
                        onEditGeometryOp(selectedObject.id, opMap[tool.id]);
                      } else {
                        onChangeTool(tool.id);
                      }
                    }}
                    className={`w-[34px] h-[34px] rounded-[4px] flex items-center justify-center transition-colors ${
                      active
                        ? 'bg-[#4772B3] text-white'
                        : 'text-[#D0D0D0] hover:bg-[#3A3A3A]'
                    }`}
                  >
                    {tool.icon}
                  </button>
                );
              })}

              {/* Sculpt / Paint Brush Radius, Strength, Symmetry X & Paint Color */}
              {(interactionMode === 'SCULPT' ||
                interactionMode === 'VERTEX_PAINT' ||
                interactionMode === 'TEXTURE_PAINT' ||
                interactionMode === 'WEIGHT_PAINT') && (
                <div className="mt-1 pt-1.5 border-t border-[#3B3B3B] w-[34px] flex flex-col items-center gap-1 pb-1 text-[9px]">
                  <span className="text-[#A8A8A8]">Rad</span>
                  <button
                    type="button"
                    aria-label="Increase Brush Radius"
                    onClick={() => setSculptRadius((r) => Math.min(1.5, Number((r + 0.1).toFixed(2))))}
                    className="w-6 h-5 rounded bg-[#363636] hover:bg-[#4772B3] text-white font-bold"
                  >
                    +
                  </button>
                  <span className="font-mono tabular-nums text-[#E87D0D]">
                    {sculptRadius.toFixed(1)}
                  </span>
                  <button
                    type="button"
                    aria-label="Decrease Brush Radius"
                    onClick={() => setSculptRadius((r) => Math.max(0.2, Number((r - 0.1).toFixed(2))))}
                    className="w-6 h-5 rounded bg-[#363636] hover:bg-[#4772B3] text-white font-bold"
                  >
                    -
                  </button>

                  {interactionMode === 'SCULPT' ? (
                    <button
                      type="button"
                      aria-label="Toggle Sculpt X Symmetry"
                      title="Mirror Symmetry X"
                      onClick={() => setSculptSymmetryX((v) => !v)}
                      className={`mt-0.5 w-7 h-5 rounded text-[9px] font-bold ${
                        sculptSymmetryX
                          ? 'bg-[#E87D0D] text-white'
                          : 'bg-[#363636] text-[#BDBDBD]'
                      }`}
                    >
                      SymX
                    </button>
                  ) : (
                    <input
                      type="color"
                      aria-label="Paint Brush Color"
                      title="Paint Brush Color"
                      value={paintColor}
                      onChange={(e) => setPaintColor(e.target.value)}
                      className="w-6 h-5 mt-0.5 bg-transparent border border-[#444] rounded cursor-pointer"
                    />
                  )}
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={onToggleToolShelf}
            aria-label="Toggle Tool Shelf"
            title="Toggle Tool Shelf (T)"
            className="absolute left-2 bottom-2 z-20 p-1.5 rounded-[4px] bg-[#282828]/90 border border-[#181818] text-[#D0D0D0] hover:bg-[#3B3B3B]"
          >
            {showToolShelf ? (
              <ChevronLeft className="w-3.5 h-3.5" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5" />
            )}
          </button>

          {/* Top-Right Blender 4.3 Axis Navigation Gizmo + Touch Zoom/Camera Controls */}
          <div className="absolute top-2 right-2 z-20 flex flex-col items-end gap-1.5">
            <div className="relative w-[78px] h-[78px] rounded-full bg-[#222222]/85 border border-[#161616] shadow-lg">
              <svg
                viewBox="0 0 78 78"
                className="absolute inset-0 w-full h-full pointer-events-none"
                aria-hidden="true"
              >
                <line x1="39" y1="39" x2="63" y2="39" stroke="#E84A5F" strokeWidth="2" />
                <line x1="39" y1="39" x2="39" y2="15" stroke="#84C334" strokeWidth="2" />
                <line x1="39" y1="39" x2="20" y2="56" stroke="#4A8FE7" strokeWidth="2" />
                <circle cx="15" cy="39" r="5" fill="#442529" stroke="#E84A5F" strokeWidth="1" />
                <circle cx="39" cy="63" r="5" fill="#2A381D" stroke="#84C334" strokeWidth="1" />
              </svg>
              <button
                type="button"
                onClick={() => setCameraView('RIGHT')}
                aria-label="Right X View"
                title="Right View (+X)"
                className="absolute right-[5px] top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-[#E84A5F] text-white text-[10px] font-bold flex items-center justify-center hover:brightness-110"
              >
                X
              </button>
              <button
                type="button"
                onClick={() => setCameraView('TOP')}
                aria-label="Top Y View"
                title="Top View (+Y)"
                className="absolute left-1/2 top-[5px] -translate-x-1/2 w-5 h-5 rounded-full bg-[#84C334] text-white text-[10px] font-bold flex items-center justify-center hover:brightness-110"
              >
                Y
              </button>
              <button
                type="button"
                onClick={() => setCameraView('FRONT')}
                aria-label="Front Z View"
                title="Front View (+Z)"
                className="absolute left-[10px] bottom-[10px] w-5 h-5 rounded-full bg-[#4A8FE7] text-white text-[10px] font-bold flex items-center justify-center hover:brightness-110"
              >
                Z
              </button>
            </div>

            <div className="flex flex-col gap-1 bg-[#282828]/85 border border-[#181818] rounded-[4px] p-1">
              <button
                type="button"
                onClick={() => zoomCamera(0.8)}
                aria-label="Zoom In"
                title="Zoom In"
                className="p-1.5 rounded hover:bg-[#3A3A3A] text-[#D8D8D8]"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => zoomCamera(1.25)}
                aria-label="Zoom Out"
                title="Zoom Out"
                className="p-1.5 rounded hover:bg-[#3A3A3A] text-[#D8D8D8]"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setCameraView('CAMERA')}
                aria-label="Active Camera View"
                title="Toggle Active Camera View (Numpad 0)"
                className="p-1.5 rounded hover:bg-[#3A3A3A] text-[#D8D8D8]"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setCameraView('ISO')}
                aria-label="Reset Perspective View"
                title="Reset View"
                className="p-1.5 rounded hover:bg-[#3A3A3A] text-[#D8D8D8]"
              >
                <Focus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={toggleOrthoCamera}
                aria-label="Toggle Orthographic Perspective"
                title="Perspective / Orthographic"
                className={`p-1.5 rounded text-[9px] font-bold ${
                  isOrtho
                    ? 'bg-[#4772B3] text-white'
                    : 'hover:bg-[#3A3A3A] text-[#D8D8D8]'
                }`}
              >
                {isOrtho ? 'ORT' : 'PRS'}
              </button>
            </div>
          </div>

          {/* Right N-Panel Toggle & Numerical Sidebar */}
          {showNPipeline && selectedObject && (
            <div className="hidden md:block absolute right-14 top-2 w-[210px] bg-[#282828]/95 border border-[#181818] rounded-[4px] p-2 shadow-xl z-20 space-y-2 text-[11px]">
              <div className="flex items-center justify-between border-b border-[#3A3A3A] pb-1">
                <span className="font-semibold text-[#E8E8E8]">Item Transform</span>
                <button
                  type="button"
                  onClick={onToggleNPipeline}
                  aria-label="Close N-Panel"
                  className="text-[#AAAAAA] hover:text-white"
                >
                  ×
                </button>
              </div>
              <div className="space-y-1">
                <div className="text-[10px] text-[#A4A4A4]">Location</div>
                {(['X', 'Y', 'Z'] as const).map((ax, i) => (
                  <BlenderNumberField
                    key={`np-loc-${ax}`}
                    label={ax}
                    axisColor={i === 0 ? '#E84A5F' : i === 1 ? '#84C334' : '#4A8FE7'}
                    value={selectedObject.position[i]}
                    onChange={(v) => {
                      const next: [number, number, number] = [...selectedObject.position];
                      next[i] = v;
                      onUpdateObject(selectedObject.id, { position: next });
                    }}
                  />
                ))}
              </div>
              <div className="space-y-1">
                <div className="text-[10px] text-[#A4A4A4]">Rotation (°)</div>
                {(['X', 'Y', 'Z'] as const).map((ax, i) => (
                  <BlenderNumberField
                    key={`np-rot-${ax}`}
                    label={ax}
                    step={2}
                    axisColor={i === 0 ? '#E84A5F' : i === 1 ? '#84C334' : '#4A8FE7'}
                    value={selectedObject.rotation[i]}
                    onChange={(v) => {
                      const next: [number, number, number] = [...selectedObject.rotation];
                      next[i] = v;
                      onUpdateObject(selectedObject.id, { rotation: next });
                    }}
                  />
                ))}
              </div>
              {interactionMode === 'SCULPT' && (
                <div className="pt-1 border-t border-[#3A3A3A] space-y-1.5">
                  <BlenderSliderRow
                    label="Radius"
                    value={sculptRadius}
                    min={0.2}
                    max={1.5}
                    step={0.05}
                    onChange={setSculptRadius}
                  />
                  <BlenderSliderRow
                    label="Strength"
                    value={sculptStrength}
                    min={0.1}
                    max={1.0}
                    step={0.05}
                    onChange={setSculptStrength}
                  />
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={onToggleNPipeline}
            aria-label="Toggle Item N-Panel"
            title="Toggle Transform Sidebar (N)"
            className="hidden md:flex absolute right-2 bottom-2 z-20 p-1.5 rounded-[4px] bg-[#282828]/90 border border-[#181818] text-[#D0D0D0] hover:bg-[#3B3B3B]"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }
);
