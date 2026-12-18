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

---

## Passo 3 — Cielo e nuvole

**Cosa ho fatto e perché.** Il cielo è una sfera enorme (raggio 3000 m) disegnata *da dentro* (`BackSide`) che segue la camera: così non la raggiungi mai.
Il suo colore si calcola dalla **direzione** in cui guardi (`normalize(positionWorld - cameraPosition)`): all'orizzonte è lo stesso grigio della nebbia del mare
(così il mare e il cielo si fondono), verso lo zenit diventa scuro.
Le nuvole sono **rumore frattale** (`mx_fractal_noise_float`): tanti strati di "macchie" sempre più piccole sommati insieme. Lo proietto su un piano alto
(`dir.xz / (dir.y + 0.25)`): è un trucco di prospettiva, le nuvole si stringono verso l'orizzonte. Il vento è solo uno scorrimento lento delle coordinate con `time`.

**Cosa puoi cambiare.**
- `smoothstep(-0.3, 0.25, rumore)`: più il primo numero è alto, meno nuvole (prova `0.1` per un cielo quasi sereno).
- `piano.mul(1.3)`: nuvole più grandi (0.6) o più piccole (3).
- I colori `nuvolaChiara` e `nuvolaScura`; `vento`.

**Compito per te.** Fai il tramonto: cambia `coloriMare.orizzonte` in un arancione scuro (`0x7a4a2a`) in `mare.ts` e guarda come cambiano insieme cielo, mare e nebbia.
Perché cambiano tutti? (Suggerimento: `uniform` è un valore condiviso.)

---

## Passo 4 — Una barca che galleggia sulle onde

**Cosa ho fatto e perché.** La barca è fatta con forme semplici: lo scafo è una forma vista dall'alto (con la prua a punta) *estrusa* verso l'alto
(`ExtrudeGeometry`), poi cabina, albero, boma e una vela triangolare. Per farla galleggiare non serve la fisica: a ogni frame
1. chiedo al mare l'altezza in 5 punti sotto lo scafo (`altezzaMare` in `onde.ts`) e prendo la media → la barca sale e scende;
2. chiedo la pendenza (`pendenzaMare`) e giro la barca in modo che il suo "su" coincida con la **normale** dell'acqua → beccheggia e rolla da sola;
3. ammorbidisco con `slerp`: la barca è pesante e non segue ogni increspatura.

Il punto delicato: **mare e barca devono usare lo stesso tempo**. Per questo il tempo è un `uniform` (`tempoMare`) che aggiorniamo noi,
non il `time` interno di three.js (partirebbe da un istante diverso e la barca sarebbe sempre un po' fuori fase).

**Cosa puoi cambiare.**
- La velocità con cui la barca segue l'onda: il `5` in `1 - Math.exp(-dt * 5)` (1 = molle, 20 = rigida).
- L'angolo di rotta `0.35` (prua di traverso alle onde: provalo a `0` e a `1.57`).
- Colori e forma dello scafo (i punti di `forma`).

**Compito per te.** Aggiungi una piccola bandierina in cima all'albero (un `PlaneGeometry` 0.6×0.3) che sventola come la vela. Poi prova a mettere la barca a `position.x = 40`: perché galleggia ancora bene?

---

## Passo 5 — Camera libera e post-processing leggero

**Cosa ho fatto e perché.**
- **Camera libera** con `OrbitControls`: trascini per girare intorno, rotella o pizzico per avvicinarti, due dita (tasto destro) per spostarti.
  Di default il bersaglio *segue la barca* (si ammorbidisce con `lerp`); premi **F** per liberarlo e andare dove vuoi. Il limite `maxPolarAngle` evita di finire sott'acqua.
- **Post-processing** (`post.ts`): la scena non va più direttamente sullo schermo; con `pass(scena, camera)` la disegno in una texture e poi la elaboro:
  *bloom* (le luci forti sbavano intorno: schiuma e, dal passo 6, i lampi) e *vignettatura* (angoli appena più scuri).
  È una catena di "nodi": `colore + luce`, poi `× vignetta`. Aggiungere un effetto = aggiungere un nodo.

**Cosa puoi cambiare.**
- `bloom(colore, 0.35, 0.5, 0.9)`: forza, raggio, soglia. Soglia `0.5` = tutto sbava; `1.5` = quasi niente.
- La vignettatura: `0.35` e `0.65` in `mul(...)` (più alto il primo = angoli più scuri).
- Aggiungi `?post=0` all'indirizzo per confrontare con e senza.

**Compito per te.** Aggiungi un effetto: un po' di "grana da pellicola". Cerca in `three/addons/tsl/display/` il file `FilmNode.js`, importalo e sommalo alla catena.
