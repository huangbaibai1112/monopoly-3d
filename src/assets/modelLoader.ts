import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const gltfLoader = new GLTFLoader();
const modelCache = new Map<string, Promise<THREE.Group>>();

/**
 * Load an external .glb / .gltf character model (e.g. from /models/*.glb)
 * and return a cloned, shadow-enabled THREE.Group ready to attach to the scene.
 * Reserved for Stage 2+ when custom AI-generated animal pieces are added.
 */
export async function loadCharacterModel(glbPath: string): Promise<THREE.Group> {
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
