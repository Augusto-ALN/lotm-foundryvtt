import { AUG } from "./config.mjs";
import { PersonagemData } from "./data/actor.mjs";
import { PericiaData, ArmaData, EquipamentoData, PoderData } from "./data/items.mjs";
import { AugActor } from "./documents/actor.mjs";
import { AugActorSheet } from "./sheets/actor-sheet.mjs";
import { AugItemSheet } from "./sheets/item-sheet.mjs";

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
