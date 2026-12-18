import * as THREE from "three/webgpu";

const canvas = document.getElementById("c") as HTMLCanvasElement;
const info = document.getElementById("info") as HTMLElement;

const renderer = new THREE.WebGPURenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
await renderer.init();
const backend = (renderer as unknown as { backend?: { isWebGPUBackend?: boolean } }).backend?.isWebGPUBackend ? "WebGPU" : "WebGL2 (ripiego)";
info.textContent = `motore: ${backend}`;

const scena = new THREE.Scene();
scena.background = new THREE.Color(0x0b1020);
const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 5000);
camera.position.set(4, 3, 6);
camera.lookAt(0, 0, 0);

const cubo = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshNormalMaterial());
scena.add(cubo);

addEventListener("resize", () => {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
});

renderer.setAnimationLoop((t) => {
  cubo.rotation.y = t / 1000;
  cubo.rotation.x = t / 1700;
  renderer.render(scena, camera);
});
