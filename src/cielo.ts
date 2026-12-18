import * as THREE from "three/webgpu";
import { cameraPosition, clamp, float, mix, mx_fractal_noise_float, normalize, positionWorld, pow, smoothstep, time, vec2, vec3 } from "three/tsl";
import { coloriMare } from "./mare";

/**
 * Il cielo è una grande sfera che ci avvolge (la vediamo da dentro, `BackSide`) e che segue la camera.
 * Il colore dipende solo dalla DIREZIONE in cui guardi: più su = più scuro e più cupo.
 * Le nuvole sono rumore frattale ("noise") proiettato su un piano alto: vicino all'orizzonte si stringono in lontananza.
 */
export function creaCielo(): THREE.Mesh {
  const mat = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false });
  const dir = normalize(positionWorld.sub(cameraPosition));
  const su = clamp(dir.y, 0, 1);

  const zenit = vec3(0.04, 0.055, 0.08);
  const base = mix(coloriMare.orizzonte, zenit, pow(su, 0.45));

  // il piano delle nuvole: dividere per l'altezza fa "stringere" le nuvole verso l'orizzonte (prospettiva)
  const piano = vec2(dir.x, dir.z).div(dir.y.add(0.25));
  const vento = vec2(time.mul(0.012), time.mul(0.004));
  const rumore = mx_fractal_noise_float(vec3(piano.mul(1.3).add(vento), time.mul(0.02)), 5, 2.1, 0.55);
  const densita = smoothstep(-0.3, 0.25, rumore).mul(smoothstep(0.0, 0.12, dir.y));

  const nuvolaChiara = vec3(0.2, 0.22, 0.27);
  const nuvolaScura = vec3(0.07, 0.08, 0.1);
  const nuvola = mix(nuvolaChiara, nuvolaScura, smoothstep(0.1, 0.7, rumore)).add(vec3(coloriMare.lampo.mul(0.9)));

  mat.colorNode = mix(base.add(vec3(coloriMare.lampo.mul(0.25))), nuvola, densita.mul(float(0.92)));
  const cielo = new THREE.Mesh(new THREE.SphereGeometry(3000, 48, 24), mat);
  cielo.frustumCulled = false;
  cielo.renderOrder = -1;
  return cielo;
}
