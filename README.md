# Lord of the Mysteries — sistema para Foundry VTT v14

Sistema gerado a partir da planilha **Ficha_Aug.xlsx**. A ficha do Foundry tem os mesmos blocos da planilha
(cabeçalho, atributos, habilidades, sanidade/vontade, status, linguagens, carteira, inventário, propriedades,
poderes, background, anotações, lixeira e receitas) e as fórmulas foram reproduzidas.

## Instalação

1. No Foundry, vá em **Sistemas de Jogo → Instalar Sistema** e cole no campo **URL do Manifesto**:
   ```
   https://github.com/Augusto-ALN/lotm-foundryvtt/releases/latest/download/system.json
   ```
2. Crie um mundo escolhendo **Lord of the Mysteries** como sistema.
3. Crie um ator do tipo **Personagem**: ele já nasce com as 26 perícias da planilha.

## Importar fichas

Na aba **Atores**, clique em **Importar ficha** e escolha um ou mais arquivos:

- **`.xlsx` no formato da planilha Ficha Aug**: a planilha é lida direto no Foundry (atributos, perícias com
  Skill Points e bônus, Vida, Espiritualidade, Sanidade, carteira e todos os textos).
- **`.json` de ator**, por exemplo `exemplos/ermest-willingham.json`: cria o Ermest Willingham completo,
  com as perícias, 4 armas e 3 rituais.

Precisa da permissão de criar atores (Assistente ou Mestre, por padrão).

## Permissões (Mestre)

O Mestre configura as permissões pelo botão direito:

- **Atores, itens, diários, cenas, tabelas e pastas** (barra lateral): **Configurar Permissões**, nativo do Foundry.
- **Perícias, armas, equipamentos e poderes dentro da ficha**: botão direito na linha do item.
- **Jogadores** (lista no canto inferior esquerdo): **Configurar permissões do personagem**.
- **Tokens na cena**: botão direito no token e clique no cadeado do HUD.
- **A própria ficha**: menu do cabeçalho da ficha.

## Calendário

A data atual aparece num botão acima da lista de jogadores, no canto inferior esquerdo. Clique nela para abrir o calendário.

- **Mestre**: escolhe a data em **Definir data** ou passa para o dia seguinte com **Avançar o dia**.
- **Jogadores**: só visualizam; a data muda na tela de todos na hora.

A data começa em 14 de setembro de 1449, Quinta Era. Meses, anos bissextos e dias da semana seguem o calendário gregoriano.

## Fórmulas da planilha

| Planilha | No sistema |
|---|---|
| Modificador = `QUOTIENT(Atributo-10, 2)` | `trunc((Atributo-10)/2)` (trunca para zero, como o Excel: atributo 9 → 0) |
| Rank = CORE ? SP : SP/2 | Tipo **Core**: rank = SP. **Não-Core**: rank = SP/2 |
| Test Mod = KS + Rank (arredondado p/ baixo) | Mod. = Base + modificador do atributo + Bônus + ⌊Rank⌋ |
| Esquiva = 10 + … | Campo **Base fixa** da perícia = 10 |
| Vontade (Sanidade e Level) | mesma fórmula da planilha (`S8`) |
| Soma de Skill Point | rodapé da tabela de perícias |

Clique no nome de uma perícia, num atributo ou na Vontade para rolar `1d20 + modificador`.
O dado base fica em `module/config.mjs` (`dado: "1d20"`).

## O que muda em relação à planilha

- **Perícias são itens**: dá para adicionar, apagar, renomear e ter descrição. Células da planilha com número digitado
  no lugar da fórmula do KS Value (ex.: Atletismo = 1 com FOR 8, Cultura = 2 com INT 11, Blefar = 4 com CAR 17)
  viraram o campo **Bônus** (+2, +2, +1).
- **Iniciativa** do combate = `1d20 + ` mod. da perícia "Iniciativa".
- **Armas** (item): fórmula de dano, perícia de ataque, bônus e carregador (cada ataque gasta 1 munição).
- **Poderes** (item): custo em Espiritualidade; o botão de usar desconta e publica no chat.
- **Equipamento** (item): nome, quantidade e descrição.
- Os textos livres da planilha (inventário, propriedades, poderes, background, anotações, lixeira, receitas) continuam
  como campos de texto rico.
- A Vida e a Espiritualidade aparecem como barras no token.

## Estrutura

```
system.json              manifesto (documentTypes, idioma, estilos)
module/                  código (modelos de dados, fichas, rolagens)
templates/               ficha do personagem e do item (Handlebars)
styles/lotm.css     visual (cores da planilha)
lang/pt-BR.json         textos
exemplos/                Ermest Willingham (JSON para importar)
ferramentas/             testes do importador de .xlsx e do calendário
```

## Retrato e token

- Clique no retrato da ficha: abre uma janela onde você pode **colar uma imagem com Ctrl+V** (da internet ou de qualquer programa),
  **arrastar** um arquivo ou **escolher um arquivo** no seletor do próprio Foundry (com pastas e envio de imagens), e depois clicar em **Aplicar**. Fora dessa janela, o Ctrl+V não faz nada.
- A prévia mostra o token já com a moldura: **arraste a imagem** para posicionar o rosto no círculo e use a
  **roda do mouse** ou a barra de **zoom** para aproximar ou afastar. O botão de setas restaura a posição.
- Imagem colada ou arrastada é salva em `worlds/<seu mundo>/personagens/` como `<nome da ficha>_<hora>.<extensão>`.
  Um arquivo escolhido no seletor continua onde está.
- O token é recortado no círculo da moldura steampunk (`assets/borda-token.png`) com o ajuste escolhido e salvo como
  `<nome da ficha>_token_<hora>.png` (a hora no nome evita imagem antiga em cache). Ele passa a ser o token padrão do
  personagem e também é aplicado aos tokens vinculados já colocados nas cenas.
- Só o Mestre pode criar pastas no Foundry: a pasta `personagens` é criada quando o Mestre abre o mundo. Se ela ainda
  não existir quando um jogador trocar a imagem, os arquivos vão para a pasta do mundo.
- Precisa da permissão de enviar arquivos (jogadores "Confiáveis" ou acima, por padrão).
- Cada troca de imagem gera um arquivo de token novo; os antigos ficam na pasta e podem ser apagados pelo seletor de arquivos.
