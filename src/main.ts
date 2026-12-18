import * as THREE from "three/webgpu";
import { creaBarca } from "./barca";
import { creaCielo } from "./cielo";
import { creaMare, tempoMare } from "./mare";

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
const barca = creaBarca();
scena.add(barca.gruppo);
scena.add(new THREE.HemisphereLight(0x8fa3b8, 0x0b1820, 1.1));
const luceLunare = new THREE.DirectionalLight(0xb7c8e0, 2.2);
luceLunare.position.set(-40, 50, -60);
scena.add(luceLunare);
const cielo = creaCielo();
scena.add(cielo);
camera.position.set(-16, 7, 19);
camera.lookAt(0, 3, 0);

addEventListener("resize", () => {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
});

const orologio = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(orologio.getDelta(), 0.1);
  tempoMare.value = orologio.elapsedTime;
  barca.aggiorna(orologio.elapsedTime, dt);
  cielo.position.copy(camera.position); // il cielo ci segue: non ci si arriva mai
  renderer.render(scena, camera);
});
