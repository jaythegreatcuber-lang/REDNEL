import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type {
  MeshPrimitiveType,
  ModifierConfig,
  SerializedGeometry,
} from '../types/blender';

export type EditOperationType =
  | 'SUBDIVIDE'
  | 'EXTRUDE_TOP'
  | 'INSET_FACES'
  | 'BEVEL_MESH'
  | 'SMOOTH_VERTICES'
  | 'TWIST'
  | 'TAPER'
  | 'SPHERIFY'
  | 'FLIP_NORMALS'
  | 'PROJECT_UV_BOX'
  | 'PROJECT_UV_SPHERE';

export type SculptBrushType =
  | 'SCULPT_DRAW'
  | 'SCULPT_INFLATE'
  | 'SCULPT_SMOOTH'
  | 'SCULPT_GRAB'
  | 'SCULPT_CREASE'
  | 'SCULPT_FLATTEN'
  | 'SCULPT_PINCH'
  | 'SCULPT_CLAY';

/**
 * Normalizes any BufferGeometry to non-indexed form with position, normal, uv, and color attributes
 * so modifiers, sculpt brushes, vertex paint, and edit operations behave predictably.
 */
export function ensureEditableGeometry(input: THREE.BufferGeometry): THREE.BufferGeometry {
  const geo = input.index ? input.toNonIndexed() : input.clone();
  if (!geo.attributes.normal) {
    geo.computeVertexNormals();
  }
  const count = geo.attributes.position.count;
  if (!geo.attributes.uv) {
    const uvs = new Float32Array(count * 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < count; i++) {
      uvs[i * 2] = pos.getX(i) * 0.5 + 0.5;
      uvs[i * 2 + 1] = pos.getZ(i) * 0.5 + 0.5;
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  }
  if (!geo.attributes.color) {
    const colors = new Float32Array(count * 3);
    colors.fill(1.0);
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  }
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Builds Blender's iconic Suzanne Monkey head procedurally from multi-part organic forms
 * merged cleanly into a single editable BufferGeometry.
 */
function createSuzanneGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  const cranium = new THREE.SphereGeometry(0.68, 20, 16);
  cranium.scale(1.05, 0.94, 0.96);
  cranium.translate(0, 0.08, 0);
  parts.push(cranium);

  const muzzle = new THREE.SphereGeometry(0.46, 18, 14);
  muzzle.scale(1.0, 0.72, 0.95);
  muzzle.translate(0, -0.22, 0.44);
  parts.push(muzzle);

  const brow = new THREE.BoxGeometry(0.95, 0.22, 0.36, 4, 2, 2);
  brow.translate(0, 0.24, 0.48);
  parts.push(brow);

  const leftEar = new THREE.CylinderGeometry(0.38, 0.32, 0.14, 14);
  leftEar.rotateZ(Math.PI / 2);
  leftEar.rotateY(-0.22);
  leftEar.translate(-0.78, 0.08, -0.05);
  parts.push(leftEar);

  const rightEar = new THREE.CylinderGeometry(0.38, 0.32, 0.14, 14);
  rightEar.rotateZ(Math.PI / 2);
  rightEar.rotateY(0.22);
  rightEar.translate(0.78, 0.08, -0.05);
  parts.push(rightEar);

  const leftEye = new THREE.SphereGeometry(0.16, 12, 10);
  leftEye.translate(-0.24, 0.14, 0.62);
  parts.push(leftEye);

  const rightEye = new THREE.SphereGeometry(0.16, 12, 10);
  rightEye.translate(0.24, 0.14, 0.62);
  parts.push(rightEye);

  const nose = new THREE.ConeGeometry(0.14, 0.24, 8);
  nose.rotateX(Math.PI / 2);
  nose.translate(0, -0.1, 0.85);
  parts.push(nose);

  const nonIndexed = parts.map((p) => ensureEditableGeometry(p));
  const merged = mergeGeometries(nonIndexed, false);
  nonIndexed.forEach((p) => p.dispose());
  return ensureEditableGeometry(merged);
}

const BITMAP_FONT_5X7: Record<string, string[]> = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  '0': ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '2': ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  '6': ['01110', '10000', '10000', '11110', '10001', '10001', '01110'],
  '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  '9': ['01110', '10001', '10001', '01111', '00001', '00001', '01110'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};

function createText3DGeometry(text = 'BLENDER'): THREE.BufferGeometry {
  const clean = text.toUpperCase().slice(0, 12) || 'BLENDER';
  const cellSize = 0.11;
  const charAdvance = cellSize * 6.2;
  const totalWidth = clean.length * charAdvance - cellSize;
  const parts: THREE.BufferGeometry[] = [];

  for (let cIdx = 0; cIdx < clean.length; cIdx++) {
    const glyph = BITMAP_FONT_5X7[clean[cIdx]] ?? BITMAP_FONT_5X7[' '];
    const offsetX = cIdx * charAdvance - totalWidth * 0.5;
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 5; col++) {
        if (glyph[row][col] === '1') {
          const box = new THREE.BoxGeometry(cellSize * 0.96, cellSize * 0.96, 0.28);
          box.translate(offsetX + col * cellSize, (3 - row) * cellSize, 0);
          parts.push(ensureEditableGeometry(box));
        }
      }
    }
  }

  if (parts.length === 0) {
    return ensureEditableGeometry(new THREE.BoxGeometry(1.5, 0.4, 0.28));
  }
  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return ensureEditableGeometry(merged);
}

function createMetaballGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const specs: Array<[number, number, number, number]> = [
    [0.72, 0, 0, 0],
    [0.54, 0.62, 0.22, 0.12],
    [0.48, -0.58, -0.16, 0.18],
    [0.42, 0.15, 0.58, -0.22],
  ];
  for (const [r, x, y, z] of specs) {
    const s = new THREE.SphereGeometry(r, 18, 14);
    s.translate(x, y, z);
    parts.push(ensureEditableGeometry(s));
  }
  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return ensureEditableGeometry(merged);
}

function createBezierCurveGeometry(): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.4, -0.3, 0.4),
    new THREE.Vector3(-0.6, 0.55, -0.5),
    new THREE.Vector3(0.4, -0.35, -0.2),
    new THREE.Vector3(1.3, 0.5, 0.55),
  ]);
  return ensureEditableGeometry(new THREE.TubeGeometry(curve, 44, 0.14, 12, false));
}

function createGreasePencilGeometry(): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-0.9, 0.2, 0),
      new THREE.Vector3(-0.35, 0.85, 0.35),
      new THREE.Vector3(0.4, 0.5, -0.3),
      new THREE.Vector3(0.95, 0.9, 0.2),
      new THREE.Vector3(0.45, -0.25, 0.4),
      new THREE.Vector3(-0.5, -0.3, -0.25),
    ],
    true
  );
  return ensureEditableGeometry(new THREE.TubeGeometry(curve, 56, 0.065, 8, true));
}

export function createPrimitiveGeometry(
  type: MeshPrimitiveType,
  textContent?: string
): THREE.BufferGeometry {
  let geo: THREE.BufferGeometry;
  switch (type) {
    case 'cube':
      geo = new THREE.BoxGeometry(2, 2, 2, 2, 2, 2);
      break;
    case 'uv_sphere':
      geo = new THREE.SphereGeometry(1, 32, 20);
      break;
    case 'ico_sphere':
      geo = new THREE.IcosahedronGeometry(1, 2);
      break;
    case 'cylinder':
      geo = new THREE.CylinderGeometry(1, 1, 2, 28, 2);
      break;
    case 'cone':
      geo = new THREE.ConeGeometry(1, 2, 28, 2);
      break;
    case 'torus':
      geo = new THREE.TorusGeometry(1, 0.25, 20, 40);
      break;
    case 'plane':
      geo = new THREE.PlaneGeometry(2, 2, 4, 4);
      geo.rotateX(-Math.PI / 2);
      break;
    case 'grid':
      geo = new THREE.PlaneGeometry(3.6, 3.6, 16, 16);
      geo.rotateX(-Math.PI / 2);
      break;
    case 'circle':
      geo = new THREE.CircleGeometry(1.1, 32);
      geo.rotateX(-Math.PI / 2);
      break;
    case 'torus_knot':
      geo = new THREE.TorusKnotGeometry(0.85, 0.25, 72, 14);
      break;
    case 'monkey':
      return createSuzanneGeometry();
    case 'curve_bezier':
      return createBezierCurveGeometry();
    case 'text3d':
      return createText3DGeometry(textContent);
    case 'metaball':
      return createMetaballGeometry();
    case 'grease_pencil':
      return createGreasePencilGeometry();
    default:
      geo = new THREE.BoxGeometry(2, 2, 2, 2, 2, 2);
  }
  return ensureEditableGeometry(geo);
}

