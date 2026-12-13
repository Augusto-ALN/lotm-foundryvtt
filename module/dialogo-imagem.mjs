import { AUG } from "./config.mjs";
import { definirRetrato, baixarImagem, carregarMoldura, desenharToken } from "./imagens.mjs";

const t = (chave, dados) => (dados ? game.i18n.format(chave, dados) : game.i18n.localize(chave));

/**
 * Janela para trocar a imagem do personagem.
 * Cola (Ctrl+V), arrasta ou escolhe um arquivo; a prévia mostra o token com a moldura e
 * permite arrastar a imagem e dar zoom para ajustar o rosto dentro do círculo.
 */
export async function abrirDialogoImagem(actor) {
  const DialogV2 = foundry.applications.api.DialogV2;
  const moldura = await carregarMoldura();
  const estado = { imagem: null, caminho: null, retrato: null, ajuste: { zoom: 1, x: 0, y: 0 } };
  let aoColar = null;

  const conteudo = `
    <div class="lotm-colar">
      <div class="zona" tabindex="0" data-tooltip="${t("AUG.Retrato.ajuste")}">
        <div class="instrucao">
          <i class="fa-solid fa-paste"></i>
          <p>${t("AUG.Retrato.zona")}</p>
          <small>${t("AUG.Retrato.arrastar")}</small>
        </div>
      </div>
      <div class="ajuste">
        <i class="fa-solid fa-magnifying-glass-minus"></i>
        <input type="range" class="zoom" min="0.5" max="4" step="0.01" value="1" disabled aria-label="${t("AUG.Retrato.zoom")}">
        <i class="fa-solid fa-magnifying-glass-plus"></i>
        <button type="button" class="restaurar icon fa-solid fa-arrows-rotate" disabled
                data-tooltip="${t("AUG.Retrato.restaurar")}" aria-label="${t("AUG.Retrato.restaurar")}"></button>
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
      const instrucao = raiz.querySelector(".instrucao");
      const zoom = raiz.querySelector(".zoom");
      const restaurar = raiz.querySelector(".restaurar");
      const botaoAplicar = raiz.querySelector('button[data-action="aplicar"]');
      botaoAplicar.disabled = true;

      // O Foundry remove <canvas> do conteúdo das janelas; a prévia é criada aqui.
      const tela = document.createElement("canvas");
      tela.className = "previa";
      tela.width = tela.height = AUG.token.tamanho;
      zona.prepend(tela);
      const ctx = tela.getContext("2d");
      const desenhar = () => desenharToken(ctx, estado.retrato, moldura, estado.ajuste);
      desenhar();

      const zerarAjuste = () => {
        estado.ajuste = { zoom: 1, x: 0, y: 0 };
        zoom.value = 1;
        desenhar();
      };

      const usar = async (blob, caminho = null) => {
        if (!blob?.type?.startsWith("image/")) return ui.notifications.warn(t("AUG.Retrato.falha"));
        let retrato;
        try { retrato = await createImageBitmap(blob); } catch { return ui.notifications.warn(t("AUG.Retrato.falha")); }
        estado.retrato?.close();
        Object.assign(estado, { imagem: blob, caminho, retrato });
        instrucao.hidden = true;
        zona.classList.add("com-imagem");
        zoom.disabled = restaurar.disabled = botaoAplicar.disabled = false;
        zerarAjuste();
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

      // Seletor de arquivos do próprio Foundry: o arquivo escolhido continua onde está.
      raiz.querySelector(".escolher").addEventListener("click", () => {
        new foundry.applications.apps.FilePicker.implementation({
          type: "image",
          current: actor.img,
          callback: async (caminho) => {
            const blob = await baixarImagem(foundry.utils.getRoute(caminho));
            if (blob) usar(blob, caminho);
            else ui.notifications.warn(t("AUG.Retrato.falha"));
          }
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

      // Ajuste: zoom (barra ou roda do mouse) e arrastar a imagem dentro do círculo.
      zoom.addEventListener("input", () => { estado.ajuste.zoom = Number(zoom.value); desenhar(); });
      restaurar.addEventListener("click", zerarAjuste);
      zona.addEventListener("wheel", (e) => {
        if (!estado.retrato) return;
        e.preventDefault();
        estado.ajuste.zoom = Math.clamp(estado.ajuste.zoom * Math.exp(-e.deltaY * 0.0015), Number(zoom.min), Number(zoom.max));
        zoom.value = estado.ajuste.zoom;
        desenhar();
      }, { passive: false });
      let arrasto = null;
      tela.addEventListener("pointerdown", (e) => {
        if (!estado.retrato || e.button !== 0) return;
        tela.setPointerCapture(e.pointerId);
        arrasto = { px: e.clientX, py: e.clientY, x: estado.ajuste.x, y: estado.ajuste.y, escala: tela.width / tela.clientWidth };
      });
      tela.addEventListener("pointermove", (e) => {
        if (!arrasto) return;
        estado.ajuste.x = arrasto.x + (e.clientX - arrasto.px) * arrasto.escala;
        estado.ajuste.y = arrasto.y + (e.clientY - arrasto.py) * arrasto.escala;
        desenhar();
      });
      const soltar = () => { arrasto = null; };
      tela.addEventListener("pointerup", soltar);
      tela.addEventListener("pointercancel", soltar);

      zona.focus();
    }
  });

  if (aoColar) document.removeEventListener("paste", aoColar);
  estado.retrato?.close();
  if (resultado !== "aplicar" || !estado.imagem) return;
  return definirRetrato(actor, estado.imagem, estado.ajuste, estado.caminho);
}
