import { AUG } from "../config.mjs";
import { rolarTeste, atacar, rolarDano, usarPoder } from "../rolls.mjs";
import { abrirDialogoImagem } from "../dialogo-imagem.mjs";
import { abrirPermissoes } from "../permissoes.mjs";

const { HandlebarsApplicationMixin } = foundry.applications.api;
const { ActorSheetV2 } = foundry.applications.sheets;

const ICONES_ABAS = {
  ficha: "fa-solid fa-scroll",
  inventario: "fa-solid fa-suitcase",
  poderes: "fa-solid fa-wand-sparkles",
  background: "fa-solid fa-book-open",
  anotacoes: "fa-solid fa-note-sticky"
};
const CAMINHO = "systems/lotm/templates";
const porOrdem = (a, b) => a.sort - b.sort || a.name.localeCompare(b.name);
const pct = (valor, maximo) =>
  maximo > 0 ? Math.max(0, Math.min(100, Math.round((valor / maximo) * 100))) : 0;

/** Ficha de Personagem / NPC (ApplicationV2). */
export class AugActorSheet extends HandlebarsApplicationMixin(ActorSheetV2) {
  static DEFAULT_OPTIONS = {
    classes: ["lotm", "lotm-actor"],
    position: { width: 1020, height: 840 },
    window: { resizable: true },
    form: { submitOnChange: true },
    actions: {
      editarImagem: AugActorSheet._onEditarImagem,
      rollAtributo: AugActorSheet._onRollAtributo,
      rollVontade: AugActorSheet._onRollVontade,
      rollPericia: AugActorSheet._onRollPericia,
      criarItem: AugActorSheet._onCriarItem,
      editarItem: AugActorSheet._onEditarItem,
      apagarItem: AugActorSheet._onApagarItem,
      atacar: AugActorSheet._onAtacar,
      rolarDano: AugActorSheet._onRolarDano,
      usarPoder: AugActorSheet._onUsarPoder
    }
  };

  static PARTS = {
    cabecalho: { template: `${CAMINHO}/actor/cabecalho.hbs` },
    abas: { template: `${CAMINHO}/actor/abas.hbs` },
    ficha: { template: `${CAMINHO}/actor/aba-ficha.hbs`, scrollable: [""] },
    inventario: { template: `${CAMINHO}/actor/aba-inventario.hbs`, scrollable: [""] },
    poderes: { template: `${CAMINHO}/actor/aba-poderes.hbs`, scrollable: [""] },
    background: { template: `${CAMINHO}/actor/aba-background.hbs`, scrollable: [""] },
    anotacoes: { template: `${CAMINHO}/actor/aba-anotacoes.hbs`, scrollable: [""] }
  };

  static TABS = {
    primary: {
      tabs: [
        { id: "ficha" },
        { id: "inventario" },
        { id: "poderes" },
        { id: "background" },
        { id: "anotacoes" }
      ],
      initial: "ficha",
      labelPrefix: "AUG.Abas"
    }
  };

  /* ------------------------------------------------------------------ */
  /*  Contexto                                                           */
  /* ------------------------------------------------------------------ */

  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const actor = this.actor;
    const system = actor.system;
    const itens = actor.itemTypes;
    const pericias = [...itens.pericia].sort(porOrdem);

    const TextEditor = foundry.applications.ux.TextEditor.implementation;
    const rollData = actor.getRollData();
    const enriquecer = (texto) =>
      TextEditor.enrichHTML(texto ?? "", { secrets: actor.isOwner, relativeTo: actor, rollData });

