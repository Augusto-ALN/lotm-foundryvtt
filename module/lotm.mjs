import { AUG } from "./config.mjs";
import { PersonagemData } from "./data/actor.mjs";
import { PericiaData, ArmaData, EquipamentoData, PoderData } from "./data/items.mjs";
import { AugActor } from "./documents/actor.mjs";
import { AugActorSheet } from "./sheets/actor-sheet.mjs";
import { AugItemSheet } from "./sheets/item-sheet.mjs";
import { importarFichas } from "./importar.mjs";
import { abrirPermissoes } from "./permissoes.mjs";
import { garantirPasta } from "./imagens.mjs";
import "./calendario.mjs";

// Só o Mestre pode criar pastas: ele deixa pronta a pasta das imagens dos personagens.
Hooks.once("ready", () => game.user.isGM && garantirPasta());

Hooks.once("init", () => {
  console.log("Lord of the Mysteries | Inicializando o sistema");
  CONFIG.AUG = AUG;

  // Documentos e modelos de dados
  CONFIG.Actor.documentClass = AugActor;
  CONFIG.Actor.dataModels = { personagem: PersonagemData, npc: PersonagemData };
  CONFIG.Item.dataModels = {
    pericia: PericiaData,
    arma: ArmaData,
    equipamento: EquipamentoData,
    poder: PoderData
  };

  // Iniciativa: dado base + perícia "Iniciativa" (ver AugActor#getRollData)
  CONFIG.Combat.initiative = { formula: `${AUG.dado} + @iniciativa`, decimals: 2 };

  // Fichas
  const { DocumentSheetConfig } = foundry.applications.apps;
  DocumentSheetConfig.registerSheet(Actor, "lotm", AugActorSheet, {
    types: ["personagem", "npc"],
    makeDefault: true,
    label: "AUG.Folhas.personagem"
  });
  DocumentSheetConfig.registerSheet(Item, "lotm", AugItemSheet, {
    makeDefault: true,
    label: "AUG.Folhas.item"
  });

  // Mantém a ficha aberta sempre em dia quando itens (perícias, armas...) mudam.
  const redesenhar = (item) => {
    const ator = item.parent;
    if (!(ator instanceof Actor)) return;
    clearTimeout(ator._lotmRedesenho);
    ator._lotmRedesenho = setTimeout(() => ator.sheet?.rendered && ator.sheet.render(), 50);
  };
  Hooks.on("createItem", redesenhar);
  Hooks.on("updateItem", redesenhar);
  Hooks.on("deleteItem", redesenhar);

  // Helper: número com sinal (+3 / -1)
  Handlebars.registerHelper("signed", (n) => {
    const valor = Number(n) || 0;
    return valor >= 0 ? `+${valor}` : `${valor}`;
  });

  // Parciais usadas pelas fichas
  foundry.applications.handlebars.loadTemplates([
    "systems/lotm/templates/partials/texto.hbs"
  ]);
});

/* Botão "Importar ficha" (.xlsx da Ficha Aug ou .json) na aba de Atores. */
Hooks.on("renderActorDirectory", (app, html) => {
  if (!game.user.can("ACTOR_CREATE") || html.querySelector(".lotm-importar")) return;
  const botao = document.createElement("button");
  botao.type = "button";
  botao.className = "lotm-importar";
  botao.innerHTML = `<i class="fa-solid fa-file-import"></i> ${game.i18n.localize("AUG.Importar.botao")}`;
  botao.addEventListener("click", importarFichas);
  html.querySelector(".header-actions")?.append(botao);
});

/* Mestre: "Configurar permissões" no botão direito. As abas da barra lateral (atores, itens, diários,
   cenas, pastas...) já têm a opção no Foundry; aqui ela chega aos jogadores e aos tokens. */
Hooks.on("getUserContextOptions", (app, opcoes) => {
  const personagem = (li) => game.users.get(li.dataset.userId)?.character;
  opcoes.push({
    label: "AUG.Permissoes.personagem",
    icon: "fa-solid fa-user-lock",
    visible: (li) => game.user.isGM && !!personagem(li),
    onClick: (evento, li) => abrirPermissoes(personagem(li))
  });
});

Hooks.on("renderTokenHUD", (hud, html) => {
  const ator = hud.document?.actor;
  if (!game.user.isGM || !ator) return;
  const botao = document.createElement("button");
  botao.type = "button";
  botao.className = "control-icon";
  botao.dataset.tooltip = game.i18n.localize("OWNERSHIP.Configure");
  botao.setAttribute("aria-label", botao.dataset.tooltip);
  botao.innerHTML = `<i class="fa-solid fa-user-lock" inert></i>`;
  botao.addEventListener("click", () => abrirPermissoes(ator));
  html.querySelector(".col.right")?.append(botao);
});
