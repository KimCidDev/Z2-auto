# Z2 Auto — Website Mockup

A cinematic, mobile-first concept website created by Femik for a Calgary automotive business. This repository contains a presentation mockup; booking, payments, inventory and customer accounts are future modules and are not live in this version.

---

Documentação interna em português (Femik). Site público em inglês canadense.
- **Site:** https://kimciddev.github.io/Z2-auto/ — com **Z maiúsculo**; em minúsculas dá 404.
- **Guia de marca:** https://kimciddev.github.io/Z2-auto/brand/
- **Briefing:** Project Femik, `claude/z2-auto-briefing.md` e `claude/z2-auto-emenda-visual.md`.
- O site está com `noindex`, porque é uma prévia.

## Versão 2 (18 dez 2026)
A v1 (14 dez) foi descartada pelo Kim. A v2 segue o briefing completo e a emenda de cores:

- **Hero 3D em Three.js (r170):**
  - É um estúdio escuro: faixas de softbox brancas, contraluz vermelha e um toque esmeralda.
  - Mostra peças modeladas por código (roda usinada, pneu com banda de rodagem, disco perfurado com pinça vermelha, lateral de carroceria com gotas, farol com anel de LED).
  - Faz quatro travellings laterais em loop: Grip, Stopping power, Finish, Light.
- **Loader:** a mesma roda gira do repouso até os raios se fundirem (blur rotacional em shader), e então a página abre.
  - Dura de 2,3 a 4,2 s no máximo, tem botão "Skip intro" (ou Esc) e aparece só uma vez por sessão.
  - Com movimento reduzido, não há loader e o hero vira um quadro fixo.
  - Sem WebGL, aparece o pôster estático.
- **Imagens dos cards:** renderizadas pelo mesmo estúdio (`tools/stills.html`). São todas originais e conceituais.
- **Bibliotecas embutidas** em `js/vendor/`, sem CDN:
  - Three.js r170, licença MIT, em `THREE-LICENSE.txt`.
  - GSAP 3.15 + ScrollTrigger, sob a licença padrão gratuita da GSAP.
- **Fonte:** Saira (OFL) embutida em `fonts/`, com subset latino.
- **Marca v3:** em `brand/` (veja `brand/README.md`).

