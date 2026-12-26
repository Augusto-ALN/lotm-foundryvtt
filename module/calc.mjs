/**
 * Regras da planilha, sem nenhuma dependência do Foundry (pode ser testado com Node).
 * Cada função reproduz uma fórmula da planilha "Ficha Aug".
 */

/** =QUOTIENT(Atributo-10, 2) — o QUOTIENT do Excel trunca em direção a zero. */
export function modAtributo(valor) {
  return Math.trunc((Number(valor) - 10) / 2) + 0;
}

/** =IF(Tipo="CORE", SP, SP/2) */
export function rankPericia(tipo, pontos) {
  return tipo === "core" ? pontos : pontos / 2;
}

/**
 * Test Mod da perícia:
 *   =IF(MOD(Rank,1)=0.5, KS+Rank-0.5, KS+Rank)   (+10 na Esquiva)
 * KS (Key Stat Value) = modificador do atributo-chave + bônus manual.
 */
export function modPericia({ modAtr = 0, bonus = 0, base = 0, tipo = "core", pontos = 0 }) {
  const ks = modAtr + bonus;
  return base + ks + Math.floor(rankPericia(tipo, pontos));
}

/**
 * Vontade, a partir da Sanidade e do Level:
 *   =IF(San/11 - QUOTIENT(San,11) > 0.5,
 *       QUOTIENT(San,11) + QUOTIENT(Level,4) + 2,
 *       QUOTIENT(San,11) + QUOTIENT(Level,4) + 1)
 */
export function calcVontade(sanidade, nivel) {
  const q = Math.trunc(sanidade / 11);
  const fracao = sanidade / 11 - q;
  return q + Math.trunc(nivel / 4) + (fracao > 0.5 ? 2 : 1);
}

/** Datas do calendário em ISO (AAAA-MM-DD), sempre em UTC para o fuso não mudar o dia. */
export function avancarDia(iso) {
  const data = new Date(iso);
  data.setUTCDate(data.getUTCDate() + 1);
  return data.toISOString().slice(0, 10);
}

/** Células do mês a partir do domingo; as vazias antes do dia 1 vêm sem número. */
export function gradeDoMes(iso) {
  const data = new Date(iso);
  const hoje = data.getUTCDate();
  data.setUTCDate(1);
  const vazias = data.getUTCDay();
  data.setUTCMonth(data.getUTCMonth() + 1, 0);
  const dias = Array.from({ length: data.getUTCDate() }, (_, i) => ({ numero: i + 1, hoje: i + 1 === hoje }));
  return [...Array(vazias).fill({}), ...dias];
}
