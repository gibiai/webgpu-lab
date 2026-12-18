# webgpu-lab

Laboratorio personale per imparare a fare giochi nel browser con WebGPU (three.js + TSL).
Primo esercizio: «nave nella tempesta». Si impara leggendo `IMPARA.md` (un capitolo per commit).

- `just webgpu-lab-on | off | stato | riavvia | ricostruisci` (dal computer di casa)
- Sviluppo: `npm install && npm run dev` → http://127.0.0.1:5190
- Senza WebGPU (o in un browser vecchio) three.js ripiega da solo su WebGL2; la pagina scrive quale motore usa.
- Parametri nell'indirizzo: `?post=0` spegne il post-processing, `?lampo=1` fa partire subito un lampo.
