import { AUG } from "../config.mjs";

export class AugActor extends Actor {
  /** Configura o token padrão (barras de Vida e Espiritualidade). */
  async _preCreate(data, options, user) {
    const permitido = await super._preCreate(data, options, user);
    if (permitido === false) return false;
    if (data.prototypeToken) return;
    const personagem = this.type === "personagem";
    this.updateSource({
      prototypeToken: {
        actorLink: personagem,
        disposition: personagem ? CONST.TOKEN_DISPOSITIONS.FRIENDLY : CONST.TOKEN_DISPOSITIONS.HOSTILE,
        bar1: { attribute: "vida" },
        bar2: { attribute: "espiritualidade" }
      }
    });
  }

  /** Todo ator novo (sem itens) recebe a lista de perícias da planilha. */
  _onCreate(data, options, userId) {
    super._onCreate(data, options, userId);
    if (game.user.id !== userId) return;
    if (this.items.size || options.augSemPericias) return;
    const docs = AUG.periciasPadrao.map((p, i) => ({
      name: p.nome,
      type: "pericia",
      sort: (i + 1) * 100,
      system: { atributo: p.atributo, tipo: "core", pontos: 0, bonus: 0, base: p.base ?? 0 }
    }));
    this.createEmbeddedDocuments("Item", docs).then(() => this.sheet?.rendered && this.sheet.render());
  }

  /** Acrescenta @iniciativa (a perícia "Iniciativa", ou o mod. de DES) aos dados de rolagem. */
  getRollData() {
    const dados = { ...super.getRollData() };
    const ini = this.itemTypes.pericia?.find((i) => i.name.trim().toLowerCase() === "iniciativa");
    dados.iniciativa = ini ? ini.system.mod : (this.system.atributos?.des?.mod ?? 0);
    return dados;
  }
}