    Object.assign(context, {
      actor,
      system,
      systemFields: system.schema.fields,
      config: AUG,
      editable: this.isEditable,
      owner: actor.isOwner,
      tabs: this._abas(),

      atributos: AUG.atributos.map((chave) => ({
        key: chave,
        label: game.i18n.localize(AUG.atributosOpcoes[chave]),
        value: system.atributos[chave].value,
        mod: system.atributos[chave].mod
      })),
      vidaPct: pct(system.vida.value, system.vida.max),
      espPct: pct(system.espiritualidade.value, system.espiritualidade.max),

      pericias,
      totalSP: pericias.reduce((total, p) => total + p.system.pontos, 0),
      armas: [...itens.arma].sort(porOrdem),
      equipamentos: [...itens.equipamento].sort(porOrdem),
      poderesItens: [...itens.poder].sort(porOrdem),

      enriched: {
        propriedades: await enriquecer(system.propriedades),
        inventario: await enriquecer(system.inventario),
        background: await enriquecer(system.background),
        poderes: await enriquecer(system.poderes),
        anotacoes: await enriquecer(system.anotacoes),
        lixeira: await enriquecer(system.lixeira),
        receitas: await enriquecer(system.receitas)
      }
    });
    return context;
  }

  _abas() {
    const abas = this._prepareTabs("primary");
    for (const [id, aba] of Object.entries(abas)) aba.icon = ICONES_ABAS[id];
    return abas;
  }

  async _preparePartContext(partId, context, options) {
    const ctx = { ...(await super._preparePartContext(partId, context, options)) };
    if (ctx.tabs?.[partId]) ctx.tab = ctx.tabs[partId];
    return ctx;
  }

  /* ------------------------------------------------------------------ */
  /*  Renderização                                                       */
  /* ------------------------------------------------------------------ */

  async _onFirstRender(context, options) {
    await super._onFirstRender(context, options);
    // Mestre: botão direito numa perícia, arma, equipamento ou poder -> permissões daquele item.
    this._createContextMenu(() => [{
      label: "OWNERSHIP.Configure",
      icon: "fa-solid fa-user-lock",
      visible: () => game.user.isGM,
      onClick: (evento, linha) => abrirPermissoes(this.actor.items.get(linha.dataset.itemId))
    }], "[data-item-id]", { fixed: true, hookName: "getLotmItemContextOptions", parentClassHooks: false });
  }

  _onRender(context, options) {
    super._onRender(context, options);
    // Campos de itens editados direto na tabela (não pertencem ao formulário do ator).
    for (const campo of this.element.querySelectorAll("[data-item-field]")) {
      campo.addEventListener("change", (evento) => this._onCampoItem(evento));
    }
  }

  async _onCampoItem(evento) {
    evento.stopPropagation();
    const campo = evento.currentTarget;
    const linha = campo.closest("[data-item-id]");
    const item = this.actor.items.get(linha?.dataset.itemId);
    if (!item) return;
    const valor = campo.type === "number" ? Number(campo.value) || 0 : campo.value;
    await item.update({ [campo.dataset.itemField]: valor });
  }

  /* ------------------------------------------------------------------ */
  /*  Ações (data-action)                                                */
  /* ------------------------------------------------------------------ */

  static _itemDe(sheet, alvo) {
    const id = alvo.closest("[data-item-id]")?.dataset.itemId;
    return sheet.actor.items.get(id);
  }

  static async _onEditarImagem() {
    return abrirDialogoImagem(this.document);
  }

  static async _onRollAtributo(evento, alvo) {
    const chave = alvo.dataset.atributo;
    return rolarTeste(this.actor, {
      rotulo: game.i18n.localize(AUG.atributosOpcoes[chave]),
      mod: this.actor.system.atributos[chave].mod
    });
  }

  static async _onRollVontade() {
    return rolarTeste(this.actor, {
      rotulo: game.i18n.localize("AUG.Vontade"),
      mod: this.actor.system.vontade
    });
  }

  static async _onRollPericia(evento, alvo) {
    const item = AugActorSheet._itemDe(this, alvo);
    if (!item) return;
    return rolarTeste(this.actor, {
      rotulo: item.name,
      mod: item.system.mod,
      extra: game.i18n.localize(AUG.atributosOpcoes[item.system.atributo])
    });
  }

  static async _onCriarItem(evento, alvo) {
    const tipo = alvo.dataset.type;
    const sort = Math.max(0, ...this.actor.itemTypes[tipo].map((i) => i.sort)) + 100;
    const [doc] = await this.actor.createEmbeddedDocuments("Item", [
      { name: game.i18n.localize(`AUG.Itens.novo.${tipo}`), type: tipo, sort }
    ]);
    doc?.sheet.render({ force: true });
  }

  static async _onEditarItem(evento, alvo) {
    AugActorSheet._itemDe(this, alvo)?.sheet.render({ force: true });
  }

  static async _onApagarItem(evento, alvo) {
    const item = AugActorSheet._itemDe(this, alvo);
    if (!item) return;
    const confirmou = await foundry.applications.api.DialogV2.confirm({
      window: { title: game.i18n.localize("AUG.Apagar.titulo") },
      content: `<p>${game.i18n.format("AUG.Apagar.confirma", { nome: Handlebars.escapeExpression(item.name) })}</p>`,
      rejectClose: false,
      modal: true
    });
    if (confirmou) await item.delete();
  }

  static async _onAtacar(evento, alvo) {
    const arma = AugActorSheet._itemDe(this, alvo);
    if (arma) return atacar(this.actor, arma);
  }

  static async _onRolarDano(evento, alvo) {
    const arma = AugActorSheet._itemDe(this, alvo);
    if (arma) return rolarDano(this.actor, arma);
  }

  static async _onUsarPoder(evento, alvo) {
    const poder = AugActorSheet._itemDe(this, alvo);
    if (poder) return usarPoder(this.actor, poder);
  }
}
