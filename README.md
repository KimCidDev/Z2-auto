# Z2 Auto: mockup do site v1 + identidade visual

Mockup da Femik para o Bakhtyar (oficina em Calgary, conhecida por indicação). Apresentação: **15 dez 2026**.
Site público em inglês canadense. Documentação em português.

- Site (GitHub Pages): `https://kimciddev.github.io/Z2-auto/`
- Guia de marca: `https://kimciddev.github.io/Z2-auto/brand/`
- Endereço com **Z maiúsculo** (o repo é `Z2-auto`; o Pages diferencia maiúsculas)
- Kit de marca para baixar: `brand/z2-auto-brand-kit.zip` (detalhes em `brand/README.md`)

O site está com `noindex`: é uma prévia e não deve aparecer no Google.

## Direção
"Need for Speed Underground encontra oficina premium": asfalto molhado à noite, preto/grafite, branco gelo, vermelho profundo, neon contido, close-ups e microinterações de painel. O site deve ser rápido e desejável, mas claro para quem só quer pedir orçamento.

## Estrutura (`index.html`)
1. Faixa de aviso de prévia (pode ser fechada)
2. Cabeçalho: logo, menu, **Sound on** (desligado por padrão), "Get a quote"
3. Hero: canvas de rua molhada à noite (chuva, rastros de farol e lanterna, reflexos), título, 2 CTAs, velocímetro HUD que acompanha o scroll
4. Faixa de fatos (só o que é verdade: Calgary, indicação, pedido online)
5. Serviços (lista de exemplo)
6. "Up close": travelling horizontal no scroll (farol, roda, freio, pintura, cabine)
7. Como funciona (4 passos propostos)
8. Avaliações: espaços vazios, nenhuma avaliação inventada
9. Formulário de orçamento/visita (demo)
10. Ideias para depois (módulos futuros, selo "Concept")
11. Contato: "Calgary, Alberta" e o resto como "Coming soon"; mapa ilustrativo
12. Rodapé com crédito à Femik e link para o guia de marca

## Separação do escopo
**1. Entra no mockup gratuito**
- Página inicial completa, responsiva, navegável por teclado
- Identidade visual: logo, símbolo, selo, paleta, tipografia, guia e kit
- Hero animado, HUD, travelling "Up close", sons opcionais
- Formulário com validação, que não envia nada

**2. Só como prévia conceitual (selo "Concept" no site)**
- Status do serviço em tempo real
- Agendamento online com agenda real
- Relatório de inspeção com fotos
- Histórico do veículo

**3. Não prometido em lugar nenhum**
- Preços, promoções, garantia, certificações, prazos de entrega ou de resposta
- Avaliações ou depoimentos
- Estoque/venda de carros
- Pagamento online, confirmação de agendamento, envio real do formulário
- Endereço, telefone, e-mail, horários, área atendida exata

## Placeholders `[TO CONFIRM]`
Visíveis ao cliente como texto neutro ("Coming soon", "Sample service list…", "Proposed process…", "Review slot", "Map placeholder").

| Item | Onde | Como aparece hoje |
|---|---|---|
| Aprovação final de nome, logo e paleta | `index.html`, `/brand` | Proposta v1 |
| Lista de serviços e textos | Serviços, select do formulário | "Sample service list for layout…" |
| Processo de atendimento, prazo de retorno, política de orçamento | Como funciona | "Proposed process…" |
| Fotos reais da oficina | Serviços, "Up close" | Ilustrações SVG originais |
| Avaliações (com permissão) ou Google Business Profile | Avaliações | 3 espaços vazios |
| Endereço, telefone, e-mail, horário | Contato | "Coming soon" |
| Área atendida | Faixa de fatos | "Serving drivers across the city" |
| Canal de recebimento do formulário | Formulário | "Preview only. Nothing was sent." |
| Redes sociais | Rodapé / guia de marca | Ausentes / "Handle to confirm" |
| Domínio | — | GitHub Pages |

## Decisões que só o Bakhtyar pode tomar
1. Aprovar (ou pedir ajustes) no nome "Z2 Auto", no logo, nas cores e nas fontes
2. Lista de serviços, e o que a Z2 **não** faz (ex.: pintura/funilaria, vidros, venda de carros)
3. Dados públicos: endereço exato ou só "Calgary"; telefone; e-mail; horários; WhatsApp/SMS
4. Por onde os pedidos chegam: e-mail, SMS, WhatsApp ou um sistema
5. Se mostra preço ("a partir de") ou só orçamento sob consulta
6. Prazo de resposta que ele consegue cumprir (só entra no site se ele garantir)
7. Política de orçamento antes do serviço e de garantia (só entram por escrito)
8. Fotos: sessão na oficina (Femik) ou fotos dele; e se o próprio Bakhtyar aparece no site
9. Pedir avaliações aos clientes de indicação e criar o Google Business Profile
10. Quais módulos futuros (se algum) quer orçar
11. Domínio (ex.: z2auto.ca: verificar disponibilidade) e e-mail profissional
12. Sons no site: manter como opção ou remover

## Arquivos
```
index.html            página
css/style.css         estilos (tokens da marca no :root)
js/hero.js            canvas do hero (para fora da tela e em aba oculta; quadro fixo com reduced-motion)
js/main.js            menu, HUD, travelling, formulário demo, botão de som
js/sound.js           efeitos sintetizados (WebAudio); nada é criado antes do clique em "Sound on"
assets/               favicon, apple-touch-icon, og-image
brand/                guia de marca, logos SVG/PNG, zip, README
tools/                scripts que geram o logo e os PNG
```

## Testes feitos (14 dez 2026)
- Desktop 1440×900 e mobile 390×844 (Chromium headless), capturas revisadas
- Teclado: ordem de Tab, skip link, foco visível, menu mobile com Esc, erros do formulário anunciados (`aria-invalid` + `aria-describedby` + `role=status`)
- `prefers-reduced-motion`: sem travelling, giro, reveal ou animações; hero vira quadro fixo; "Up close" vira lista vertical
- Contraste (WCAG): texto principal 17:1, secundário 6,5:1, botão 6,2:1, campos com borda ≥3:1
- Links: todas as âncoras internas e arquivos do guia/kit existem
- Performance: sem imagens pesadas no site (arte em SVG/canvas); canvas limitado a DPR 1,5 e pausado fora da tela

**Limitação do teste:** o ambiente de teste não acessava o Google Fonts. As capturas usaram uma fonte condensada substituta, mais larga que a Saira Condensed. No navegador real a tipografia fica mais estreita. Conferir uma vez no celular antes da reunião.
