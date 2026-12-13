// Confere o importador de .xlsx contra um JSON esperado.
// Uso: node ferramentas/teste-importar.mjs "Ficha Aug.xlsx" exemplos/ermest-willingham.json
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { lerPlanilha, converterPlanilha } from "../module/importar.mjs";

const [xlsx, esperadoArq] = process.argv.slice(2);
const buffer = await readFile(xlsx);
const obtido = converterPlanilha(await lerPlanilha(buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength)));
const esperado = JSON.parse(await readFile(esperadoArq, "utf8"));

assert.equal(obtido.name, esperado.name);
assert.deepEqual(obtido.system, esperado.system);
const pericias = esperado.items.filter((i) => i.type === "pericia");
assert.deepEqual(obtido.items, pericias);
console.log(`ok: ${obtido.name}, ${obtido.items.length} perícias, ${Object.keys(obtido.system).length} campos`);
