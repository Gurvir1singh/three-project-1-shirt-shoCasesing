import "./style.css";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RGBELoader } from "three/addons/loaders/RGBELoader.js"; // ok with modern three

// ======================================================
// Paths (Vite serves files in /public at the site root)
// Place your files at: public/assets/shirt.glb, public/assets/poly-haven-studio_1k.hdr
// Then reference with: /assets/...
// ======================================================
const HDRI_PATH = "/assets/poly_haven_studio_1k.hdr";
const GLB_PATH  = "/assets/shirt.glb";

// Scene & Camera
const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(75,window.innerWidth / window.innerHeight, 0.1,1000);
camera.position.set(0, 0.1, 2);

// Renderer
const canvas = document.getElementById("draw");
if (!canvas) {
  throw new Error('Canvas with id="draw" not found in index.html');
}

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: false,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);

// Controls
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

// Lighting (optional but helps before env loads)
const hemiLight = new THREE.HemisphereLight(0xffffff, 0x444444, 0.3);
hemiLight.position.set(0, 1, 0);
scene.add(hemiLight);

// Hemisphere light helper
// const hemiHelper = new THREE.HemisphereLightHelper(hemiLight, 0.1);
// scene.add(hemiHelper);

// Handle Resize
window.addEventListener("resize", onWindowResize, false);
function onWindowResize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}

// Load HDRI (environment)
const rgbeLoader = new RGBELoader();
rgbeLoader.load(
  HDRI_PATH,
  (texture) => {
    texture.mapping = THREE.EquirectangularReflectionMapping;
    scene.environment = texture; // reflections
    // scene.background = texture;  // visible background (optional)
  },
  undefined,
  (err) => {
    console.error("Failed to load HDRI:", err);
  }
);

// Load GLB
const gltfLoader = new GLTFLoader();
gltfLoader.load(
  GLB_PATH,
  (gltf) => {
    // Optional: normalize/center model if needed
    const model = gltf.scene;
    model.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });

    // Optionally scale if shirt is too big/small
    model.scale.set(1, 1, 1);
  model.rotateY(Math.PI/-2); // Rotate 180 degrees if needed
    scene.add(model);

    // Frame the model
    frameSceneToObject(camera, controls, model, 1.4);
  },
  (event) => {
    // progress (optional)
    // console.log(`GLB progress: ${((event.loaded / event.total) * 100).toFixed(1)}%`);
  },
  (err) => {
    console.error("Failed to load GLB:", err);
  }
);

// Animation Loop
function animate() {
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);

// Utility: nicely frame the camera to the object
function frameSceneToObject(camera, controls, object3D, zoom = 1.2) {
  const box = new THREE.Box3().setFromObject(object3D);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const maxDim = Math.max(size.x, size.y, size.z);
  const fov = (camera.fov * Math.PI) / 180;
  let cameraZ = Math.abs((maxDim / 2) / Math.tan(fov / 3)) * zoom;

  camera.position.set(center.x, center.y + maxDim * 0.05, center.z + cameraZ);
  camera.near = Math.max(0.01, cameraZ / 100);
  camera.far = cameraZ * 100;
  camera.updateProjectionMatrix();

  controls.target.copy(center);
  controls.update();
}
