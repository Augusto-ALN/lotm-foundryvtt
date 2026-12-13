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

/** Cria a pasta (e as pastas-pai) no armazenamento de dados, se ainda não existirem. */
async function garantirPasta(pasta) {
  let atual = "";
  for (const parte of pasta.split("/")) {
    const pai = atual;
    atual = pai ? `${pai}/${parte}` : parte;
    let existe = false;
    try {
      const lista = await FilePicker().browse("data", pai);
      existe = lista.dirs.some((d) => d.replace(/\/$/, "") === atual);
    } catch (erro) { existe = false; }
    if (!existe) {
      try { await FilePicker().createDirectory("data", atual); } catch (erro) { /* já existe */ }
    }
  }
}

async function enviar(blob, nome, pasta) {
  await garantirPasta(pasta);
  const arquivo = new File([blob], nome, { type: blob.type || "image/png" });
  const resposta = await FilePicker().upload("data", pasta, arquivo, {}, { notify: false });
  return resposta?.path ?? `${pasta}/${nome}`;
}

async function carregarImagem(caminho) {
  const img = new Image();
  img.src = foundry.utils.getRoute(caminho);
  await img.decode();
  return img;
}

/** Recorta o retrato em círculo (o furo da moldura) e coloca a moldura por cima. */
export async function gerarToken(blob) {
  const { arquivo, tamanho, cx, cy, raio } = AUG.token;
  const [retrato, moldura] = await Promise.all([createImageBitmap(blob), carregarImagem(arquivo)]);
  const tela = document.createElement("canvas");
  tela.width = tela.height = tamanho;
  const ctx = tela.getContext("2d");

  const r = raio + 6; // passa um pouco do furo; a moldura cobre a sobra
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  const escala = Math.max((2 * r) / retrato.width, (2 * r) / retrato.height);
  const w = retrato.width * escala;
  const h = retrato.height * escala;
  ctx.drawImage(retrato, cx - w / 2, cy - h / 2, w, h);
  ctx.restore();
  ctx.drawImage(moldura, 0, 0, tamanho, tamanho);

  return new Promise((resolve) => tela.toBlob(resolve, "image/png"));
}

/** Nome de arquivo do token: leva a hora, para nunca reaproveitar uma textura em cache. */
const nomeToken = (actor) => `${nomeSeguro(actor.name)}_token_${Date.now()}.png`;

/** Aplica o novo token ao protótipo do ator e aos tokens (vinculados) já colocados nas cenas. */
async function aplicarToken(actor, caminhoToken) {
  await actor.update({ "prototypeToken.name": actor.name, "prototypeToken.texture.src": caminhoToken });
  for (const cena of game.scenes) {
    const atualizacoes = cena.tokens
      .filter((tk) => tk.actorId === actor.id && tk.actorLink)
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
 * Define o retrato do ator a partir de uma imagem (ex.: colada com Ctrl+V):
 *  - salva como "<nome da ficha>.<extensão>"
 *  - gera o token "<nome da ficha>_token.png" com a moldura e o usa como token padrão
 */
export async function definirRetrato(actor, imagem) {
  if (!game.user.can("FILES_UPLOAD")) {
    return ui.notifications.warn(t("AUG.Retrato.semPermissao"));
  }
  try {
    const base = nomeSeguro(actor.name);
    const extensao = EXTENSOES[imagem.type] ?? "png";
    const pasta = `worlds/${game.world.id}/personagens`;

    const caminhoRetrato = await enviar(imagem, `${base}.${extensao}`, pasta);
    const caminhoToken = await enviar(await gerarToken(imagem), nomeToken(actor), pasta);

    await actor.update({ img: caminhoRetrato });
    await aplicarToken(actor, caminhoToken);
    ui.notifications.info(t("AUG.Retrato.sucesso", { nome: actor.name }));
  } catch (erro) {
    console.error("Lord of the Mysteries | falha ao definir o retrato", erro);
    ui.notifications.error(t("AUG.Retrato.falha"));
  }
}

/** Retrato escolhido pelo seletor de arquivos: mantém o arquivo e só gera o token. */
export async function gerarTokenDoCaminho(actor, caminho) {
  if (!game.user.can("FILES_UPLOAD")) return;
  try {
    const resposta = await fetch(foundry.utils.getRoute(caminho));
    const imagem = await resposta.blob();
    const pasta = `worlds/${game.world.id}/personagens`;
    const caminhoToken = await enviar(await gerarToken(imagem), nomeToken(actor), pasta);
    await aplicarToken(actor, caminhoToken);
  } catch (erro) {
    console.error("Lord of the Mysteries | falha ao gerar o token", erro);
  }
}

/** Busca uma imagem a partir do endereço colado (<img src="..."> do navegador). */
export async function baixarImagem(url) {
  try {
    const resposta = await fetch(url);
    const blob = await resposta.blob();
    return blob.type.startsWith("image/") ? blob : null;
  } catch (erro) {
    return null;
  }
}
