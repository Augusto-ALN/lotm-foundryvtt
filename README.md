# Lord of the Mysteries — sistema para Foundry VTT v14

Sistema gerado a partir da planilha **Ficha_Aug.xlsx**. A ficha do Foundry tem os mesmos blocos da planilha
(cabeçalho, atributos, habilidades, sanidade/vontade, status, linguagens, carteira, inventário, propriedades,
poderes, background, anotações, lixeira e receitas) e as fórmulas foram reproduzidas.

## Instalação

1. Feche o Foundry (ou volte à tela de seleção de sistemas).
2. Copie a pasta `lotm` inteira para `Data/systems/` (a pasta precisa se chamar exatamente `lotm`).
3. Reinicie o Foundry, crie um mundo escolhendo **Lord of the Mysteries** como sistema.
4. Crie um ator do tipo **Personagem**: ele já nasce com as 26 perícias da planilha.

## Criar o Ermest Willingham (exemplo)

No Foundry, crie uma macro do tipo **Script** com o conteúdo de `exemplos/importar-ermest.js` e execute-a.
Ela cria o personagem completo, com as perícias, 4 armas e 3 rituais já como itens.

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

## Converter outras fichas .xlsx

```
pip install openpyxl
python3 ferramentas/importar_xlsx.py OutraFicha.xlsx > personagem.json
```
Depois use o mesmo macro, trocando o caminho do JSON.

## Estrutura

```
system.json              manifesto (documentTypes, idioma, estilos)
module/                  código (modelos de dados, fichas, rolagens)
templates/               ficha do personagem e do item (Handlebars)
styles/lotm.css     visual (cores da planilha)
lang/pt-BR.json         textos
exemplos/                Ermest Willingham + macro de importação
ferramentas/             conversor de planilha
```

## Retrato e token

- Clique no retrato da ficha: abre uma janela onde você pode **colar uma imagem com Ctrl+V** (da internet ou de qualquer programa),
  **arrastar** um arquivo ou **escolher um arquivo** no seletor do próprio Foundry (com pastas e envio de imagens), e depois clicar em **Aplicar**. Fora dessa janela, o Ctrl+V não faz nada.
- Imagem colada ou arrastada é salva em `worlds/<seu mundo>/personagens/` como `<nome da ficha>.<extensão>` (espaços viram `_`). Um arquivo escolhido no seletor continua onde está.
- O token é gerado sozinho: o retrato é recortado no círculo da moldura steampunk (`assets/borda-token.png`) e salvo como
  `<nome da ficha>_token_<hora>.png` (a hora no nome evita que o Foundry/navegador mostre o token antigo em cache), que passa a ser o token padrão do personagem e também é aplicado aos tokens vinculados já colocados nas cenas.
- Precisa da permissão de enviar arquivos (jogadores "Confiáveis" ou acima, por padrão).
- Cada troca de imagem gera um arquivo de token novo; os antigos ficam na pasta e podem ser apagados pelo seletor de arquivos.
