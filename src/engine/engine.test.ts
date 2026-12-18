import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  createPrimitiveGeometry,
  applyMeshModifiers,
  applyEditOperation,
  applySculptBrush,
  applyVertexPaintBrush,
  computeGeometryStats,
  serializeGeometry,
  deserializeGeometry,
} from './meshGeometry';
import {
  interpolateTransformAtFrame,
  upsertKeyframe,
  removeKeyframe,
  getAllKeyframeFrames,
} from './animationMath';
import { stepRigidBodyPhysics } from './physicsSim';
import { createDefaultModifier, createMeshObject } from './scenePresets';

test('all primitive geometry generators produce valid vertices, normals, UVs, and colors', () => {
  const types = [
    'cube',
    'uv_sphere',
    'ico_sphere',
    'cylinder',
    'cone',
    'torus',
    'plane',
    'monkey',
    'torus_knot',
    'grid',
    'circle',
    'curve_bezier',
    'text3d',
    'metaball',
    'grease_pencil',
  ] as const;

  for (const type of types) {
    const geo = createPrimitiveGeometry(type, 'AI');
    const stats = computeGeometryStats(geo);
    assert.ok(stats.vertices > 0, `${type} should have vertices`);
    assert.ok(stats.triangles > 0, `${type} should have triangles`);
    assert.ok(geo.attributes.normal, `${type} should have normals`);
    assert.ok(geo.attributes.uv, `${type} should have UVs`);
    assert.ok(geo.attributes.color, `${type} should have vertex colors`);
    geo.dispose();
  }
});

test('non-destructive modifiers including Solidify, SimpleDeform, and Wave transform geometry predictably', () => {
  const cube = createPrimitiveGeometry('cube');
  const baseStats = computeGeometryStats(cube);

  const subMod = createDefaultModifier('SUBSURF', 'm1');
  const subGeo = applyMeshModifiers(cube, [subMod]);
  assert.equal(computeGeometryStats(subGeo).triangles, baseStats.triangles * 4);

  const arrayMod = createDefaultModifier('ARRAY', 'm2');
  arrayMod.count = 3;
  const arrGeo = applyMeshModifiers(cube, [arrayMod]);
  assert.equal(computeGeometryStats(arrGeo).triangles, baseStats.triangles * 3);

  const mirrorMod = createDefaultModifier('MIRROR', 'm3');
  const mirGeo = applyMeshModifiers(cube, [mirrorMod]);
  assert.equal(computeGeometryStats(mirGeo).triangles, baseStats.triangles * 2);

  const solidifyMod = createDefaultModifier('SOLIDIFY', 'm4');
  const solGeo = applyMeshModifiers(cube, [solidifyMod]);
  assert.equal(computeGeometryStats(solGeo).triangles, baseStats.triangles * 2);

  const waveMod = createDefaultModifier('WAVE', 'm5');
  const waveFrame1 = applyMeshModifiers(cube, [waveMod], 1);
  const waveFrame10 = applyMeshModifiers(cube, [waveMod], 10);
  assert.notEqual(
    waveFrame1.attributes.position.getY(0),
    waveFrame10.attributes.position.getY(0)
  );

  cube.dispose();
  subGeo.dispose();
  arrGeo.dispose();
  mirGeo.dispose();
  solGeo.dispose();
  waveFrame1.dispose();
  waveFrame10.dispose();
});

test('edit operations, sculpt symmetry, vertex paint, and serialization roundtrip cleanly', () => {
  const sphere = createPrimitiveGeometry('uv_sphere');
  const beforeMaxY = sphere.boundingBox!.max.y;
  const extruded = applyEditOperation(sphere, 'EXTRUDE_TOP');
  assert.ok(extruded.boundingBox!.max.y > beforeMaxY);

  const hitPoint = new THREE.Vector3(0.45, 0.75, 0);
  const hitNormal = new THREE.Vector3(0.5, 0.86, 0).normalize();
  const sculpted = applySculptBrush(
    sphere,
    hitPoint,
    hitNormal,
    'SCULPT_CLAY',
    0.6,
    0.7,
    undefined,
    true
  );
  assert.equal(sculpted, true);

  const painted = applyVertexPaintBrush(sphere, new THREE.Vector3(0, 1, 0), '#E87D0D', 0.8, 0.9);
  assert.equal(painted, true);

  const serialized = serializeGeometry(sphere);
  const restored = deserializeGeometry(serialized);
  assert.equal(restored.attributes.position.count, sphere.attributes.position.count);
  assert.ok(restored.attributes.color);

  sphere.dispose();
  extruded.dispose();
  restored.dispose();
});

test('keyframe interpolation and rigid body physics step behave deterministically', () => {
  const k1 = {
    frame: 1,
    position: [0, 0, 0] as [number, number, number],
    rotation: [0, 0, 0] as [number, number, number],
    scale: [1, 1, 1] as [number, number, number],
  };
  const k2 = {
    frame: 21,
    position: [10, 4, -2] as [number, number, number],
    rotation: [0, 90, 0] as [number, number, number],
    scale: [2, 2, 2] as [number, number, number],
  };

  let list = upsertKeyframe([], k2);
  list = upsertKeyframe(list, k1);
  assert.deepEqual(getAllKeyframeFrames([{ keyframes: list }]), [1, 21]);

  const mid = interpolateTransformAtFrame(list, 11, k1, 'LINEAR');
  assert.equal(Math.round(mid.position[0]), 5);
  assert.equal(Math.round(mid.rotation[1]), 45);
  assert.equal(mid.scale[0], 1.5);

  const removed = removeKeyframe(list, 1);
  assert.equal(removed.length, 1);

  const fallingCube = createMeshObject('rb_1', 'Cube', 'cube', [0, 5, 0]);
  fallingCube.physics = { rigidBody: 'ACTIVE', mass: 2, bounciness: 0.6, friction: 0.5, velocityY: 0 };
  const afterStep = stepRigidBodyPhysics([fallingCube], 0.05);
  assert.ok(afterStep[0].position[1] < 5);
  assert.ok((afterStep[0].physics?.velocityY ?? 0) < 0);
});
