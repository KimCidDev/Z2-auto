# Z2 Auto: kit de marca (proposta v2, 14 dez 2026)

Proposta da Femik para o Bakhtyar. **Status: aguarda aprovação dele.** Nada aqui é registro de marca nem pesquisa de anterioridade.

- Guia visual (para apresentar): `brand/index.html` (publicado em `/brand/` no GitHub Pages)
- Kit para baixar: `brand/z2-auto-brand-kit.zip` (SVG, PNG, paleta e este README)

## Conceito
O traço vermelho dentro do Z é o rastro de uma lanterna traseira no asfalto molhado à noite. A base do Z continua por baixo do 2, como uma faixa de estrada, e une os dois caracteres numa marca só. O 2 é uma curva contínua. Tudo se inclina 12° para a frente. "AUTO" é traço fino, espaçado, desenhado à mão (não é fonte).

**v2 (14 dez):** saiu o visual de "visor digital" da v1 (2 quadrado e AUTO em blocos). A v1 está guardada em `brand/archive/v1/`. Próximos ajustes virão das orientações do Kim. O desenho é todo em vetores, sem depender de fonte, então funciona em placa, bordado, adesivo e tela.

## Arquivos
| Peça | SVG (`logo/`) | PNG (`png/`) |
|---|---|---|
| Logo principal (horizontal), fundo escuro | `z2-auto-primary-on-dark.svg` | 2400 px |
| Logo principal, fundo claro | `z2-auto-primary-on-light.svg` | 2400 px |
| Logo principal, uma cor branca / preta | `z2-auto-primary-white.svg`, `-black.svg` | 2400 px |
| Logo empilhado, escuro / claro | `z2-auto-stacked-on-*.svg` | 1600 px |
| Símbolo Z2 (sem "AUTO") | `z2-symbol-on-*.svg` | 1200 px |
| Selo / ícone (perfil, favicon, app) | `z2-badge-dark/red/light.svg` | 1024 px (+512 escuro) |
| Folha de paleta | — | `z2-palette.png` |

O PNG tem fundo transparente. Os nomes dizem em que fundo cada versão funciona.

## Paleta
| Nome | HEX | RGB | CMYK (aprox.) | Uso |
|---|---|---|---|---|
| Asphalt | #0A0D11 | 10 13 17 | 41 24 0 93 | fundo principal (~60%) |
| Graphite | #1B2027 | 27 32 39 | 31 18 0 85 | painéis, cards, formulários |
| Ice | #EEF3F7 | 238 243 247 | 4 2 0 3 | texto e logo no escuro (17:1) |
| Brake red | #B3121F | 179 18 31 | 0 90 83 30 | cor da marca, traço do Z, botões (texto Ice em cima: 6,2:1) |
| Steel | #8B96A3 | 139 150 163 | 15 8 0 36 | texto secundário (6,5:1 no Asphalt) |
| Signal red | #FF4651 | 255 70 81 | 0 73 68 0 | texto vermelho/alertas no escuro (5,8:1) |
| Dash cyan | #4FD1E8 | 79 209 232 | 66 10 0 9 | só detalhes: foco, mostradores, status |

O CMYK foi convertido da tela. Para placa, camiseta ou cartão, pedir prova à gráfica. Pantone não foi definido.

## Tipografia (Google Fonts, licença OFL, gratuitas)
- **Saira Condensed** 800/900: títulos (no site, inclinados 8°)
- **Barlow** 400/600: textos, formulários, botões
- **Chakra Petch** 500/600: só detalhes de "painel" (números, status)

## Regras rápidas
- Área de proteção = altura da palavra AUTO em volta do logo
- Tamanho mínimo: logo principal 100 px / 30 mm; símbolo 24 px / 8 mm; abaixo disso, usar o selo
- Não esticar, não girar, não trocar a cor do traço vermelho, não aplicar sombra ou brilho, não usar sobre foto movimentada sem placa sólida

## Como regenerar
A geometria sai de `tools/gen_brand.py` (Python 3, sem dependências). Para ajustar proporções, editar o script, rodar `python3 tools/gen_brand.py` e depois `tools/export.py` (Playwright) para os PNG. Não editar os SVG à mão: as versões deixariam de bater.
