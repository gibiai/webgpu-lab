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

---

## Passo 6 — Lampi e contatore di fps

**Cosa ho fatto e perché.** `lampi.ts` tiene un valore da 0 a 1 (`coloriMare.lampo`, un `uniform`) che cielo, nuvole e mare sommano al loro colore:
a ogni lampo ci sono 2–3 *guizzi* ravvicinati che salgono di colpo e scendono con `exp(-dt * 9)` (decadimento esponenziale: è così che si spengono quasi tutte le cose in natura).
Nello stesso momento una luce direzionale vera (`DirectionalLight`) si accende, quindi anche la barca si illumina. Il bloom del passo 5 fa il resto.
In basso la pagina scrive gli **fps** (immagini al secondo): è il primo numero da guardare quando qualcosa va lento.

**Cosa puoi cambiare.**
- La frequenza: `5 + Math.random() * 9` = secondi fra un lampo e l'altro.
- La durata: il `9` in `Math.exp(-dt * 9)` (più basso = lampo più lungo).
- Apri la pagina con `?lampo=1` per averne uno subito.

**Compito per te.** Aggiungi il tuono: dopo ogni lampo, con un ritardo di 1–3 secondi (la luce arriva prima del suono!), fai un piccolo scossone alla camera
(sposta `camera.position.y` di 0.3 e riportala giù in mezzo secondo).

---

## Dove entra il C++ (e il percorso per arrivare a un piccolo gioco)

### Cosa fa già la scheda grafica e cosa no
Fino a qui tutto il lavoro pesante è nello shader (onde, cielo): la GPU lo fa in parallelo su milioni di punti. Quello che la GPU **non** fa bene è la
logica "a stati" di un gioco: collisioni, fisica di tanti oggetti che si urtano, intelligenza dei nemici, pathfinding. Quelle cose girano sul processore, in JavaScript.
Il JavaScript è abbastanza veloce per un gioco piccolo; quando i corpi sono centinaia o la fisica deve essere precisa, serve codice più veloce e più prevedibile.

### WebAssembly (WASM): il C++ dentro il browser
**WebAssembly** è un formato binario che il browser esegue quasi alla velocità del codice nativo. Si scrive in C++ (o Rust), si compila con **Emscripten**
(`emcc`), e si chiama da JavaScript come una libreria. Non sostituisce JavaScript: lo affianca per le parti pesanti.
Esempi concreti per questo progetto:
- **Fisica rigida con Jolt Physics** (C++, MIT): scatole, palle, ragdoll, veicoli, cinture. Esiste già compilata per il web (`jolt-physics` su npm, build WASM).
  Sarebbe il passo giusto per far *urtare* la barca con altri oggetti e farle caricare acqua. Il pattern: Jolt calcola le posizioni, tu le copi sulle `Mesh` di three.js ogni frame.
- **Rapier** (Rust, WASM) è l'alternativa più semplice da installare (`@dimforge/rapier3d-compat`).
- **Percorsi / mappe grandi / simulazioni**: un tuo modulo C++ che riempie un buffer di numeri, che passi a three.js come `BufferAttribute` o a un compute shader.

### Regole d'oro quando si mescola JS e WASM
1. **Misura prima.** Apri gli strumenti del browser (Performance): se il collo di bottiglia è il disegno, il C++ non aiuta. Aiuta solo se il tempo va nella logica.
2. **Il confine costa.** Passare dati fra JS e WASM non è gratis: passa grandi blocchi (array di float) una volta per frame, non tante chiamate piccole.
3. **Memoria condivisa.** Il WASM ha un suo blocco di memoria; JavaScript lo vede come `Float32Array` sullo stesso buffer: niente copie.
4. **Thread.** Per usare più core serve un *Web Worker* (e per la memoria condivisa gli header `COOP/COEP` sul server).

### E la GPU? Compute shader
WebGPU permette anche i **compute shader** (calcoli generici sulla GPU, senza disegnare): in TSL sono `Fn(...).compute(n)`. Vanno bene per decine di migliaia di
particelle (pioggia, spruzzi, stormi) e per le onde "interattive". È l'alternativa al C++ quando il problema è *molto parallelo* (tanti oggetti uguali); il C++/WASM va meglio quando è *molto sequenziale o pieno di ramificazioni* (fisica, IA).

### Percorso consigliato: dalla nave a un piccolo gioco (6 tappe)
1. **Controllo**: fai guidare la barca con tastiera/tocco (timone e vela: una velocità e un angolo; la camera la segue). Niente di nuovo da imparare, solo *input* e `dt`.
2. **Un obiettivo**: raccogli 10 boe nel tempo; punteggio a schermo (HTML sopra il canvas). È già un gioco.
3. **Pericoli**: scogli (cerchi di collisione semplici, in JS) e fulmini che colpiscono se stai fermo. Qui impari collisioni 2D sul piano del mare.
4. **Suono**: vento, onde, tuono con ritardo (Web Audio API); è metà dell'atmosfera.
5. **Fisica vera**: sostituisci le collisioni a mano con **Jolt (WASM)** o Rapier: la barca urta, ruota, sposta oggetti. Primo contatto con WASM, guidato dalle "regole d'oro".
6. **Rifinitura e telefono**: livelli di qualità (meno onde/vertici su iPhone), `?post=0`, salvataggio del record in `localStorage`, installabile come PWA.

Letture/riferimenti consigliati (sono pagine esterne: controlla sempre le versioni): la documentazione di three.js su TSL e `WebGPURenderer`; il repository di Jolt Physics (`jrouwe/JoltPhysics.js`); la guida di Emscripten ("Emscripten Tutorial") per compilare il tuo primo `.cpp` in `.wasm`.