export function serializeGeometry(geo: THREE.BufferGeometry): SerializedGeometry {
  const clean = ensureEditableGeometry(geo);
  return {
    positions: Array.from(clean.attributes.position.array as Float32Array),
    normals: Array.from(clean.attributes.normal.array as Float32Array),
    uvs: Array.from(clean.attributes.uv.array as Float32Array),
    colors: clean.attributes.color
      ? Array.from(clean.attributes.color.array as Float32Array)
      : null,
    indices: null,
  };
}

export function deserializeGeometry(data: SerializedGeometry): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(data.positions), 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(data.normals), 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(data.uvs), 2));
  if (data.colors && data.colors.length === data.positions.length) {
    geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(data.colors), 3));
  } else {
    const colors = new Float32Array(data.positions.length);
    colors.fill(1.0);
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  }
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Subdivides each triangle into 4 smaller triangles (1-to-4 midpoint split),
 * preserving UVs and vertex colors while optionally smoothing along normals.
 */
export function subdivideGeometry(
  input: THREE.BufferGeometry,
  smoothStrength = 0
): THREE.BufferGeometry {
  const src = ensureEditableGeometry(input);
  const posAttr = src.attributes.position;
  const uvAttr = src.attributes.uv;
  const colAttr = src.attributes.color;
  const triCount = Math.floor(posAttr.count / 3);

  if (triCount > 24000) {
    return src;
  }

  const newPositions = new Float32Array(triCount * 4 * 3 * 3);
  const newUvs = new Float32Array(triCount * 4 * 3 * 2);
  const newCols = new Float32Array(triCount * 4 * 3 * 3);

  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const ab = new THREE.Vector3();
  const bc = new THREE.Vector3();
  const ca = new THREE.Vector3();

  const ua = new THREE.Vector2();
  const ub = new THREE.Vector2();
  const uc = new THREE.Vector2();
  const uab = new THREE.Vector2();
  const ubc = new THREE.Vector2();
  const uca = new THREE.Vector2();

  const caCol = new THREE.Vector3();
  const cbCol = new THREE.Vector3();
  const ccCol = new THREE.Vector3();
  const cabCol = new THREE.Vector3();
  const cbcCol = new THREE.Vector3();
  const ccaCol = new THREE.Vector3();

  let pIdx = 0;
  let uIdx = 0;
  let cIdx = 0;

  const pushTri = (
    p1: THREE.Vector3,
    p2: THREE.Vector3,
    p3: THREE.Vector3,
    t1: THREE.Vector2,
    t2: THREE.Vector2,
    t3: THREE.Vector2,
    k1: THREE.Vector3,
    k2: THREE.Vector3,
    k3: THREE.Vector3
  ) => {
    newPositions[pIdx++] = p1.x;
    newPositions[pIdx++] = p1.y;
    newPositions[pIdx++] = p1.z;
    newPositions[pIdx++] = p2.x;
    newPositions[pIdx++] = p2.y;
    newPositions[pIdx++] = p2.z;
    newPositions[pIdx++] = p3.x;
    newPositions[pIdx++] = p3.y;
    newPositions[pIdx++] = p3.z;

    newUvs[uIdx++] = t1.x;
    newUvs[uIdx++] = t1.y;
    newUvs[uIdx++] = t2.x;
    newUvs[uIdx++] = t2.y;
    newUvs[uIdx++] = t3.x;
    newUvs[uIdx++] = t3.y;

    newCols[cIdx++] = k1.x;
    newCols[cIdx++] = k1.y;
    newCols[cIdx++] = k1.z;
    newCols[cIdx++] = k2.x;
    newCols[cIdx++] = k2.y;
    newCols[cIdx++] = k2.z;
    newCols[cIdx++] = k3.x;
    newCols[cIdx++] = k3.y;
    newCols[cIdx++] = k3.z;
  };

  for (let i = 0; i < triCount; i++) {
    const i0 = i * 3;
    const i1 = i * 3 + 1;
    const i2 = i * 3 + 2;

    a.fromBufferAttribute(posAttr, i0);
    b.fromBufferAttribute(posAttr, i1);
    c.fromBufferAttribute(posAttr, i2);

    ab.addVectors(a, b).multiplyScalar(0.5);
    bc.addVectors(b, c).multiplyScalar(0.5);
    ca.addVectors(c, a).multiplyScalar(0.5);

    if (smoothStrength > 0) {
      const nA = new THREE.Vector3().fromBufferAttribute(src.attributes.normal, i0);
      const nB = new THREE.Vector3().fromBufferAttribute(src.attributes.normal, i1);
      const nC = new THREE.Vector3().fromBufferAttribute(src.attributes.normal, i2);
      const nAB = nA.clone().add(nB).normalize();
      const nBC = nB.clone().add(nC).normalize();
      const nCA = nC.clone().add(nA).normalize();
      ab.addScaledVector(nAB, smoothStrength * a.distanceTo(b) * 0.08);
      bc.addScaledVector(nBC, smoothStrength * b.distanceTo(c) * 0.08);
      ca.addScaledVector(nCA, smoothStrength * c.distanceTo(a) * 0.08);
    }

    ua.set(uvAttr.getX(i0), uvAttr.getY(i0));
    ub.set(uvAttr.getX(i1), uvAttr.getY(i1));
    uc.set(uvAttr.getX(i2), uvAttr.getY(i2));
    uab.addVectors(ua, ub).multiplyScalar(0.5);
    ubc.addVectors(ub, uc).multiplyScalar(0.5);
    uca.addVectors(uc, ua).multiplyScalar(0.5);

    caCol.set(colAttr.getX(i0), colAttr.getY(i0), colAttr.getZ(i0));
    cbCol.set(colAttr.getX(i1), colAttr.getY(i1), colAttr.getZ(i1));
    ccCol.set(colAttr.getX(i2), colAttr.getY(i2), colAttr.getZ(i2));
    cabCol.addVectors(caCol, cbCol).multiplyScalar(0.5);
    cbcCol.addVectors(cbCol, ccCol).multiplyScalar(0.5);
    ccaCol.addVectors(ccCol, caCol).multiplyScalar(0.5);

    pushTri(a, ab, ca, ua, uab, uca, caCol, cabCol, ccaCol);
    pushTri(ab, b, bc, uab, ub, ubc, cabCol, cbCol, cbcCol);
    pushTri(ca, bc, c, uca, ubc, uc, ccaCol, cbcCol, ccCol);
    pushTri(ab, bc, ca, uab, ubc, uca, cabCol, cbcCol, ccaCol);
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(newPositions, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(newUvs, 2));
  out.setAttribute('color', new THREE.BufferAttribute(newCols, 3));
  out.computeVertexNormals();
  out.computeBoundingBox();
  out.computeBoundingSphere();
  return out;
}

/**
 * Applies Blender-style non-destructive modifier stack to a base geometry.
 */
export function applyMeshModifiers(
  baseGeo: THREE.BufferGeometry,
  modifiers: ModifierConfig[],
  currentFrame = 1
): THREE.BufferGeometry {
  let current = ensureEditableGeometry(baseGeo);

  for (const mod of modifiers) {
    if (!mod.enabled) continue;

    if (mod.type === 'SUBSURF') {
      const levels = Math.min(2, Math.max(1, mod.levels ?? 1));
      for (let l = 0; l < levels; l++) {
        const next = subdivideGeometry(current, 0.75);
        current.dispose();
        current = next;
      }
    } else if (mod.type === 'MIRROR') {
      const axis = mod.axis ?? 'X';
      const mirrored = current.clone();
      const pos = mirrored.attributes.position;
      const sx = axis === 'X' ? -1 : 1;
      const sy = axis === 'Y' ? -1 : 1;
      const sz = axis === 'Z' ? -1 : 1;
      for (let i = 0; i < pos.count; i++) {
        pos.setXYZ(i, pos.getX(i) * sx, pos.getY(i) * sy, pos.getZ(i) * sz);
      }
      for (let i = 0; i < pos.count; i += 3) {
        const x1 = pos.getX(i + 1), y1 = pos.getY(i + 1), z1 = pos.getZ(i + 1);
        const x2 = pos.getX(i + 2), y2 = pos.getY(i + 2), z2 = pos.getZ(i + 2);
        pos.setXYZ(i + 1, x2, y2, z2);
        pos.setXYZ(i + 2, x1, y1, z1);
      }
      pos.needsUpdate = true;
      mirrored.computeVertexNormals();
      const offsetShift = axis === 'X' ? [1.15, 0, 0] : axis === 'Y' ? [0, 1.15, 0] : [0, 0, 1.15];
      const orig = current.clone();
      orig.translate(offsetShift[0], offsetShift[1], offsetShift[2]);
      mirrored.translate(-offsetShift[0], -offsetShift[1], -offsetShift[2]);
      const merged = mergeGeometries([orig, mirrored], false);
      orig.dispose();
      mirrored.dispose();
      current.dispose();
      current = ensureEditableGeometry(merged);
    } else if (mod.type === 'ARRAY') {
      const count = Math.min(8, Math.max(1, mod.count ?? 3));
      const offset = mod.offset ?? [2.4, 0, 0];
      const copies: THREE.BufferGeometry[] = [];
      for (let i = 0; i < count; i++) {
        const copy = current.clone();
        copy.translate(offset[0] * i, offset[1] * i, offset[2] * i);
        copies.push(copy);
      }
      const merged = mergeGeometries(copies, false);
      copies.forEach((c) => c.dispose());
      current.dispose();
      current = ensureEditableGeometry(merged);
    } else if (mod.type === 'DISPLACE') {
      const strength = mod.strength ?? 0.28;
      const scale = mod.scale ?? 2.2;
      const pos = current.attributes.position;
      const norm = current.attributes.normal;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const z = pos.getZ(i);
        const wave =
          Math.sin(x * scale) * Math.cos(y * scale) +
          Math.sin(z * scale * 1.3) * 0.5;
        const d = wave * strength;
        pos.setXYZ(
          i,
          x + norm.getX(i) * d,
          y + norm.getY(i) * d,
          z + norm.getZ(i) * d
        );
      }
      pos.needsUpdate = true;
      current.computeVertexNormals();
    } else if (mod.type === 'BEVEL') {
      const amount = Math.min(0.45, Math.max(0.02, mod.amount ?? 0.14));
      const pos = current.attributes.position;
      const norm = current.attributes.normal;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const z = pos.getZ(i);
        const len = Math.sqrt(x * x + y * y + z * z) || 1;
        pos.setXYZ(
          i,
          x * (1 - amount * 0.15) + norm.getX(i) * amount * 0.25 * len * 0.5,
          y * (1 - amount * 0.15) + norm.getY(i) * amount * 0.25 * len * 0.5,
          z * (1 - amount * 0.15) + norm.getZ(i) * amount * 0.25 * len * 0.5
        );
      }
      pos.needsUpdate = true;
      current.computeVertexNormals();
    } else if (mod.type === 'DECIMATE') {
      const ratio = Math.max(0.2, Math.min(1, mod.ratio ?? 0.5));
      const pos = current.attributes.position;
      const uv = current.attributes.uv;
      const col = current.attributes.color;
      const triCount = Math.floor(pos.count / 3);
      const step = Math.max(1, Math.round(1 / ratio));
      const keptPositions: number[] = [];
      const keptUvs: number[] = [];
      const keptCols: number[] = [];
      for (let t = 0; t < triCount; t += step) {
        for (let v = 0; v < 3; v++) {
          const idx = t * 3 + v;
          keptPositions.push(pos.getX(idx), pos.getY(idx), pos.getZ(idx));
          keptUvs.push(uv.getX(idx), uv.getY(idx));
          keptCols.push(col.getX(idx), col.getY(idx), col.getZ(idx));
        }
      }
      const out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.BufferAttribute(new Float32Array(keptPositions), 3));
      out.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(keptUvs), 2));
      out.setAttribute('color', new THREE.BufferAttribute(new Float32Array(keptCols), 3));
      out.computeVertexNormals();
      current.dispose();
      current = out;
    } else if (mod.type === 'WIREFRAME') {
      const thickness = mod.thickness ?? 0.04;
      const pos = current.attributes.position;
      const norm = current.attributes.normal;
      for (let i = 0; i < pos.count; i++) {
        pos.setXYZ(
          i,
          pos.getX(i) + norm.getX(i) * thickness,
          pos.getY(i) + norm.getY(i) * thickness,
          pos.getZ(i) + norm.getZ(i) * thickness
        );
      }
      pos.needsUpdate = true;
      current.computeVertexNormals();
    } else if (mod.type === 'SOLIDIFY') {
      const thickness = mod.thickness ?? 0.12;
      const inner = current.clone();
      const outer = current.clone();
      const posOut = outer.attributes.position;
      const normOut = outer.attributes.normal;
      for (let i = 0; i < posOut.count; i++) {
        posOut.setXYZ(
          i,
          posOut.getX(i) + normOut.getX(i) * thickness,
          posOut.getY(i) + normOut.getY(i) * thickness,
          posOut.getZ(i) + normOut.getZ(i) * thickness
        );
      }
      posOut.needsUpdate = true;
      const merged = mergeGeometries([inner, outer], false);
      inner.dispose();
      outer.dispose();
      current.dispose();
      current = ensureEditableGeometry(merged);
    } else if (mod.type === 'SIMPLE_DEFORM') {
      const mode = mod.deformMode ?? 'TWIST';
      const angleRad = THREE.MathUtils.degToRad(mod.angle ?? 45);
      const pos = current.attributes.position;
      current.computeBoundingBox();
      const box = current.boundingBox!;
      const minY = box.min.y;
      const h = Math.max(0.001, box.max.y - minY);
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const z = pos.getZ(i);
        const t = (y - minY) / h - 0.5;
        if (mode === 'TWIST') {
          const a = t * angleRad;
          const cA = Math.cos(a);
          const sA = Math.sin(a);
          pos.setX(i, x * cA - z * sA);
          pos.setZ(i, x * sA + z * cA);
        } else if (mode === 'TAPER') {
          const factor = Math.max(0.15, 1 + t * (angleRad * 0.7));
          pos.setX(i, x * factor);
          pos.setZ(i, z * factor);
        } else {
          // BEND
          const a = t * angleRad;
          pos.setX(i, x + Math.sin(a) * 0.65);
          pos.setY(i, y * Math.cos(a * 0.35));
        }
      }
      pos.needsUpdate = true;
      current.computeVertexNormals();
    } else if (mod.type === 'WAVE') {
      const amp = mod.strength ?? 0.18;
      const freq = mod.scale ?? 3.0;
      const phase = (currentFrame - 1) * (mod.speed ?? 0.25);
      const pos = current.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const z = pos.getZ(i);
        const r = Math.sqrt(x * x + z * z);
        pos.setY(i, y + Math.sin(r * freq - phase) * amp);
      }
      pos.needsUpdate = true;
      current.computeVertexNormals();
    }
  }

  current.computeBoundingBox();
  current.computeBoundingSphere();
  return current;
}

