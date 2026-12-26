// Uso: node ferramentas/teste-calendario.mjs
import assert from "node:assert/strict";
import { avancarDia, gradeDoMes } from "../module/calc.mjs";

assert.equal(avancarDia("1449-09-14"), "1449-09-15");
assert.equal(avancarDia("1449-09-30"), "1449-10-01");
assert.equal(avancarDia("1449-12-31"), "1450-01-01");
assert.equal(avancarDia("1449-02-28"), "1449-03-01");
assert.equal(avancarDia("1452-02-28"), "1452-02-29"); // bissexto

const dias = gradeDoMes("1449-09-14").filter((d) => d.numero);
assert.equal(dias.length, 30);
assert.deepEqual(dias.filter((d) => d.hoje), [{ numero: 14, hoje: true }]);
// 14/09/1449 cai numa sexta (coluna 5)
assert.equal(gradeDoMes("1449-09-14").findIndex((d) => d.hoje) % 7, 5);

console.log("ok: calendário");
