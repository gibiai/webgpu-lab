import * as THREE from "three/webgpu";
import type { Node } from "three/webgpu";
import { cameraPosition, dot, float, length, max, mix, normalize, positionLocal, positionWorld, pow, sin, cos, smoothstep, uniform, vec2, vec3 } from "three/tsl";
import { ONDE, parametri } from "./onde";

/** Colori e luce che il mare deve conoscere: li cambia il resto della scena (lampi, ora del giorno). */
/**
 * Il tempo del mare. È un valore che aggiorniamo noi a ogni frame (main.ts) e che usano SIA lo shader SIA la barca:
 * se usassimo il `time` interno di three.js, partirebbe da un istante diverso dal nostro orologio e la barca sarebbe
 * sempre un po' fuori fase rispetto all'onda.
 */
export const tempoMare = uniform(0);

export const coloriMare = {
  fondo: uniform(new THREE.Color(0x04141c)),
  orizzonte: uniform(new THREE.Color(0x3b4856)),
  luce: uniform(new THREE.Vector3(-0.4, 0.5, -0.6).normalize()),
  lampo: uniform(0),
};

/** Altezza del mare nel punto p (vec2 x,z) — la stessa formula di altezzaMare() in onde.ts. */
function altezzaTSL(p: ReturnType<typeof vec2>) {
  let h: Node<"float"> = float(0);
  for (const o of ONDE) {
    const { dx, dz, k, w } = parametri(o);
    h = h.add(sin(dot(p, vec2(dx, dz)).mul(k).sub(tempoMare.mul(w))).mul(o.ampiezza));
  }
  return h;
}

/** Pendenza (dh/dx, dh/dz) nel punto p: da qui viene la normale, cioè come la luce rimbalza. */
function pendenzaTSL(p: ReturnType<typeof vec2>) {
  let ax: Node<"float"> = float(0);
  let az: Node<"float"> = float(0);
  for (const o of ONDE) {
    const { dx, dz, k, w } = parametri(o);
    const c = cos(dot(p, vec2(dx, dz)).mul(k).sub(tempoMare.mul(w))).mul(o.ampiezza * k);
    ax = ax.add(c.mul(dx));
    az = az.add(c.mul(dz));
  }
  return vec2(ax, az);
}

export function creaMare(): THREE.Mesh {
  const lato = 2400;
  const geo = new THREE.PlaneGeometry(lato, lato, 600, 600);
  geo.rotateX(-Math.PI / 2); // il piano diventa orizzontale (y = su)

  const materiale = new THREE.MeshBasicNodeMaterial();

  // 1) VERTICI: ogni punto della griglia viene alzato o abbassato dalle onde
  const xz = vec2(positionLocal.x, positionLocal.z);
  materiale.positionNode = vec3(positionLocal.x, altezzaTSL(xz), positionLocal.z);

  // 2) PIXEL: colore dal punto di vista, dalla pendenza dell'onda e dalla schiuma
  const p = vec2(positionWorld.x, positionWorld.z);
  const pend = pendenzaTSL(p);
  const normale = normalize(vec3(pend.x.negate(), 1, pend.y.negate()));
  const versoOcchio = normalize(cameraPosition.sub(positionWorld));
  const fresnel = pow(float(1).sub(max(dot(normale, versoOcchio), 0)), 4);
  const riflesso = coloriMare.orizzonte.mul(0.6).add(vec3(coloriMare.lampo.mul(0.8)));
  const acqua = mix(coloriMare.fondo, riflesso, fresnel.mul(0.85).add(0.08));

  // luce che rimbalza (lucentezza): la direzione della luce riflessa contro l'occhio
  const mezzo = normalize(coloriMare.luce.add(versoOcchio));
  const lucido = pow(max(dot(normale, mezzo), 0), 120).mul(0.5);

  // schiuma sulle creste più alte e più ripide
  const cresta = smoothstep(4.0, 5.2, altezzaTSL(p));
  const ripida = smoothstep(0.45, 0.9, length(pend));
  const schiuma = max(cresta, ripida.mul(0.35)).mul(0.85);

  const nebbia = smoothstep(150, 1100, length(positionWorld.xz.sub(cameraPosition.xz)));
  const colore = mix(acqua.add(lucido), vec3(0.78, 0.84, 0.9), schiuma);
  materiale.colorNode = mix(colore, coloriMare.orizzonte, nebbia);

  const mare = new THREE.Mesh(geo, materiale);
  mare.frustumCulled = false; // i vertici si spostano nella scheda grafica: la CPU non sa dov'è il bordo vero
  return mare;
}
