// Macro (tipo "Script"): cria o personagem Ermest Willingham a partir da planilha.
// Cole no editor de macros do Foundry e execute uma vez.
const resposta = await fetch("systems/lotm/exemplos/ermest-willingham.json");
const dados = await resposta.json();
const ator = await Actor.create(dados);
ator.sheet.render({ force: true });
ui.notifications.info(`${ator.name} criado a partir da planilha.`);
