/**
 * Importa uma ficha "Ficha Aug" (.xlsx) ou um JSON de ator direto no Foundry.
 * O .xlsx é lido no navegador: é um zip de XMLs, aberto com DecompressionStream (sem bibliotecas).
 */

const ATRIBUTOS = { FOR: "for", DES: "des", CON: "con", INT: "int", SAB: "sab", CAR: "car" };
const LINHA_PRIMEIRA_PERICIA = 10;
const LINHA_ULTIMA_PERICIA = 49;
const ACENTOS = { "C (Mistico)": "C (Místico)", "C (Politico)": "C (Político)" };

/* ------------------------------------------------------------------ */
/*  Leitura do .xlsx                                                   */
/* ------------------------------------------------------------------ */

/** Lê os arquivos XML de um zip: { caminho: texto }. */
async function lerZip(buffer) {
  const dados = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  let fim = buffer.byteLength - 22;
  while (fim >= 0 && dados.getUint32(fim, true) !== 0x06054b50) fim--;
  if (fim < 0) throw new Error("O arquivo não é um .xlsx válido.");
  const total = dados.getUint16(fim + 10, true);
  let p = dados.getUint32(fim + 16, true);
  const arquivos = {};
  const texto = new TextDecoder();
  for (let i = 0; i < total; i++) {
    const metodo = dados.getUint16(p + 10, true);
    const tamanho = dados.getUint32(p + 20, true);
    const nomeLen = dados.getUint16(p + 28, true);
    const extraLen = dados.getUint16(p + 30, true);
    const comentarioLen = dados.getUint16(p + 32, true);
    const local = dados.getUint32(p + 42, true);
    const nome = texto.decode(bytes.subarray(p + 46, p + 46 + nomeLen));
    p += 46 + nomeLen + extraLen + comentarioLen;
    if (!nome.endsWith(".xml") && !nome.endsWith(".rels")) continue;
    const inicio = local + 30 + dados.getUint16(local + 26, true) + dados.getUint16(local + 28, true);
    const comprimido = bytes.subarray(inicio, inicio + tamanho);
    if (metodo === 0) arquivos[nome] = texto.decode(comprimido);
    else if (metodo === 8) {
      const fluxo = new Blob([comprimido]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
      arquivos[nome] = await new Response(fluxo).text();
    }
  }
  return arquivos;
}

const desescapar = (s) => s
  .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&apos;/g, "'")
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
  .replace(/&amp;/g, "&")
  .replace(/_x([0-9A-F]{4})_/g, (_, h) => String.fromCharCode(parseInt(h, 16)))
  .replace(/\r\n?/g, "\n");

/** Junta os <t> de um trecho XML (strings com formatação vêm em vários pedaços). */
const textoDe = (xml) => [...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map((m) => desescapar(m[1])).join("");

const colunaParaNumero = (letras) => [...letras].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0);

/** Primeira aba do .xlsx: valor(linha, coluna), formula(linha, coluna) e celula("B3"). */
export async function lerPlanilha(buffer) {
  const arquivos = await lerZip(buffer);
  const pasta = arquivos["xl/workbook.xml"];
  const rels = arquivos["xl/_rels/workbook.xml.rels"];
  if (!pasta || !rels) throw new Error("O arquivo não é um .xlsx válido.");

  const rid = pasta.match(/<sheet\b[^>]*\br:id="([^"]+)"/)?.[1];
  const alvo = [...rels.matchAll(/<Relationship\b[^>]*>/g)].map((m) => m[0])
    .find((r) => r.includes(`Id="${rid}"`))?.match(/Target="([^"]+)"/)?.[1];
  const folha = alvo && arquivos[alvo.startsWith("/") ? alvo.slice(1) : `xl/${alvo}`];
  if (!folha) throw new Error("Não achei a primeira aba da planilha.");

  const compartilhadas = [...(arquivos["xl/sharedStrings.xml"] ?? "").matchAll(/<si>([\s\S]*?)<\/si>/g)]
    .map((m) => textoDe(m[1]));

  const valores = new Map();
  const formulas = new Map();
  for (const m of folha.matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
    const atributos = m[1];
    const dentro = m[2] ?? "";
    const ref = atributos.match(/\br="([A-Z]+)(\d+)"/);
    if (!ref) continue;
    const chave = `${ref[2]}:${colunaParaNumero(ref[1])}`;
    const tipo = atributos.match(/\bt="([^"]+)"/)?.[1];
    const f = dentro.match(/<f\b[^>]*?(?:\/>|>([\s\S]*?)<\/f>)/);
    if (f) formulas.set(chave, `=${desescapar(f[1] ?? "")}`);
    const v = dentro.match(/<v>([\s\S]*?)<\/v>/)?.[1];
    let valor = null;
    if (tipo === "s") valor = compartilhadas[Number(v)] ?? null;
    else if (tipo === "inlineStr") valor = textoDe(dentro);
    else if (tipo === "str" || tipo === "e") valor = v === undefined ? null : desescapar(v);
    else if (tipo === "b") valor = v === "1";
    else if (v !== undefined) valor = Number(v);
    valores.set(chave, valor);
  }

  const valor = (linha, coluna) => valores.get(`${linha}:${coluna}`) ?? null;
  return {
    valor,
    formula: (linha, coluna) => formulas.get(`${linha}:${coluna}`) ?? null,
    celula: (ref) => {
      const [, letras, linha] = ref.match(/^([A-Z]+)(\d+)$/);
      return valor(Number(linha), colunaParaNumero(letras));
    }
  };
}

