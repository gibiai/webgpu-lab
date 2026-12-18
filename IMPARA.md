# IMPARA — WebGPU a piccoli passi

Il progetto è una scena "nave nella tempesta". Ogni passo è un commit: puoi rileggere il codice di quel momento con
`git show <commit>` o tornare indietro con `git checkout <commit>`.

Come si avvia: `just webgpu-lab-on` (dal tuo Mac e dall'iPhone apri l'indirizzo che stampa), `just webgpu-lab-stato`, `just webgpu-lab-off`.
Per lavorare al codice con ricarica automatica: `cd ~/progetti/webgpu-lab && npm run dev`.

---

## Passo 1 — Una finestra che disegna (un cubo)

**Cosa ho fatto e perché.** Ho messo il minimo per disegnare qualcosa: una pagina con un `<canvas>`, il *renderer* di three.js
(`WebGPURenderer`), una *scena* (la scatola dove metti gli oggetti), una *camera* (l'occhio) e un cubo che gira.
`await renderer.init()` chiede al browser la scheda grafica. Se il browser non ha WebGPU, three.js passa da solo a WebGL2: la pagina
scrive in basso quale motore sta usando. Il ciclo `setAnimationLoop` ridisegna la scena 60 volte al secondo.

**Cosa puoi cambiare.**
- Il colore dello sfondo: `new THREE.Color(0x0b1020)`.
- La velocità del cubo: i numeri `1000` e `1700` in `cubo.rotation`.
- Il materiale: prova `MeshBasicMaterial({ color: 0xff8800 })` al posto di `MeshNormalMaterial`.

**Compito per te.** Aggiungi una seconda forma (una sfera: `SphereGeometry(1, 32, 16)`) accanto al cubo e falla girare al contrario.

---

## Passo 2 — Il mare con le onde nello shader

**Cosa ho fatto e perché.** Il mare è un piano grande (600×600 quadretti) il cui disegno è deciso dalla scheda grafica, non dal processore.
Lo scrivo in **TSL** (Three Shading Language): codice TypeScript che three.js traduce in WGSL (WebGPU) o GLSL (WebGL2).
- *Vertici*: ogni punto del piano viene alzato da una somma di 5 onde a seno (`positionNode`).
- *Pixel*: dalla stessa somma ricavo la **pendenza** (la derivata) e quindi la *normale*: è la direzione in cui la superficie "guarda", e da lì viene
  la luce che rimbalza. Il riflesso del cielo si fa col **fresnel**: guardi il mare di taglio e riflette, guardi dall'alto e vedi in fondo.
- Le onde stanno in `src/onde.ts`, scritte una volta sola: lo stesso elenco serve alla scheda grafica (`mare.ts`) e, dal passo 4, alla barca.
  L'altezza dell'onda profonda segue una legge vera: la velocità dipende dalla lunghezza (ω² = g·k).

**Cosa puoi cambiare.**
- In `ONDE`: `ampiezza` (onde più alte), `lunghezza` (distanza fra le creste), `angolo` (da dove arriva il vento).
- In `mare.ts`: i colori `fondo` e `orizzonte`; la soglia della schiuma (`smoothstep(4.0, 5.2, …)`).
- Il `pow(..., 4)` del fresnel: 2 = riflette di più, 6 = riflette meno.

**Compito per te.** Fai una "bonaccia": porta tutte le `ampiezza` a un decimo. Poi aggiungi una sesta onda lunga 120 m e alta 3 m.
