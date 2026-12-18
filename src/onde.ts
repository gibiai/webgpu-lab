/**
 * Le onde del mare, definite UNA volta sola e usate in due posti:
 *  - dalla scheda grafica (TSL, in mare.ts) per disegnare il mare;
 *  - dal processore (JavaScript, qui sotto) per far galleggiare la barca alla stessa altezza.
 * Se le due versioni non dicono la stessa cosa, la barca vola sopra le onde o ci affonda dentro.
 */
export interface Onda {
  /** direzione in cui corre l'onda (angolo in radianti sul piano del mare) */
  angolo: number;
  /** distanza fra due creste, in metri */
  lunghezza: number;
  /** altezza (metà della distanza cresta–cavo), in metri */
  ampiezza: number;
  /** quante volte più veloce della fisica "vera" (1 = normale) */
  velocita: number;
}

/** Il mare in tempesta: poche onde grandi e lente, molte piccole e veloci. */
export const ONDE: readonly Onda[] = [
  { angolo: 0.15, lunghezza: 70, ampiezza: 2.4, velocita: 1 },
  { angolo: 0.65, lunghezza: 41, ampiezza: 1.5, velocita: 1 },
  { angolo: -0.5, lunghezza: 27, ampiezza: 0.9, velocita: 1 },
  { angolo: 1.1, lunghezza: 15, ampiezza: 0.45, velocita: 1 },
  { angolo: -1.2, lunghezza: 9, ampiezza: 0.22, velocita: 1 },
];

const G = 9.81;

/** Numero d'onda k e pulsazione ω: la fisica delle onde profonde (ω² = g·k). */
export function parametri(o: Onda): { dx: number; dz: number; k: number; w: number } {
  const k = (2 * Math.PI) / o.lunghezza;
  return { dx: Math.cos(o.angolo), dz: Math.sin(o.angolo), k, w: Math.sqrt(G * k) * o.velocita };
}

/** Altezza del mare (m) nel punto (x, z) al tempo t (secondi). */
export function altezzaMare(x: number, z: number, t: number): number {
  let h = 0;
  for (const o of ONDE) {
    const { dx, dz, k, w } = parametri(o);
    h += o.ampiezza * Math.sin(k * (x * dx + z * dz) - w * t);
  }
  return h;
}

/** Pendenza del mare (derivate dh/dx e dh/dz): serve per inclinare la barca. */
export function pendenzaMare(x: number, z: number, t: number): { dhdx: number; dhdz: number } {
  let dhdx = 0;
  let dhdz = 0;
  for (const o of ONDE) {
    const { dx, dz, k, w } = parametri(o);
    const c = o.ampiezza * k * Math.cos(k * (x * dx + z * dz) - w * t);
    dhdx += c * dx;
    dhdz += c * dz;
  }
  return { dhdx, dhdz };
}
