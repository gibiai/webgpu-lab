import * as THREE from "three/webgpu";
import { creaBarca } from "./barca";
import { creaCielo } from "./cielo";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { creaLampi } from "./lampi";
import { creaMare, tempoMare } from "./mare";
import { creaPost } from "./post";

const canvas = document.getElementById("c") as HTMLCanvasElement;
const info = document.getElementById("info") as HTMLElement;

const renderer = new THREE.WebGPURenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
await renderer.init();
const backend = (renderer as unknown as { backend?: { isWebGPUBackend?: boolean } }).backend?.isWebGPUBackend ? "WebGPU" : "WebGL2 (ripiego)";
info.textContent = `motore: ${backend}`;
let frame = 0;
let ultimo = performance.now();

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
const lampi = creaLampi(luceLunare, 2.2);
const cielo = creaCielo();
scena.add(cielo);
camera.position.set(-16, 7, 19);

// Camera libera: trascini per girare, pizzichi/rotella per avvicinarti, due dita (o tasto destro) per spostarti.
const controlli = new OrbitControls(camera, canvas);
controlli.target.set(0, 3, 0);
controlli.enableDamping = true;
controlli.minDistance = 6;
controlli.maxDistance = 400;
controlli.maxPolarAngle = Math.PI * 0.495; // non si va sotto il mare
let segui = true; // il bersaglio della camera segue la barca (tasto F per liberarlo)
addEventListener("keydown", (e) => {
  if (e.key.toLowerCase() === "f") segui = !segui;
});
const post = creaPost(renderer, scena, camera);

addEventListener("resize", () => {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
});

const orologio = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(orologio.getDelta(), 0.1);
  tempoMare.value = orologio.elapsedTime;
  lampi.aggiorna(orologio.elapsedTime);
  barca.aggiorna(orologio.elapsedTime, dt);
  cielo.position.copy(camera.position); // il cielo ci segue: non ci si arriva mai
  if (segui) {
    const prima = controlli.target.clone();
    controlli.target.lerp(barca.gruppo.position, 1 - Math.exp(-dt * 4));
    camera.position.add(controlli.target.clone().sub(prima)); // la camera accompagna il bersaglio
  }
  controlli.update();
  post.disegna();
  frame += 1;
  const ora = performance.now();
  if (ora - ultimo > 1000) {
    info.textContent = `motore: ${backend} · ${Math.round((frame * 1000) / (ora - ultimo))} fps · F = camera libera`;
    frame = 0;
    ultimo = ora;
  }
});
