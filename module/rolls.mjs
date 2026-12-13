import { AUG } from "./config.mjs";

const t = (chave, dados) => (dados ? game.i18n.format(chave, dados) : game.i18n.localize(chave));
const esc = (s) => Handlebars.escapeExpression(s);

/** Teste padrão: dado base + modificador. */
export async function rolarTeste(actor, { rotulo, mod, extra = "" }) {
  const roll = await new Roll(`${AUG.dado} + @mod`, { mod }).evaluate();
  const flavor = `<strong>${esc(rotulo)}</strong>${extra ? ` <em>(${esc(extra)})</em>` : ""}`;
  return roll.toMessage({ speaker: ChatMessage.getSpeaker({ actor }), flavor });
}

/** Ataque: perícia da arma + bônus de ataque; gasta 1 munição se houver carregador. */
export async function atacar(actor, arma) {
  const s = arma.system;
  if (s.carregador.max > 0) {
    if (s.carregador.value <= 0) {
      return ui.notifications.warn(t("AUG.Arma.semMunicao", { nome: arma.name }));
    }
    await arma.update({ "system.carregador.value": s.carregador.value - 1 });
  }
  const pericia = actor.itemTypes.pericia.find((p) => p.name === s.pericia);
  const modPericia = pericia ? pericia.system.mod : actor.system.atributos.des.mod;
  return rolarTeste(actor, {
    rotulo: arma.name,
    mod: modPericia + s.bonusAtaque,
    extra: pericia?.name ?? ""
  });
}

/** Dano da arma, usando a fórmula escrita no item (ex.: 2d6+2). */
export async function rolarDano(actor, arma) {
  const formula = arma.system.dano?.trim();
  if (!formula) return ui.notifications.warn(t("AUG.Arma.semDano", { nome: arma.name }));
  let roll;
  try {
    roll = await new Roll(formula, actor.getRollData()).evaluate();
  } catch (erro) {
    return ui.notifications.error(t("AUG.Arma.danoInvalido", { formula }));
  }
  return roll.toMessage({
    speaker: ChatMessage.getSpeaker({ actor }),
    flavor: `<strong>${esc(arma.name)}</strong> — ${t("AUG.Arma.dano")}`
  });
}

/** Usa um poder: desconta a Espiritualidade e publica o texto no chat. */
export async function usarPoder(actor, poder) {
  const custo = poder.system.custo;
  const esp = actor.system.espiritualidade;
  if (custo > 0) {
    if (esp.value < custo) {
      return ui.notifications.warn(t("AUG.Poder.semEspiritualidade", { nome: poder.name, custo }));
    }
    await actor.update({ "system.espiritualidade.value": esp.value - custo });
  }
  const conteudo = `<div class="aug-chat-poder">
    <h3>${esc(poder.name)}</h3>
    <p><em>${t("AUG.Poder.custo")}: ${custo}</em></p>
    ${poder.system.descricao}
  </div>`;
  return ChatMessage.create({ speaker: ChatMessage.getSpeaker({ actor }), content: conteudo });
}