/**
 * Applies direct Edit Mode modeling operations on a mesh's editable BufferGeometry.
 */
export function applyEditOperation(
  input: THREE.BufferGeometry,
  op: EditOperationType
): THREE.BufferGeometry {
  const geo = ensureEditableGeometry(input);

  if (op === 'SUBDIVIDE') {
    const sub = subdivideGeometry(geo, 0.2);
    geo.dispose();
    return sub;
  }

  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const uv = geo.attributes.uv;
  geo.computeBoundingBox();
  const box = geo.boundingBox!;
  const maxY = box.max.y;
  const minY = box.min.y;
  const height = Math.max(0.001, maxY - minY);

  if (op === 'EXTRUDE_TOP') {
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      if (y >= maxY - height * 0.28) {
        pos.setY(i, y + 0.45);
      }
    }
  } else if (op === 'INSET_FACES') {
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      if (y >= maxY - height * 0.25) {
        pos.setX(i, pos.getX(i) * 0.78);
        pos.setZ(i, pos.getZ(i) * 0.78);
      }
    }
  } else if (op === 'BEVEL_MESH') {
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      pos.setXYZ(
        i,
        x * 0.94 + norm.getX(i) * 0.08,
        y * 0.94 + norm.getY(i) * 0.08,
        z * 0.94 + norm.getZ(i) * 0.08
      );
    }
  } else if (op === 'SMOOTH_VERTICES') {
    const center = new THREE.Vector3();
    box.getCenter(center);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const nx = norm.getX(i);
      const ny = norm.getY(i);
      const nz = norm.getZ(i);
      pos.setXYZ(
        i,
        x * 0.92 + (center.x + nx * 0.95) * 0.08,
        y * 0.92 + (center.y + ny * 0.95) * 0.08,
        z * 0.92 + (center.z + nz * 0.95) * 0.08
      );
    }
  } else if (op === 'TWIST') {
    const angleFactor = 0.75;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const angle = y * angleFactor;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      pos.setX(i, x * cosA - z * sinA);
      pos.setZ(i, x * sinA + z * cosA);
    }
  } else if (op === 'TAPER') {
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const t = (y - minY) / height;
      const factor = 1.18 - t * 0.55;
      pos.setX(i, x * factor);
      pos.setZ(i, z * factor);
    }
  } else if (op === 'SPHERIFY') {
    const center = new THREE.Vector3();
    box.getCenter(center);
    const size = new THREE.Vector3();
    box.getSize(size);
    const targetRadius = Math.max(size.x, size.y, size.z) * 0.5;
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).sub(center);
      const len = v.length();
      if (len > 0.0001) {
        const blended = THREE.MathUtils.lerp(len, targetRadius, 0.35);
        v.multiplyScalar(blended / len).add(center);
        pos.setXYZ(i, v.x, v.y, v.z);
      }
    }
  } else if (op === 'FLIP_NORMALS') {
    for (let i = 0; i < pos.count; i += 3) {
      const x1 = pos.getX(i + 1), y1 = pos.getY(i + 1), z1 = pos.getZ(i + 1);
      const x2 = pos.getX(i + 2), y2 = pos.getY(i + 2), z2 = pos.getZ(i + 2);
      pos.setXYZ(i + 1, x2, y2, z2);
      pos.setXYZ(i + 2, x1, y1, z1);
    }
  } else if (op === 'PROJECT_UV_BOX') {
    const size = new THREE.Vector3();
    box.getSize(size);
    const maxDim = Math.max(0.1, size.x, size.y, size.z);
    for (let i = 0; i < pos.count; i++) {
      const nx = Math.abs(norm.getX(i));
      const ny = Math.abs(norm.getY(i));
      const nz = Math.abs(norm.getZ(i));
      const x = (pos.getX(i) - box.min.x) / maxDim;
      const y = (pos.getY(i) - box.min.y) / maxDim;
      const z = (pos.getZ(i) - box.min.z) / maxDim;
      if (nx >= ny && nx >= nz) uv.setXY(i, z, y);
      else if (ny >= nx && ny >= nz) uv.setXY(i, x, z);
      else uv.setXY(i, x, y);
    }
    uv.needsUpdate = true;
  } else if (op === 'PROJECT_UV_SPHERE') {
    const center = new THREE.Vector3();
    box.getCenter(center);
    const v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).sub(center).normalize();
      const u = 0.5 + Math.atan2(v.z, v.x) / (2 * Math.PI);
      const vCoord = 0.5 - Math.asin(Math.max(-1, Math.min(1, v.y))) / Math.PI;
      uv.setXY(i, u, vCoord);
    }
    uv.needsUpdate = true;
  }

  pos.needsUpdate = true;
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Real-time Sculpt Mode brush deformation on BufferGeometry vertices in local space.
 * Supports optional X-Axis Mirror Symmetry. Returns true if any vertices were modified.
 */
