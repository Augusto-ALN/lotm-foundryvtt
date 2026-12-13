import { AUG } from "../config.mjs";

const { HandlebarsApplicationMixin } = foundry.applications.api;
const { ItemSheetV2 } = foundry.applications.sheets;

/** Ficha de Item (perícia, arma, equipamento e poder). */
export class AugItemSheet extends HandlebarsApplicationMixin(ItemSheetV2) {
  static DEFAULT_OPTIONS = {
    classes: ["lotm", "lotm-item"],
    position: { width: 540, height: 560 },
    window: { resizable: true },
    form: { submitOnChange: true },
    actions: { editarImagem: AugItemSheet._onEditarImagem }
  };

  static PARTS = {
    corpo: { template: "systems/lotm/templates/item/item-sheet.hbs", scrollable: [""] }
  };

  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const item = this.item;
    const TextEditor = foundry.applications.ux.TextEditor.implementation;

    // Perícias do dono, para escolher a perícia de ataque de uma arma.
    const periciasDoDono = {};
    for (const p of item.actor?.itemTypes.pericia ?? []) periciasDoDono[p.name] = p.name;

    Object.assign(context, {
      item,
      system: item.system,
      systemFields: item.system.schema.fields,
      config: AUG,
      editable: this.isEditable,
      ehPericia: item.type === "pericia",
      ehArma: item.type === "arma",
      ehEquipamento: item.type === "equipamento",
      ehPoder: item.type === "poder",
      periciasDoDono,
      temPericiasDoDono: Object.keys(periciasDoDono).length > 0,
      descricaoEnriquecida: await TextEditor.enrichHTML(item.system.descricao ?? "", {
        secrets: item.isOwner,
        relativeTo: item
      })
    });
    return context;
  }

  static async _onEditarImagem(evento, alvo) {
    const atributo = alvo.dataset.edit ?? "img";
    const atual = foundry.utils.getProperty(this.document._source, atributo);
    const seletor = new foundry.applications.apps.FilePicker.implementation({
      type: "image",
      current: atual,
      callback: (caminho) => this.document.update({ [atributo]: caminho })
    });
    return seletor.browse();
  }
}
