// Copia las reglas puras de la web a la app, para que las dos calculen igual.
// La compilación de la app solo ve su propia carpeta, por eso se copian.
// Uso: npm run compartido   (con --revisar solo comprueba)
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const web = fileURLToPath(new URL("../../src/", import.meta.url));
const app = fileURLToPath(new URL("../src/compartido/", import.meta.url));
const FILES = { "types.ts": "types.ts", "lib/reading.ts": "reading.ts", "lib/reader-timer.ts": "reader-timer.ts", "lib/reading-goal.ts": "reading-goal.ts", "lib/reading-stats.ts": "reading-stats.ts", "lib/sagas.ts": "sagas.ts" };
const convert = (text, from) =>
  `// Copia de src/${from}. No editar aquí: cambia el original y ejecuta «npm run compartido».\n` +
  text.replace('from "@/types"', 'from "./types"').replace('from "@/components/ReadingJournal"', 'from "./completion"');

let old = 0;
for (const [from, to] of Object.entries(FILES)) {
  const next = convert(readFileSync(web + from, "utf8"), from);
  if (process.argv.includes("--revisar")) {
    if (readFileSync(app + to, "utf8") !== next) { console.error(`Desactualizado: ${to}`); old++; }
  } else writeFileSync(app + to, next);
}
process.exit(old ? 1 : 0);
