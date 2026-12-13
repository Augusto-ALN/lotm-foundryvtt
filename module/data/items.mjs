import { AUG } from "../config.mjs";
import { rankPericia, modPericia } from "../calc.mjs";

const { NumberField, StringField, HTMLField, SchemaField } = foundry.data.fields;

const html = () => new HTMLField({ required: true, nullable: false, initial: "" });
const inteiro = (initial = 0, extra = {}) =>
  new NumberField({ required: true, nullable: false, integer: true, initial, ...extra });

/** Perícia — uma linha da tabela "Habilidades" da planilha. */
export class PericiaData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      descricao: html(),
      atributo: new StringField({
        required: true, nullable: false, initial: "des",
        choices: Object.keys(AUG.atributosOpcoes)
      }),
      tipo: new StringField({
        required: true, nullable: false, initial: "core",
        choices: Object.keys(AUG.tiposPericia)
      }),
      pontos: inteiro(0, { min: 0 }), // SP Spent
      bonus: inteiro(0),              // ajuste manual do KS Value
      base: inteiro(0)                // valor fixo somado ao teste (ex.: +10 da Esquiva)
    };
  }

  prepareDerivedData() {
    const atributos = this.parent?.actor?.system?.atributos;
    const modAtr = atributos?.[this.atributo]?.mod ?? 0;
    this.ks = modAtr + this.bonus;
    this.rank = rankPericia(this.tipo, this.pontos);
    this.mod = modPericia({
      modAtr, bonus: this.bonus, base: this.base, tipo: this.tipo, pontos: this.pontos
    });
  }
}

/** Arma — rolagem de ataque (perícia + bônus) e de dano. */
export class ArmaData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      descricao: html(),
      dano: new StringField({ required: true, nullable: false, initial: "" }),
      pericia: new StringField({ required: true, nullable: false, initial: "" }),
      bonusAtaque: inteiro(0),
      carregador: new SchemaField({
        value: inteiro(0, { min: 0 }),
        max: inteiro(0, { min: 0 })
      })
    };
  }
}

/** Equipamento / item genérico. */
export class EquipamentoData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      descricao: html(),
      quantidade: inteiro(1, { min: 0 })
    };
  }
}

/** Poder / ritual — gasta Espiritualidade ao ser usado. */
export class PoderData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      descricao: html(),
      custo: inteiro(0, { min: 0 })
    };
  }
}
