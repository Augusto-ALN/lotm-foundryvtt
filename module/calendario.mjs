import { avancarDia, gradeDoMes } from "./calc.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

const dataAtual = () => game.settings.get("lotm", "data");
const formatar = (iso, opcoes) => new Date(iso).toLocaleDateString("pt-BR", { timeZone: "UTC", ...opcoes });

class Calendario extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "lotm-calendario",
    classes: ["lotm", "lotm-calendario"],
    window: { title: "AUG.Calendario.titulo", icon: "fa-solid fa-calendar-days" },
    position: { width: 380 },
    actions: {
      avancar: () => game.settings.set("lotm", "data", avancarDia(dataAtual())),
      definir() {
        const { value } = this.element.querySelector("input[type=date]");
        if (value) game.settings.set("lotm", "data", value);
      }
    }
  };

  static PARTS = { calendario: { template: "systems/lotm/templates/calendario.hbs" } };

  async _prepareContext() {
    const data = dataAtual();
    return {
      data,
      extenso: formatar(data, { dateStyle: "full" }),
      mes: formatar(data, { month: "long" }),
      ano: formatar(data, { year: "numeric" }),
      semana: ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"],
      dias: gradeDoMes(data),
      mestre: game.user.isGM
    };
  }
}

const calendario = new Calendario();

/* Botão com a data atual, sempre visível acima da lista de jogadores. */
function mostrarData() {
  let botao = document.getElementById("lotm-data");
  if (!botao) {
    botao = document.createElement("button");
    botao.type = "button";
    botao.id = "lotm-data";
    botao.dataset.tooltip = game.i18n.localize("AUG.Calendario.abrir");
    botao.addEventListener("click", () => calendario.render({ force: true }));
    document.getElementById("players")?.before(botao);
  }
  botao.innerHTML = `<i class="fa-solid fa-calendar-days" inert></i> ${formatar(dataAtual(), { dateStyle: "long" })}`;
}

Hooks.once("init", () => game.settings.register("lotm", "data", {
  scope: "world",
  config: false,
  type: String,
  default: "1449-09-14",
  onChange: () => {
    mostrarData();
    if (calendario.rendered) calendario.render();
  }
}));

Hooks.on("renderPlayers", mostrarData);
