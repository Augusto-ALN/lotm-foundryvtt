/** Configuração do sistema Ficha Aug. */
export const AUG = {
  /** Dado base de todos os testes. Mude aqui (ex.: "1d100") se a sua mesa usar outro. */
  dado: "1d20",

  /** Moldura do token (assets/borda-token.png, 600x600): centro e raio do furo, em pixels. */
  token: { arquivo: "systems/lotm/assets/borda-token.png", tamanho: 600, cx: 299.3, cy: 294.0, raio: 224.4 },

  atributos: ["for", "des", "con", "int", "sab", "car"],

  /** Opções de atributo-chave de uma perícia (valor → chave de tradução). */
  atributosOpcoes: {
    for: "AUG.Atributos.for.abrev",
    des: "AUG.Atributos.des.abrev",
    con: "AUG.Atributos.con.abrev",
    int: "AUG.Atributos.int.abrev",
    sab: "AUG.Atributos.sab.abrev",
    car: "AUG.Atributos.car.abrev",
    nenhum: "AUG.Atributos.nenhum"
  },

  tiposPericia: {
    core: "AUG.Pericias.tipos.core",
    secundaria: "AUG.Pericias.tipos.secundaria"
  },

  /** Perícias que todo personagem novo recebe (a lista da planilha, na mesma ordem). */
  periciasPadrao: [
    { nome: "Acrobacia", atributo: "des" },
    { nome: "Atletismo", atributo: "for" },
    { nome: "Blefar", atributo: "car" },
    { nome: "Culinária", atributo: "sab" },
    { nome: "Furtividade", atributo: "des" },
    { nome: "Intimidação", atributo: "car" },
    { nome: "Intuição", atributo: "sab" },
    { nome: "Investigação", atributo: "sab" },
    { nome: "Lidar com Animais", atributo: "car" },
    { nome: "Percepção", atributo: "sab" },
    { nome: "Persuasão", atributo: "car" },
    { nome: "Procurar", atributo: "sab" },
    { nome: "Sobrevivência", atributo: "sab" },
    { nome: "Truque de Mãos", atributo: "des" },
    { nome: "Percepção Espiritual", atributo: "sab" },
    { nome: "C (Artes)", atributo: "int" },
    { nome: "C (Cultura)", atributo: "int" },
    { nome: "C (História)", atributo: "int" },
    { nome: "C (Literatura)", atributo: "int" },
    { nome: "C (Medicina)", atributo: "sab" },
    { nome: "C (Místico)", atributo: "sab" },
    { nome: "C (Político)", atributo: "int" },
    { nome: "Esquiva", atributo: "des", base: 10 },
    { nome: "U (Armas Curto Alcance)", atributo: "des" },
    { nome: "U (Armas Longo Alcance)", atributo: "des" },
    { nome: "Iniciativa", atributo: "des" }
  ]
};