export function applySculptBrush(
  geo: THREE.BufferGeometry,
  localPoint: THREE.Vector3,
  localNormal: THREE.Vector3,
  brushType: SculptBrushType,
  radius: number,
  strength: number,
  grabDelta?: THREE.Vector3,
  symmetryX = false
): boolean {
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  if (!pos || !norm) return false;

  const rSq = radius * radius;
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  let modified = false;

  const pointsToApply: Array<{ pt: THREE.Vector3; nrm: THREE.Vector3; delta?: THREE.Vector3 }> = [
    { pt: localPoint, nrm: localNormal, delta: grabDelta },
  ];
  if (symmetryX && Math.abs(localPoint.x) > 0.01) {
    pointsToApply.push({
      pt: new THREE.Vector3(-localPoint.x, localPoint.y, localPoint.z),
      nrm: new THREE.Vector3(-localNormal.x, localNormal.y, localNormal.z),
      delta: grabDelta
        ? new THREE.Vector3(-grabDelta.x, grabDelta.y, grabDelta.z)
        : undefined,
    });
  }

  for (const stroke of pointsToApply) {
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const distSq = v.distanceToSquared(stroke.pt);
      if (distSq > rSq) continue;

      const dist = Math.sqrt(distSq);
      const falloff = 0.5 * (1 + Math.cos((Math.PI * dist) / radius));
      const weight = falloff * strength;

      n.fromBufferAttribute(norm, i);

      if (brushType === 'SCULPT_DRAW') {
        v.addScaledVector(stroke.nrm, weight * 0.14);
      } else if (brushType === 'SCULPT_INFLATE') {
        v.addScaledVector(n, weight * 0.14);
      } else if (brushType === 'SCULPT_CREASE') {
        v.addScaledVector(stroke.nrm, -weight * 0.12);
        v.lerp(stroke.pt, weight * 0.08);
      } else if (brushType === 'SCULPT_PINCH') {
        v.lerp(stroke.pt, weight * 0.14);
      } else if (brushType === 'SCULPT_CLAY') {
        const planeDist = v.clone().sub(stroke.pt).dot(stroke.nrm);
        v.addScaledVector(stroke.nrm, (0.08 - planeDist * 0.25) * weight);
      } else if (brushType === 'SCULPT_GRAB' && stroke.delta) {
        v.addScaledVector(stroke.delta, falloff * 0.85);
      } else if (brushType === 'SCULPT_FLATTEN') {
        const planeDist = v.clone().sub(stroke.pt).dot(stroke.nrm);
        v.addScaledVector(stroke.nrm, -planeDist * weight * 0.45);
      } else if (brushType === 'SCULPT_SMOOTH') {
        const planeDist = v.clone().sub(stroke.pt).dot(stroke.nrm);
        v.addScaledVector(stroke.nrm, -planeDist * weight * 0.3);
      }

      pos.setXYZ(i, v.x, v.y, v.z);
      modified = true;
    }
  }

  if (modified) {
    pos.needsUpdate = true;
    geo.computeVertexNormals();
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
  }
  return modified;
}

