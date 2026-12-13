import { AUG } from "./config.mjs";

const t = (chave, dados) => (dados ? game.i18n.format(chave, dados) : game.i18n.localize(chave));
const FilePicker = () => foundry.applications.apps.FilePicker.implementation;

const EXTENSOES = {
  "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp",
  "image/gif": "gif", "image/avif": "avif", "image/bmp": "bmp"
};

/** Nome de arquivo seguro: tira caracteres proibidos e troca espaços por "_". */
export const nomeSeguro = (nome) =>
  String(nome ?? "").trim().replace(/[\\/:*?"<>|]+/g, "").replace(/\s+/g, "_") || "personagem";

const pastaPersonagens = () => `worlds/${game.world.id}/personagens`;

async function existe(pasta) {
  try {
    await FilePicker().browse("data", pasta);
    return true;
  } catch {
    return false;
  }
}

/**
 * Pasta de envio. Só o Mestre pode criar pastas no Foundry: ele cria "personagens" ao abrir o mundo;
 * se ela ainda não existir quando um jogador enviar, o arquivo vai para a pasta do mundo.
 */
export async function garantirPasta() {
  const pasta = pastaPersonagens();
  if (await existe(pasta)) return pasta;
  if (game.user.isGM) {
    try {
      await FilePicker().createDirectory("data", pasta);
      return pasta;
    } catch (erro) {
      if (await existe(pasta)) return pasta;
    }
  }
  return `worlds/${game.world.id}`;
}

async function enviar(blob, nome) {
  const pasta = await garantirPasta();
  const arquivo = new File([blob], nome, { type: blob.type || "image/png" });
  const resposta = await FilePicker().upload("data", pasta, arquivo, {}, { notify: false });
  if (!resposta?.path) throw new Error(resposta?.message || `Falha ao enviar ${nome}`);
  return resposta.path;
}

let moldura = null;
/** Imagem da moldura (carregada uma vez). */
export function carregarMoldura() {
  moldura ??= (async () => {
    const img = new Image();
    img.src = foundry.utils.getRoute(AUG.token.arquivo);
    await img.decode();
    return img;
  })();
  moldura.catch(() => { moldura = null; });
  return moldura;
}

/**
 * Desenha o token: retrato recortado no furo da moldura e a moldura por cima.
 * ajuste = { zoom (1 = preencher o furo), x, y (deslocamento em pixels do token) }.
 */
export function desenharToken(ctx, retrato, imgMoldura, { zoom = 1, x = 0, y = 0 } = {}) {
  const { tamanho, cx, cy, raio } = AUG.token;
  ctx.clearRect(0, 0, tamanho, tamanho);
  if (retrato) {
    const r = raio + 6; // passa um pouco do furo; a moldura cobre a sobra
    const escala = Math.max((2 * r) / retrato.width, (2 * r) / retrato.height) * zoom;
    const w = retrato.width * escala;
    const h = retrato.height * escala;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(retrato, cx - w / 2 + x, cy - h / 2 + y, w, h);
    ctx.restore();
  }
  ctx.drawImage(imgMoldura, 0, 0, tamanho, tamanho);
}

/** Gera o PNG do token a partir da imagem do personagem. */
export async function gerarToken(blob, ajuste) {
  const [retrato, imgMoldura] = await Promise.all([createImageBitmap(blob), carregarMoldura()]);
  const tela = document.createElement("canvas");
  tela.width = tela.height = AUG.token.tamanho;
  desenharToken(tela.getContext("2d"), retrato, imgMoldura, ajuste);
  retrato.close();
  return new Promise((resolve) => tela.toBlob(resolve, "image/png"));
}

/** Nome de arquivo com a hora, para nunca reaproveitar uma imagem em cache. */
const nomeArquivo = (actor, sufixo, extensao) => `${nomeSeguro(actor.name)}${sufixo}_${Date.now()}.${extensao}`;

/** Aplica o novo token ao protótipo do ator e aos tokens (vinculados) já colocados nas cenas. */
async function aplicarToken(actor, caminhoToken) {
  await actor.update({ "prototypeToken.name": actor.name, "prototypeToken.texture.src": caminhoToken });
  for (const cena of game.scenes) {
    const atualizacoes = cena.tokens
      .filter((tk) => tk.actorId === actor.id && tk.actorLink && tk.canUserModify(game.user, "update"))
      .map((tk) => ({ _id: tk.id, "texture.src": caminhoToken }));
    if (!atualizacoes.length) continue;
    try {
      await cena.updateEmbeddedDocuments("Token", atualizacoes);
    } catch (erro) {
      console.warn("Lord of the Mysteries | sem permissão para atualizar tokens da cena", cena.name, erro);
    }
  }
}

/**
 * Define o retrato e o token do ator.
 * @param {Actor} actor
 * @param {Blob} imagem       imagem do personagem
 * @param {object} ajuste     posição/zoom do retrato dentro do token
 * @param {string|null} caminho  arquivo já existente (escolhido no seletor): não é enviado de novo
 */
export async function definirRetrato(actor, imagem, ajuste, caminho = null) {
  if (!game.user.can("FILES_UPLOAD")) return ui.notifications.warn(t("AUG.Retrato.semPermissao"));
  try {
    const caminhoRetrato = caminho ?? await enviar(imagem, nomeArquivo(actor, "", EXTENSOES[imagem.type] ?? "png"));
    const caminhoToken = await enviar(await gerarToken(imagem, ajuste), nomeArquivo(actor, "_token", "png"));
    await actor.update({ img: caminhoRetrato });
    await aplicarToken(actor, caminhoToken);
    ui.notifications.info(t("AUG.Retrato.sucesso", { nome: actor.name }));
  } catch (erro) {
    console.error("Lord of the Mysteries | falha ao definir o retrato", erro);
    ui.notifications.error(t("AUG.Retrato.falha"));
  }
}

/** Busca uma imagem a partir de um endereço (colado do navegador ou escolhido no seletor). */
export async function baixarImagem(url) {
  try {
    const resposta = await fetch(url);
    const blob = await resposta.blob();
    return blob.type.startsWith("image/") ? blob : null;
  } catch (erro) {
    return null;
  }
}
