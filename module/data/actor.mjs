import { AUG } from "../config.mjs";
import { modAtributo, calcVontade } from "../calc.mjs";

const { NumberField, StringField, HTMLField, SchemaField } = foundry.data.fields;

const texto = () => new StringField({ required: true, nullable: false, initial: "" });
const html = () => new HTMLField({ required: true, nullable: false, initial: "" });
const inteiro = (initial = 0, extra = {}) =>
  new NumberField({ required: true, nullable: false, integer: true, initial, ...extra });
const atributo = () => new SchemaField({ value: inteiro(10, { min: 0 }) });
const recurso = (valor, maximo) =>
  new SchemaField({ value: inteiro(valor), max: inteiro(maximo, { min: 0 }) });

/** Dados de Personagem (e NPC) — espelha os campos da planilha Ficha Aug. */
export class PersonagemData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      profissao: texto(),
      idade: inteiro(18, { min: 0 }),
      nivel: inteiro(1, { min: 1 }),
      inspiracao: inteiro(0, { min: 0 }),

      vida: recurso(10, 10),
      espiritualidade: recurso(5, 5),
      sanidade: inteiro(50, { min: 0 }),

      atributos: new SchemaField(
        Object.fromEntries(AUG.atributos.map((chave) => [chave, atributo()]))
      ),

      status: texto(),
      idiomas: texto(),

      carteira: new SchemaField({
        libras: inteiro(0, { min: 0 }),
        xelins: inteiro(0, { min: 0 }),
        cents: inteiro(0, { min: 0 })
      }),

      propriedades: html(),
      inventario: html(),
      background: html(),
      poderes: html(),
      anotacoes: html(),
      lixeira: html(),
      receitas: html()
    };
  }

  /** Modificadores de atributo ficam prontos antes das perícias (itens) serem preparadas. */
  prepareBaseData() {
    for (const atr of Object.values(this.atributos)) atr.mod = modAtributo(atr.value);
  }

  prepareDerivedData() {
    this.vontade = calcVontade(this.sanidade, this.nivel);
  }
}
