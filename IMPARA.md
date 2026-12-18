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
