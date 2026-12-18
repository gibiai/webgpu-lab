import * as THREE from "three/webgpu";
import { dot, pass, screenUV, smoothstep, vec2 } from "three/tsl";
import { bloom } from "three/addons/tsl/display/BloomNode.js";

/**
 * Post-processing leggero: la scena non va più direttamente sullo schermo ma in una "texture"; poi la elaboriamo.
 *  - bloom: le zone molto luminose (schiuma, lampi) sbavano un po' di luce intorno, come in una lente vera;
 *  - vignettatura: gli angoli si scuriscono appena, l'occhio resta al centro.
 * Con `?post=0` nell'indirizzo si spegne tutto (utile per confrontare e per i telefoni lenti).
 */
export interface Post {
  disegna(): void;
}

export function creaPost(renderer: THREE.WebGPURenderer, scena: THREE.Scene, camera: THREE.Camera): Post {
  if (new URLSearchParams(location.search).get("post") === "0") return { disegna: () => renderer.render(scena, camera) };

  const pipeline = new THREE.RenderPipeline(renderer);
  const scenaPass = pass(scena, camera);
  const colore = scenaPass.getTextureNode("output");
  const luce = bloom(colore, 0.35, 0.5, 0.9); // forza, raggio, soglia: sbava solo ciò che supera 0.9
  const centro = screenUV.sub(vec2(0.5, 0.5));
  const vignetta = smoothstep(0.85, 0.25, dot(centro, centro).mul(2.2).sqrt());
  pipeline.outputNode = colore.add(luce).mul(vignetta.mul(0.35).add(0.65));
  return { disegna: () => pipeline.render() };
}
