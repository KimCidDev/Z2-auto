# Z2 Auto: kit de marca (proposta v3, 18 dez 2026)

Proposta da Femik para o Bakhtyar. **Status: aguarda aprovação dele.** Não é registro de marca nem pesquisa de anterioridade.

- Guia visual (para apresentar): `brand/index.html`, publicado em `/brand/` no GitHub Pages
- Kit para baixar: `brand/z2-auto-brand-kit.zip` (SVG, PNG e este README)

## Conceito
"Built by reputation. Finished like a show car."
- **Símbolo:** "Z2" em Saira Black itálico expandido, com o 2 em vermelho profundo. Uma faixa de pista horizontal corta os dois caracteres, como a luz correndo pela lataria no estúdio.
- **Lockup:** "AUTO" em Saira ExtraBold expandido, com "CALGARY" espaçado embaixo.
- **Linha de assinatura:** carvão → vermelho → esmeralda, sob o lockup.
- **Referências:** Need for Speed, Forza e Gran Turismo, só no clima (badge largo, inclinado, preciso). Nada copiado de logo, interface ou tipografia dos jogos.
- **Cores:** preto, vermelho e verde homenageiam de forma sutil as cores que o Bakhtyar mostra com orgulho. Nunca aparecem como bandeira.
- **Arquivos:** as letras são contornos vetoriais (não dependem de fonte). Para trocar para "ZZ", mude `NAME` em `tools/gen_logo.py` e gere de novo.

**Histórico:** v1 (14 dez: 2 quadrado de "visor digital") e v2 (14 dez: ligadura Z2) estão em `brand/archive/`.

## Arquivos
| Peça | SVG (`logo/`) | PNG (`png/`) |
|---|---|---|
| Lockup principal, fundo escuro (com linha de assinatura) | `z2-auto-primary-on-dark.svg` | 2400 px |
| Lockup principal, fundo claro | `z2-auto-primary-on-light.svg` | 2400 px |
| Lockup sobre vermelho | `z2-auto-primary-on-red.svg` | 2400 px |
| Uma cor, branco / preto | `z2-auto-primary-white.svg`, `-black.svg` | 2400 px |
| Símbolo Z2 | `z2-symbol-on-dark.svg`, `-on-light.svg` | 1200 px |
| Selo (perfil, favicon, ícone) | `z2-badge-dark/red/light.svg` | 1024 px (+512 escuro) |
| Folha de paleta | — | `z2-palette.png` |

## Paleta (emenda de 18 dez 2026)
| Nome | HEX | Uso | Proporção |
|---|---|---|---|
| Black | #050607 | fundo principal | 75–85% (com carvão/grafite) |
| Charcoal | #101416 | seções alternadas | |
| Graphite | #14191C | cards, painéis, formulários | |
| Ice | #F4F6F5 | texto e logo no escuro | 10–15% |
| Deep red | #C1121F | o 2 do logo, CTA principal, energia | 4–7% |
| Emerald | #0B7A4B | linha de assinatura, foco, confirmações verdadeiras | 2–4% |
| Fog | #AEB8B5 | texto secundário | |

O CMYK do guia é convertido da tela: para impressão, pedir prova à gráfica.

## Tipografia
**Saira** (Google Fonts, SIL OFL, gratuita), uma família só:
- títulos em Black Italic condensado;
- texto em Regular;
- etiquetas em Semibold, caixa alta espaçada, verde.

No site, a fonte vai embutida (`fonts/`, subset latino).

## Regras rápidas
- **Área de proteção:** a altura da palavra AUTO.
- **Tamanho mínimo:** principal 110 px / 32 mm; símbolo 28 px / 9 mm. Abaixo disso, usar o selo.
- **Não:** esticar, girar, trocar o vermelho do 2, aplicar brilho ou sombra, usar sobre foto movimentada sem placa sólida.
- **Linha tricolor:** só em momentos importantes (logo, abertura de seção, identidade, rodapé).

## Como regenerar
```
python3 tools/gen_logo.py            # SVGs (fontTools; fonte em tools/fonts)
python3 tools/gen_guide.py           # brand/index.html
python3 tools/export_png.py          # PNGs, ícones, imagem de compartilhamento (Playwright)
```
