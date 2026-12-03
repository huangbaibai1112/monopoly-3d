import * as THREE from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const gltfLoader = new GLTFLoader();
gltfLoader.setMeshoptDecoder(MeshoptDecoder);

const modelCache = new Map<string, Promise<THREE.Group>>();

/**
 * Load an external .glb / .gltf character model (e.g. from /models/*.glb)
 * with built-in Meshopt decoding, shadow casting, and cream-tabletop PBR calibration,
 * returning a cloned THREE.Group ready to attach to a PlayerPiece pedestal.
 */
export async function loadCharacterModel(glbPath: string): Promise<THREE.Group> {
  await MeshoptDecoder.ready;
  let cachedPromise = modelCache.get(glbPath);

  if (!cachedPromise) {
    cachedPromise = new Promise<THREE.Group>((resolve, reject) => {
      gltfLoader.load(
        glbPath,
        (gltf) => {
          const root = gltf.scene;
          root.traverse((obj) => {
            if (obj instanceof THREE.Mesh) {
              obj.castShadow = true;
              obj.receiveShadow = true;

              const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
              for (const mat of materials) {
                if (mat instanceof THREE.MeshStandardMaterial) {
                  // Calibrate AI-generated metallicRoughness maps for our warm studio rig
                  // (without HDRI envMap, high metalness turns dark; clamping preserves warm clay/ceramic sheen)
                  mat.metalness = Math.min(mat.metalness, 0.22);
                  mat.roughness = Math.max(mat.roughness, 0.36);
                  mat.needsUpdate = true;
                }
              }
            }
          });
          resolve(root);
        },
        undefined,
        (error) => {
          modelCache.delete(glbPath);
          reject(error);
        }
      );
    });
    modelCache.set(glbPath, cachedPromise);
  }

  const template = await cachedPromise;
  return template.clone(true);
}
