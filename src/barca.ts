import * as THREE from "three/webgpu";
import { altezzaMare, pendenzaMare } from "./onde";

/**
 * Una barca semplice fatta con forme di base (scafo estruso, cabina, albero, vela).
 * Galleggia così: ogni frame chiedo al mare (onde.ts, la STESSA formula dello shader) quanto è alto sotto di lei
 * e quanto è inclinato, poi alzo la barca e la inclino in modo che il "su" della barca segua la normale dell'acqua.
 */
export interface Barca {
  gruppo: THREE.Group;
  aggiorna(t: number, dt: number): void;
}

function creaScafo(): THREE.Mesh {
  const forma = new THREE.Shape();
  forma.moveTo(-4, -1.25);
  forma.lineTo(2.2, -1.35);
  forma.quadraticCurveTo(4.2, -0.9, 5, 0); // la prua si stringe a punta
  forma.quadraticCurveTo(4.2, 0.9, 2.2, 1.35);
  forma.lineTo(-4, 1.25);
  forma.closePath();
  const geo = new THREE.ExtrudeGeometry(forma, { depth: 1.5, bevelEnabled: true, bevelSize: 0.15, bevelThickness: 0.15, bevelSegments: 2 });
  geo.rotateX(-Math.PI / 2); // l'estrusione ora va verso l'alto
  geo.translate(0, -0.7, 0);
  return new THREE.Mesh(geo, new THREE.MeshStandardNodeMaterial({ color: 0x5a1f1b, roughness: 0.8 }));
}

export function creaBarca(): Barca {
  const gruppo = new THREE.Group();
  const scafo = creaScafo();
  gruppo.add(scafo);

  const legno = new THREE.MeshStandardNodeMaterial({ color: 0x8a6a45, roughness: 0.9 });
  const ponte = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.1, 2.3), legno);
  ponte.position.set(-0.4, 0.85, 0);
  gruppo.add(ponte);
  const cabina = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1, 1.6), legno);
  cabina.position.set(-2, 1.4, 0);
  gruppo.add(cabina);

  const albero = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 8, 8), legno);
  albero.position.set(1, 4.8, 0);
  gruppo.add(albero);
  const boma = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.6, 6), legno);
  boma.rotation.z = Math.PI / 2;
  boma.position.set(-0.8, 1.7, 0);
  gruppo.add(boma);

  // vela: un triangolo tra albero e boma
  const vela = new THREE.Shape();
  vela.moveTo(0, 0);
  vela.lineTo(3.6, 0);
  vela.lineTo(0, 6.4);
  vela.closePath();
  const matVela = new THREE.MeshStandardNodeMaterial({ color: 0xd8d2c4, roughness: 1, side: THREE.DoubleSide });
  const meshVela = new THREE.Mesh(new THREE.ShapeGeometry(vela), matVela);
  meshVela.position.set(0.9, 1.8, 0);
  meshVela.rotation.y = Math.PI / 2 + 0.25; // gonfia leggermente al vento
  gruppo.add(meshVela);

  gruppo.add(new THREE.Mesh(new THREE.SphereGeometry(0.0001), legno)); // segnaposto: lascia il gruppo non vuoto per il bounding box

  const su = new THREE.Vector3(0, 1, 0);
  const normale = new THREE.Vector3();
  const qTarget = new THREE.Quaternion();
  const qRotta = new THREE.Quaternion().setFromAxisAngle(su, 0.35); // prua leggermente di traverso alle onde

  return {
    gruppo,
    aggiorna(t, dt) {
      // altezza: media di cinque punti sotto lo scafo (prua, poppa, centro, due fianchi)
      const x = gruppo.position.x;
      const z = gruppo.position.z;
      const punti: [number, number][] = [[0, 0], [3.5, 0], [-3.5, 0], [0, 1.2], [0, -1.2]];
      const c = Math.cos(0.35), s = Math.sin(0.35);
      let media = 0;
      for (const [px, pz] of punti) media += altezzaMare(x + px * c - pz * s, z + px * s + pz * c, t);
      gruppo.position.y = media / punti.length + 0.1;

      // inclinazione: il "su" della barca segue la normale dell'acqua (ammorbidita: l'acqua è più svelta della barca)
      const { dhdx, dhdz } = pendenzaMare(x, z, t);
      normale.set(-dhdx, 1, -dhdz).normalize();
      qTarget.setFromUnitVectors(su, normale).multiply(qRotta);
      gruppo.quaternion.slerp(qTarget, 1 - Math.exp(-dt * 5));

      meshVela.rotation.y = Math.PI / 2 + 0.25 + Math.sin(t * 1.7) * 0.04; // la vela sbatte appena
    },
  };
}