/* ------------------------------------------------------------------ */
/*  Planilha -> dados do ator                                          */
/* ------------------------------------------------------------------ */

const modAtributo = (valor) => Math.trunc((valor - 10) / 2);

function inteiro(valor, padrao = 0) {
  const n = typeof valor === "number" ? valor : Number.parseFloat(valor);
  return Number.isFinite(n) ? Math.round(n) : padrao;
}

const textoCelula = (valor) => (valor === null || valor === undefined ? "" : String(valor).trim());

const escaparHtml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;").replace(/'/g, "&#x27;");

/** Texto simples (com quebras de linha) -> HTML com parágrafos. */
function paraHtml(valor) {
  const texto = textoCelula(valor);
  if (!texto) return "";
  return texto.split(/\n\s*\n/).map((p) => `<p>${escaparHtml(p).replace(/\n/g, "<br>")}</p>`).join("");
}

/** Converte a planilha "Ficha Aug" nos dados de um ator do tipo personagem. */
export function converterPlanilha({ valor, formula, celula }) {
  const atributos = {};
  for (const [linha, sigla] of [[7, "FOR"], [9, "DES"], [11, "CON"], [13, "INT"], [15, "SAB"], [17, "CAR"]]) {
    atributos[ATRIBUTOS[sigla]] = { value: inteiro(valor(linha, 2), 10) };
  }
  const mods = Object.fromEntries(Object.entries(atributos).map(([k, a]) => [k, modAtributo(a.value)]));

  const pericias = [];
  for (let linha = LINHA_PRIMEIRA_PERICIA; linha <= LINHA_ULTIMA_PERICIA; linha++) {
    let nome = textoCelula(valor(linha, 5));
    if (!nome) continue;
    nome = nome.replace(/\s+/g, " ");
    nome = ACENTOS[nome] ?? nome;
    const chave = ATRIBUTOS[textoCelula(valor(linha, 8)).toUpperCase()] ?? "nenhum";
    const modAtr = mods[chave] ?? 0;

    // KS Value: fórmula = só o atributo; número digitado = atributo + bônus manual
    const bonus = formula(linha, 9) ? 0 : inteiro(valor(linha, 9)) - modAtr;
    const tipo = textoCelula(valor(linha, 11)).toUpperCase() === "CORE" ? "core" : "secundaria";
    // Esquiva: a fórmula soma um 10 literal ("...,10+I32+M32"); "I10+M10" não conta
    const base = /(?<![A-Za-z0-9])10\+/.test((formula(linha, 15) ?? "").replace(/ /g, "")) ? 10 : 0;

    pericias.push({
      name: nome,
      type: "pericia",
      sort: pericias.length * 100 + 100,
      system: { atributo: chave, tipo, pontos: inteiro(valor(linha, 12)), bonus, base, descricao: "" }
    });
  }

  return {
    name: textoCelula(celula("B3")) || "Personagem",
    type: "personagem",
    system: {
      profissao: textoCelula(celula("F3")),
      idade: inteiro(celula("B5")),
      nivel: Math.max(1, inteiro(celula("S4"), 1)),
      inspiracao: inteiro(celula("F5")),
      vida: { value: inteiro(celula("K4")), max: inteiro(celula("L4")) },
      espiritualidade: { value: inteiro(celula("O4")), max: inteiro(celula("P4")) },
      sanidade: inteiro(celula("Q8")),
      atributos,
      status: textoCelula(celula("Q12")),
      idiomas: textoCelula(celula("Q17")),
      carteira: { libras: inteiro(celula("B23")), xelins: inteiro(celula("B25")), cents: inteiro(celula("B27")) },
      propriedades: paraHtml(celula("A31")),
      inventario: paraHtml(celula("Q22")),
      background: paraHtml(celula("A54")),
      poderes: paraHtml(celula("E54")),
      anotacoes: paraHtml(celula("E83")),
      lixeira: paraHtml(celula("R83")),
      receitas: paraHtml(celula("E110"))
    },
    items: pericias
  };
}

/* ------------------------------------------------------------------ */
/*  Interface no Foundry                                               */
/* ------------------------------------------------------------------ */

/** Lê um arquivo (.xlsx da Ficha Aug ou .json de ator) e devolve os dados do ator. */
export async function dadosDoArquivo(arquivo) {
  if (/\.xlsx$/i.test(arquivo.name)) return converterPlanilha(await lerPlanilha(await arquivo.arrayBuffer()));
  const dados = JSON.parse(await arquivo.text());
  if (!dados?.name || !dados?.type) throw new Error("O JSON não é de um ator (faltam name e type).");
  delete dados._id;
  return dados;
}

/** Abre o seletor de arquivos e cria um ator para cada ficha escolhida. */
export function importarFichas() {
  const entrada = document.createElement("input");
  entrada.type = "file";
  entrada.accept = ".xlsx,.json";
  entrada.multiple = true;
  entrada.addEventListener("change", async () => {
    for (const arquivo of entrada.files) {
      try {
        const ator = await Actor.implementation.create(await dadosDoArquivo(arquivo));
        ui.notifications.info(game.i18n.format("AUG.Importar.sucesso", { nome: ator.name }));
        ator.sheet.render({ force: true });
      } catch (erro) {
        console.error("Lord of the Mysteries | falha ao importar", arquivo.name, erro);
        ui.notifications.error(game.i18n.format("AUG.Importar.falha", { arquivo: arquivo.name, erro: erro.message }));
      }
    }
  });
  entrada.click();
}