/**
 * Interactive Vertex Color Painting / Weight Painting brush on BufferGeometry.
 */
export function applyVertexPaintBrush(
  geo: THREE.BufferGeometry,
  localPoint: THREE.Vector3,
  hexColor: string,
  radius: number,
  strength: number
): boolean {
  const pos = geo.attributes.position;
  if (!pos) return false;
  if (!geo.attributes.color) {
    const cols = new Float32Array(pos.count * 3);
    cols.fill(1.0);
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  }
  const col = geo.attributes.color;
  const target = new THREE.Color(hexColor);
  const rSq = radius * radius;
  const v = new THREE.Vector3();
  let modified = false;

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const dSq = v.distanceToSquared(localPoint);
    if (dSq > rSq) continue;
    const dist = Math.sqrt(dSq);
    const falloff = 0.5 * (1 + Math.cos((Math.PI * dist) / radius));
    const w = Math.min(1, falloff * strength);
    col.setXYZ(
      i,
      THREE.MathUtils.lerp(col.getX(i), target.r, w),
      THREE.MathUtils.lerp(col.getY(i), target.g, w),
      THREE.MathUtils.lerp(col.getZ(i), target.b, w)
    );
    modified = true;
  }
  if (modified) col.needsUpdate = true;
  return modified;
}

export function computeGeometryStats(geo: THREE.BufferGeometry): {
  vertices: number;
  edges: number;
  faces: number;
  triangles: number;
} {
  const posCount = geo.attributes.position ? geo.attributes.position.count : 0;
  const triCount = geo.index ? Math.floor(geo.index.count / 3) : Math.floor(posCount / 3);
  return {
    vertices: posCount,
    edges: Math.round(triCount * 1.5),
    faces: Math.max(1, Math.floor(triCount / 2)),
    triangles: triCount,
  };
}
