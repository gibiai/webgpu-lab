import * as THREE from "three/webgpu";
import { coloriMare } from "./mare";

/**
 * I lampi: un valore da 0 a 1 (`coloriMare.lampo`) che cielo, nuvole e mare usano per illuminarsi di colpo.
 * Un lampo vero ha 2–3 guizzi ravvicinati e poi si spegne piano: lo imitiamo con un piccolo elenco di "scoppi"
 * pianificati nel tempo, e con una luce direzionale che si accende insieme.
 */
export interface Lampi {
  aggiorna(t: number): void;
}

export function creaLampi(luce: THREE.DirectionalLight, luceBase: number): Lampi {
  let prossimo = new URLSearchParams(location.search).has("lampo") ? 0 : 4 + Math.random() * 4;
  let guizzi: { inizio: number; forza: number }[] = [];
  let valore = 0;

  return {
    aggiorna(t) {
      if (t > prossimo) {
        const n = 2 + Math.floor(Math.random() * 2);
        guizzi = Array.from({ length: n }, (_, i) => ({ inizio: t + i * (0.09 + Math.random() * 0.08), forza: 0.6 + Math.random() * 0.4 }));
        prossimo = t + 5 + Math.random() * 9;
      }
      let picco = 0;
      for (const g of guizzi) {
        const dt = t - g.inizio;
        if (dt >= 0) picco = Math.max(picco, g.forza * Math.exp(-dt * 9)); // sale di colpo, scende piano
      }
      valore = Math.max(picco, valore * 0.9);
      coloriMare.lampo.value = valore;
      luce.intensity = luceBase + valore * 6;
    },
  };
}
