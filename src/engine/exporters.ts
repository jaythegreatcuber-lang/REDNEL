import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { OBJExporter } from 'three/addons/exporters/OBJExporter.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ensureEditableGeometry, serializeGeometry } from './meshGeometry';
import { createDefaultMaterial } from './scenePresets';
import type { RenderSettings, SceneObjectData, WorldSettings } from '../types/blender';

export interface BlenderMobileProjectFile {
  format: 'blender-mobile-project';
  version: 1;
  savedAt: string;
  objects: SceneObjectData[];
  world: WorldSettings;
  render: RenderSettings;
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportProjectJson(
  objects: SceneObjectData[],
  world: WorldSettings,
  render: RenderSettings
) {
  const payload: BlenderMobileProjectFile = {
    format: 'blender-mobile-project',
    version: 1,
    savedAt: new Date().toISOString(),
    objects,
    world,
    render,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  triggerDownload(blob, 'scene.bmob.json');
}

export async function exportSceneToGLB(meshGroup: THREE.Group, filename = 'blender_mobile_scene.glb') {
  const exporter = new GLTFExporter();
  return new Promise<void>((resolve, reject) => {
    exporter.parse(
      meshGroup,
      (result) => {
        if (result instanceof ArrayBuffer) {
          triggerDownload(new Blob([result], { type: 'model/gltf-binary' }), filename);
        } else {
          triggerDownload(
            new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' }),
            filename.replace(/\.glb$/, '.gltf')
          );
        }
        resolve();
      },
      (err) => reject(err),
      { binary: true }
    );
  });
}

export function exportSceneToOBJ(meshGroup: THREE.Group, filename = 'blender_mobile_scene.obj') {
  const exporter = new OBJExporter();
  const objText = exporter.parse(meshGroup);
  triggerDownload(new Blob([objText], { type: 'text/plain' }), filename);
}

export async function importMeshFile(file: File): Promise<SceneObjectData[]> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  const imported: SceneObjectData[] = [];

  if (ext === 'obj') {
    const text = await file.text();
    const loader = new OBJLoader();
    const group = loader.parse(text);
    let idx = 0;
    group.traverse((child) => {
      if (child instanceof THREE.Mesh && child.geometry) {
        const cleanGeo = ensureEditableGeometry(child.geometry);
        cleanGeo.center();
        imported.push({
          id: `obj_imp_${Date.now()}_${idx++}`,
          name: child.name || file.name.replace(/\.obj$/i, ''),
          kind: 'MESH',
          collection: 'Scene Collection',
          visible: true,
          renderVisible: true,
          locked: false,
          position: [0, 1, 0],
          rotation: [0, 0, 0],
          scale: [1, 1, 1],
          meshType: 'cube',
          customGeometry: serializeGeometry(cleanGeo),
          material: createDefaultMaterial(`${file.name} Mat`, '#CCCCCC'),
          modifiers: [],
          keyframes: [],
        });
        cleanGeo.dispose();
      }
    });
  } else if (ext === 'glb' || ext === 'gltf') {
    const buffer = await file.arrayBuffer();
    const loader = new GLTFLoader();
    await new Promise<void>((resolve, reject) => {
      loader.parse(
        buffer,
        '',
        (gltf) => {
          let idx = 0;
          gltf.scene.traverse((child) => {
            if (child instanceof THREE.Mesh && child.geometry) {
              const cleanGeo = ensureEditableGeometry(child.geometry);
              imported.push({
                id: `obj_glb_${Date.now()}_${idx++}`,
                name: child.name || `Imported Mesh ${idx}`,
                kind: 'MESH',
                collection: 'Scene Collection',
                visible: true,
                renderVisible: true,
                locked: false,
                position: [child.position.x, child.position.y, child.position.z],
                rotation: [
                  THREE.MathUtils.radToDeg(child.rotation.x),
                  THREE.MathUtils.radToDeg(child.rotation.y),
                  THREE.MathUtils.radToDeg(child.rotation.z),
                ],
                scale: [child.scale.x, child.scale.y, child.scale.z],
                meshType: 'cube',
                customGeometry: serializeGeometry(cleanGeo),
                material: createDefaultMaterial('Imported Mat', '#CCCCCC'),
                modifiers: [],
                keyframes: [],
              });
              cleanGeo.dispose();
            }
          });
          resolve();
        },
        (err) => reject(err)
      );
    });
  }

  return imported;
}
