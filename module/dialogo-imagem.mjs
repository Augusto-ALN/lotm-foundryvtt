import { definirRetrato, gerarTokenDoCaminho, baixarImagem } from "./imagens.mjs";

const t = (chave, dados) => (dados ? game.i18n.format(chave, dados) : game.i18n.localize(chave));

/**
 * Janela para trocar a imagem do personagem.
 * Só aqui dá para colar (Ctrl+V), arrastar ou escolher um arquivo do computador.
 */
export async function abrirDialogoImagem(actor) {
  const DialogV2 = foundry.applications.api.DialogV2;
  let imagem = null;   // imagem colada/arrastada (Blob)
  let caminho = null;  // imagem escolhida no seletor de arquivos do Foundry
  let urlPrevia = null;
  let aoColar = null;

  const conteudo = `
    <div class="lotm-colar">
      <div class="zona" tabindex="0">
        <img class="previa" alt="" hidden>
        <div class="instrucao">
          <i class="fa-solid fa-paste"></i>
          <p>${t("AUG.Retrato.zona")}</p>
          <small>${t("AUG.Retrato.arrastar")}</small>
        </div>
      </div>
      <div class="ou">${t("AUG.Retrato.ou")}</div>
      <button type="button" class="escolher"><i class="fa-solid fa-folder-open"></i> ${t("AUG.Retrato.escolher")}</button>
    </div>`;

  const resultado = await DialogV2.wait({
    window: { title: t("AUG.Retrato.titulo"), icon: "fa-solid fa-image" },
    classes: ["lotm-dialogo"],
    position: { width: 420 },
    content: conteudo,
    rejectClose: false,
    buttons: [
      { action: "aplicar", label: t("AUG.Retrato.aplicar"), icon: "fa-solid fa-check", default: true, callback: () => "aplicar" },
      { action: "cancelar", label: t("AUG.Retrato.cancelar"), icon: "fa-solid fa-xmark", callback: () => "cancelar" }
    ],
    render: (evento, dialogo) => {
      const raiz = dialogo.element;
      const zona = raiz.querySelector(".zona");
      const previa = raiz.querySelector(".previa");
      const instrucao = raiz.querySelector(".instrucao");
      const botaoAplicar = raiz.querySelector('button[data-action="aplicar"]');
      botaoAplicar.disabled = true;

      const mostrar = (src) => {
        previa.src = src;
        previa.hidden = false;
        instrucao.hidden = true;
        botaoAplicar.disabled = false;
      };

      const usar = (blob) => {
        if (!blob?.type?.startsWith("image/")) return ui.notifications.warn(t("AUG.Retrato.falha"));
        imagem = blob;
        caminho = null;
        if (urlPrevia) URL.revokeObjectURL(urlPrevia);
        urlPrevia = URL.createObjectURL(blob);
        mostrar(urlPrevia);
      };

      const usarCaminho = (escolhido) => {
        caminho = escolhido;
        imagem = null;
        mostrar(foundry.utils.getRoute(escolhido));
      };

      // Ctrl+V: lido de forma síncrona (a área de transferência some depois do evento).
      aoColar = (evento2) => {
        const dados = evento2.clipboardData;
        const item = [...(dados?.items ?? [])].find((i) => i.kind === "file" && i.type.startsWith("image/"));
        const arquivo = item?.getAsFile() ?? null;
        const html = dados?.getData("text/html") ?? "";
        const url = html.match(/<img[^>]+src=["']([^"']+)["']/i)?.[1] ?? null;
        if (!arquivo && !url) return;
        evento2.preventDefault();
        if (arquivo) usar(arquivo);
        else baixarImagem(url).then((blob) => (blob ? usar(blob) : ui.notifications.warn(t("AUG.Retrato.falha"))));
      };
      document.addEventListener("paste", aoColar);

      // Seletor de arquivos do próprio Foundry: navega pelas pastas e permite enviar imagens.
      raiz.querySelector(".escolher").addEventListener("click", () => {
        new foundry.applications.apps.FilePicker.implementation({
          type: "image",
          current: actor.img,
          callback: usarCaminho
        }).browse();
      });

      zona.addEventListener("dragover", (e) => { e.preventDefault(); zona.classList.add("sobre"); });
      zona.addEventListener("dragleave", () => zona.classList.remove("sobre"));
      zona.addEventListener("drop", (e) => {
        e.preventDefault();
        zona.classList.remove("sobre");
        const arquivo = e.dataTransfer?.files?.[0];
        if (arquivo) usar(arquivo);
      });

      zona.focus();
    }
  });

  if (aoColar) document.removeEventListener("paste", aoColar);
  if (urlPrevia) URL.revokeObjectURL(urlPrevia);
  if (resultado !== "aplicar") return;
  if (imagem) return definirRetrato(actor, imagem);
  if (caminho) {
    await actor.update({ img: caminho });
    await gerarTokenDoCaminho(actor, caminho);
    ui.notifications.info(t("AUG.Retrato.sucesso", { nome: actor.name }));
  }
}
