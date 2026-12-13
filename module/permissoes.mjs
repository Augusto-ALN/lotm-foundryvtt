/** Abre a janela de permissões (ownership) do Foundry para um documento. */
export const abrirPermissoes = (documento) =>
  documento && new foundry.applications.apps.DocumentOwnershipConfig({ document: documento }).render({ force: true });