## Hero com o Mustang 1965 conversível (19 dez 2026)
- **Carro atual do hero:** "1965 Ford Mustang Convertible" (https://skfb.ly/6TM9O) por Kristian LaGrange, CC BY 4.0. O crédito está no rodapé.
- **Formato:** OBJ com texturas PBR, ~112 mil triângulos. A bancada de render é `tools/car-lab2.html`, com `tools/models/mustang2/`, fora do git.
- **Alterações:**
  - a pintura azul virou preta com fundo esmeralda, na textura de cor;
  - a placa da Califórnia foi apagada, no atlas "2_";
  - o cavalo da grade e as letras do capô e da traseira foram removidos da malha;
  - as normais foram suavizadas (dobra de 60°).
- O filme anterior (vecarz, 1969) fica no histórico do git, para quando os carros forem alternados.

## Hero com o Mustang (18 dez 2026, 22h) — substituído
- **Filme do hero (`assets/video/`):** 4 travellings de 5 s (Grip, Lines, Light, Profile), renderizados quadro a quadro no estúdio Three.js (`tools/car-lab.html` + `tools/film.py`) e codificados em WebM (VP9) e MP4 (H.264), em 1440 e 960 px. O HUD acompanha o vídeo.
- **Carro:** "Ford Mustang John Bowe 1969 | www.vecarz.com" (https://skfb.ly/pxVwR) por vecarz, CC BY 4.0. O crédito fica no rodapé do site, com a indicação das alterações.
- **Alterações feitas no modelo (no render, sem editar o arquivo):**
  - a pintura de corrida, com logos de patrocinadores reais (Wilson Security, autObarn, Shannons, CAT, nº 18), foi trocada por preto com fundo esmeralda;
  - a textura do pneu, com letras de marca, virou borracha lisa;
  - placas e adesivos foram ocultados;
  - os emblemas da Ford (grade, capô, letras da tampa traseira) foram removidos da malha.
- O `.glb` (32 MB) **não vai para o repositório** (`tools/models/`, no `.gitignore`). Baixar de novo do Sketchfab para re-renderizar.
- **Loader corrigido:** antes, o pôster antigo aparecia por trás e se misturava com a roda nova. Agora a tela começa preta, a luz sobe sobre a roda parada, a roda acelera até os raios se fundirem, e o loader cede ao filme. O Three.js agora só desenha a roda, o que deixa o hero mais leve.

## Ajustes de 18 dez 2026 (noite, feedback do Kim)
- **Marca:** logo v3 e paleta aprovados pelo Kim.
- **SEO:**
  - o H1 virou "Auto repair, body work and tires in Calgary.", e "Built by reputation." passou a texto de apoio;
  - `<title>` e `meta description` agora citam serviços e cidade;
  - JSON-LD `AutoRepair` só com fatos confirmados.
  - No lançamento: tirar o `noindex` e completar o JSON-LD (endereço, telefone, horário, url).
- **Identidade:** a frase "Afghan roots. Calgary roads." foi recusada e removida; a referência fica só nas cores. Linhas tricolores com brilho verde agora abrem as seções principais.
- **Redes:** só o TikTok (@bestusecar). O Instagram pessoal saiu do site; na barra do celular ficam "Quote" + "Watch on TikTok", até haver WhatsApp.
- **Processo real:** WhatsApp → combinar uma data → levar o carro → ele verifica. O passo 4 ("Hear what he found") e o pós-verificação ficam para confirmar.
- **Pendências da reunião:** Project Femik, `claude/z2-auto-pendencias.md`.
- **Carro do hero:** Mustang 1969 de vecarz (CC BY 4.0, uso comercial com crédito). Aguarda o .glb completo para entrar, com o crédito no rodapé.

## Estrutura da página (briefing §6)
1. **Barra superior:** logo, Services, Process, Used cars, About, FAQ, Contact, botão de som (desligado) e "Request a quote".
   - No celular, a barra fixa embaixo mostra Quote + Message on Instagram (o único contato real hoje).
2. **Hero:** "Built by reputation.", subtítulo, 2 CTAs, "Known by referral. Now easier to find.", Calgary, AB e Personal service.
3. **Serviços:** os 6 serviços declarados no formulário.
   - Cada um tem detalhes: Good for, What we check, What affects the quote.
   - "Ask about this service" já preenche o formulário.
4. **Processo:** 4 passos numa trilha HUD que acende em verde.
5. **Used cars:**
   - TikTok @bestusecar;
   - formulário de interesse (demo);
   - inventário futuro, marcado "Sample layout — not current inventory", sem nenhum dado fictício.
6. **About:** texto proposto, espaço para a foto (com permissão) e a frase "Afghan roots. Calgary roads." marcada como proposta para aprovação.
7. **Follow the work:** Instagram, TikTok e espaços vazios para trabalhos e depoimentos reais.
8. **Orçamento:** formulário completo.
   - As fotos ficam só no aparelho (prévia local).
   - Tem caixa de consentimento.
   - Ao enviar, mostra: "This is a concept form. Online requests will be activated in the next phase."
   - O agendamento aparece como conceito.
9. **FAQ:** 9 perguntas; o que não foi confirmado aparece como "Z2 will confirm".
10. **Módulos futuros (Concept):** agendamento, status do serviço, catálogo de pneus, inventário, página para frotas.
11. **CTA final + rodapé:** "Concept mockup by Femik. Services, availability and pricing to be confirmed."

## (1) Mockup gratuito · (2) Prévia conceitual · (3) Não prometido
1. **Mockup gratuito:**
   - página completa;
   - marca v3 aplicada;
   - hero 3D e loader;
   - serviços, processo, FAQ;
   - links sociais;
   - formulários visuais sem envio.
2. **Prévia conceitual:**
   - inventário de usados;
   - agendamento online;
   - status do serviço;
   - catálogo de pneus;
   - página para empresas e frotas.
3. **Não prometido:**
   - preço, garantia, certificação, licenciamento, prazo, "same-day" ou "24/7";
   - avaliações e depoimentos;
   - estoque real, financiamento, pagamento online;
   - agendamento confirmado, chat automático;
   - atendimento em outros idiomas;
   - endereço, telefone, horário.

## Onde trocar dados
Desde 29 dez 2026 (revisão geral) todos os dados estão confirmados e escritos direto no HTML; o `js/config.js` saiu.
- Telefone/WhatsApp: links `wa.me/18257475877` e `tel:+18257475877` em `index.html` e `privacy/index.html`; a mensagem do formulário usa a constante `WHATSAPP` em `js/main.js`.
- Horário: rodapé, hero e JSON-LD em `index.html`.
- O nome da marca nos SVGs muda em `tools/gen_logo.py` (`NAME`). O logo do site é um arquivo só, `assets/img/z2-auto-logo.svg` (cabeçalho, rodapé e página de privacidade).

## O que vai para o ar
- A Cloudflare publica a raiz do repositório, menos o que está em `.assetsignore` (tools/, README, addons só das ferramentas, rodadas antigas do logo).
- `_headers`: fotos, vídeo, fontes e bibliotecas ficam guardados no navegador. Para trocar um desses arquivos, use um nome novo.
- `js/studio/parts.js` só tem a roda do loader; as peças de carroceria dos laboratórios ficaram em `tools/lab-parts.js`.

## Placeholders `[TO CONFIRM]`
- Nome oficial (Z2 vs ZZ) e o significado de "MJ"
- E-mail público (Z2auto@hotmail.com veio do formulário), telefone, WhatsApp, horário, endereço/área
- Quais serviços ele faz, terceiriza ou não faz; marcas e modelos atendidos
- Processo real: orçamento, aprovação antes do serviço, pagamento, garantia
- Frases "Built by reputation" e "Known by referral. Now easier to find."
- Texto do About
- Número de WhatsApp (é o canal real hoje) e o que acontece depois da verificação
- Foto do Bakhtyar, fotos reais de trabalhos, depoimentos com permissão
- Respostas do FAQ

## Imagens conceituais
Todas as imagens (`assets/img/`) e o hero são renders do estúdio 3D da Femik: não mostram trabalho real, carro dele, nem antes/depois. Nenhuma marca de montadora aparece.

## Carro no hero (opcional, fase seguinte)
`tools/blender/z2_hero_travellings.py` monta no Blender 4.2+ (Cycles) o mesmo estúdio e quatro travellings sobre um carro importado. O script esconde emblemas por padrão e imprime os comandos `ffmpeg` para WebM/MP4.
- **Só com carro licenciado:**
  - o Mustang 1967 do Sketchfab (ZIRODESIGN) não tem licença pública nem download, então seria preciso comprar com o autor;
  - o `vipertest.glb` tem nomes de materiais com padrão de modelo extraído de jogo e não deve ser usado.
- O melhor caminho é um carro do próprio Bakhtyar, fotografado ou escaneado com permissão.
- Script não testado pelo Claude (não há Blender no ambiente dele).

## Rodar localmente
```
python3 -m http.server 8000     # na pasta do repositório; abrir http://localhost:8000
```
Precisa de servidor (módulos ES), não abre via `file://`. Publicação: GitHub Pages, branch `main`, pasta raiz.

## Ferramentas
| Arquivo | O que faz |
|---|---|
| `tools/stills.html` | renderiza as imagens dos cards e o pôster (`snap(name, w, h)`) |
| `tools/lab.html` | bancada para ajustar câmeras e luz |
| `tools/gen_logo.py` | gera os SVGs da marca (fontTools) |
| `tools/gen_guide.py` | gera `brand/index.html` |
| `tools/export_png.py` | PNGs da marca, ícones e `assets/img/og.jpg` (Playwright) |
| `tools/blender/z2_hero_travellings.py` | travellings no Blender para um carro licenciado |

## Testes (18 dez 2026, Chromium com WebGL por software)
- Desktop 1440×900 e celular 390×844, revisados por capturas; nada vaza para os lados em 320, 390, 768 e 1024 px.
- **Teclado:**
  - skip link, ordem lógica e foco visível (verde claro);
  - detalhes dos serviços com `aria-expanded`;
  - menu do celular fecha com Esc;
  - erros do formulário ligados por `aria-describedby`, com foco no primeiro erro.
- **Som:** nenhum AudioContext existe antes do clique em "Sound on".
- **`prefers-reduced-motion`:** sem loader, sem travellings, sem revelações; o hero vira um quadro fixo.
- **Sem WebGL:** classe `no-webgl`, pôster estático, sem loader.
- **Contraste (WCAG):**
  - texto 18,7:1; secundário 10:1; terciário ≥5,5:1;
  - etiquetas verdes ≥7,6:1; botão vermelho 5,7:1;
  - bordas de campo ≥3,8:1.
- **Links:** 27 no site e 28 no guia, nenhum quebrado.
- **Peso:** ~1,5 MB sem compressão na primeira carga (Three.js ~690 KB, comprimido pelo Pages). O pôster aparece antes do 3D. O canvas pausa fora da tela, com DPR ≤ 1,75 (≤ 1,25 e sem bloom no celular).
- **Limitação:** o teste de performance foi feito com GPU por software. Conferir num celular real antes da reunião.

## Our work — "under the hood" com câmbio (23 dez 2026)
- **Desde 29 dez 2026, no computador (> 900 px) o câmbio fica direto na seção**: foto à esquerda, câmbio + D R N + "Switch to automatic" à direita, mesma altura, o bloco cabe na altura da tela. Sem o passo "Change gears" e sem tela cheia. No celular continua: foto + "Change gears" (tela cheia) + "Watch on automatic".
- O câmbio 3D é montado e os shaders compilados (`compileAsync`) em segundo plano quando a seção está a ~900 px; se a pessoa chegar antes, aparece um loading pequeno (D R N acendendo, "Loading the repairs") sobre a foto; quando fica pronto, a foto aparece e o câmbio acende.
- Cache: `_headers` deixa fotos, vídeo, fontes e bibliotecas no navegador (a Cloudflare reconferia tudo a cada visita). Para trocar um desses arquivos, use um nome novo.
- Seção logo depois do hero: título "Wanna see how it works under the hood?", a regra D damage → R repair → N next car, o primeiro carro batido e dois botões: **Change gears** e **Watch on automatic**.
- **Change gears** abre a tela cheia ("You're on manual"): foto em cima, câmbio 3D lateral embaixo (console, coifa de couro, haste cromada, pomo Z2) com D — R — N. Cada toque no câmbio (ou na foto) sobe uma marcha; as letras também funcionam. Em turnos: a alavanca engata, depois a foto responde. N troca de carro com um deslize; a alavanca volta sozinha para D. Depois do 7º carro, cartão "That's the work. Your car next?" com "Park it at Z2" (WhatsApp) e "Start over". Esc, o X e o voltar do celular fecham.
- **Automático** (na seção ou na tela cheia): 0,8 s batido, 1,4 s reparado, próximo carro. Pause, Skip e Back to manual. Pausa quando sai da tela; não aparece para quem pediu menos movimento.
- Todas as fotos dos 7 carros são baixadas quando a seção se aproxima, então o N troca na hora.
- Código: `js/studio/hood.js`. Sem WebGL, um trilho em CSS faz o papel da alavanca.
- Serviços viraram uma lista compacta com os 7 serviços confirmados pelo Bakhtyar; os módulos futuros e as prévias conceituais saíram do site.
- Acabamento (23 dez): animações só com transform/opacity (o brilho das linhas e o realce do botão), sem desfoque de fundo no cabeçalho e na barra do celular, revelações leves só nos textos, fotos dos carros baixadas uma de cada vez no tempo ocioso. No teste de rolagem, o trabalho de layout caiu de 453 para 9 recalculos.
- Sem foto no About até o Bakhtyar mandar uma foto dele (com permissão). FAQ só com respostas confirmadas; marcas/modelos, pneus e pagamento voltam quando ele confirmar. O formulário de interesse em usados virou um botão de WhatsApp.
