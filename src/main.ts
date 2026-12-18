import * as THREE from "three/webgpu";
import { creaCielo } from "./cielo";
import { creaMare } from "./mare";

const canvas = document.getElementById("c") as HTMLCanvasElement;
const info = document.getElementById("info") as HTMLElement;

const renderer = new THREE.WebGPURenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
await renderer.init();
const backend = (renderer as unknown as { backend?: { isWebGPUBackend?: boolean } }).backend?.isWebGPUBackend ? "WebGPU" : "WebGL2 (ripiego)";
info.textContent = `motore: ${backend}`;

const scena = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 5000);
camera.position.set(4, 3, 6);
camera.lookAt(0, 0, 0);

scena.add(creaMare());
const cielo = creaCielo();
scena.add(cielo);
camera.position.set(0, 9, 40);
camera.lookAt(0, 14, 0);

addEventListener("resize", () => {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
});

renderer.setAnimationLoop((t) => {
  void t;
  cielo.position.copy(camera.position); // il cielo ci segue: non ci si arriva mai
  renderer.render(scena, camera);
});
