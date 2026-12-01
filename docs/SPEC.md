# Cidró Café Bar · Landing (Fase 1) · Especificação para implementação

Construa a landing page e o cardápio digital do **Cidró Café Bar** (Chapecó/SC). Este documento é a especificação completa e autossuficiente: siga-o à risca. Quando algo não estiver especificado, escolha a opção mais simples e leve, e registre a decisão em `DECISIONS.md`.

Referência visual (pode exigir login; se não abrir, este documento basta): https://claude.ai/artifact/Q3xGzfhst5XwuXJiLcoM99

---

## 1. Contexto

- Café-bar montado só com peças de época (louças garimpadas em antiquários). Estética **teatral e antiga**: a página é encenada como uma peça, em 6 atos, com cortina de veludo, ornamentos barrocos e a virada da tarde (papel creme) para a noite (vinho escuro).
- Hoje o cardápio é um PDF no Drive, acessado por bit.ly. O site substitui isso.
- **Fase 1 = landing + cardápio.** Sem painel, sem backend, sem banco de dados. O cardápio é um JSON versionado no repositório. A fase 2 (painel interno + fila de pedidos) virá depois: o modelo de dados já deve servir para ela.
- Não há fotos profissionais. Onde houver foto, use placeholder (ver §9).

## 2. Stack (não troque sem registrar o motivo)

| Camada | Escolha |
| --- | --- |
| Framework | Astro 5, saída estática (SSG), TypeScript strict |
| Estilo | CSS puro com custom properties + estilos escopados do Astro. **Sem Tailwind, sem UI kit.** |
| Animação | GSAP 3 + ScrollTrigger; Lenis (só desktop) |
| Transições | View Transitions do Astro (`<ClientRouter />`) |
| Dados | `src/data/menu.json` validado com Zod no build |
| Fontes | Auto-hospedadas via `@fontsource/pinyon-script`, `@fontsource/cormorant-sc`, `@fontsource/cormorant-garamond` (subset latin) |
| Deploy | Cloudflare Pages (saída estática) |
| Verificação | Playwright (screenshots e testes de fluxo), Lighthouse CI |

O GSAP é gratuito, inclusive para uso comercial e com todos os plugins. Mesmo assim, carregue só `gsap` e `ScrollTrigger`.

## 3. Estrutura

```
src/
  data/menu.json            # cardápio da estação (fonte única)
  data/schema.ts            # Zod: Season, Section, Item, Variant, Agenda
  lib/agenda.ts             # próximas datas de rodízio e brunch
  lib/hours.ts              # "aberto agora" e momento atual (America/Sao_Paulo)
  lib/whatsapp.ts           # monta links wa.me com mensagem pronta
  motion/tokens.ts          # easings e durações (espelho das CSS vars)
  motion/curtain.ts         # Ato 1
  motion/wall.ts            # Ato 2
  motion/piece.ts           # Ato 3
  motion/daynight.ts        # Ato 4
  motion/reveal.ts          # entradas simples (Atos 5 e 6)
  components/               # Curtain, Ornament, MenuItem, Tabs, InviteCard, Placeholder...
  layouts/Base.astro
  pages/index.astro
  pages/cardapio.astro
  pages/cardapio/print.astro   # versão para gerar PDF
  styles/tokens.css
public/assets/              # logo-wine.png, logo-cream.png, orn-wine.png, orn-gold.png
```

## 4. Tokens de design

```css
:root {
  /* cor */
  --papel: #F2E8D5;        /* fundo da tarde */
  --tinta: #460002;        /* vinho do logo: texto sobre papel */
  --veludo: #6B0E16;       /* cortina, botão primário na tarde */
  --veludo-escuro: #3a0408;
  --noite: #1C0809;        /* fundo do bar */
  --creme: #EFE2CB;        /* texto sobre noite */
  --ouro: #C4A271;         /* acentos, só sobre a noite */

  /* tema ativo (trocado pelo Ato 4 e pelas abas do cardápio) */
  --bg: var(--papel);
  --fg: var(--tinta);
  --acc: var(--tinta);
  --rule: rgb(70 0 2 / 0.4);

  /* tipo */
  --f-script: 'Pinyon Script', cursive;            /* só títulos curtos */
  --f-caps: 'Cormorant SC', serif;                 /* nomes de pratos, rótulos, botões; letter-spacing .14–.42em */
  --f-text: 'Cormorant Garamond', Georgia, serif;  /* texto; descrições em itálico */

  /* movimento */
  --ease-palco: cubic-bezier(0.65, 0, 0.35, 1);    /* cortina, troca de tema */
  --ease-entrada: cubic-bezier(0.22, 1, 0.36, 1);
  --ease-saida: cubic-bezier(0.55, 0, 1, 0.45);
  --dur-micro: 200ms;
  --dur-cena: 500ms;
  --dur-ato: 1400ms;
}
.noite { --bg: var(--noite); --fg: var(--creme); --acc: var(--ouro); --rule: rgb(196 162 113 / 0.45); }
```

Regras visuais:
- **Uma tinta por vez:** vinho sobre papel na tarde, creme e ouro sobre a noite. Nenhuma outra cor.
- Preços com `font-variant-numeric: oldstyle-nums`; nome e preço ligados por pontilhado (`border-bottom: 1px dotted var(--rule)` num span flex:1).
- Molduras com filete duplo: `border` + `outline` com `outline-offset: 6px`.
- Cantos retos. Sem sombra em cartões, sem gradiente decorativo, sem glassmorphism, sem emoji e sem ícones genéricos (Lucide/Heroicons). Se precisar de ícone, faça SVG de traço no estilo dos ornamentos.
- Botões: altura mínima de 48 px, `--f-caps` 600, `letter-spacing: .2em`. Primário = fundo cheio; secundário = filete duplo.
- Ornamentos e logo vêm de `public/assets/` (PNGs extraídos do cardápio original). Tarefa extra: vetorize `orn-wine.png` em SVG (potrace ou manualmente) para permitir o efeito de traço do Ato 1. Se o resultado ficar ruim, use máscara com `clip-path` revelando o PNG da esquerda para a direita e registre a decisão.

## 5. A landing: 6 atos

Ordem e fundo: Ato 1 (noite/palco) → Atos 2–3 (papel) → Ato 4 (vira papel→noite) → Atos 5–6 e rodapé (noite).

Cabeçalho: links Cardápio · A Casa · Agenda · Visite e o status "Aberto agora · bar até 23h" (de `lib/hours.ts`; fora do horário: "Fechado · abre terça às 15h"). O cabeçalho fica sobre o palco no Ato 1 e vira barra fixa mínima (logo pequeno e os links) depois dele.

### Ato 1 · Abertura (forte)
Conteúdo: sanefa de veludo no topo (faixa de 54 px + franja recortada), duas cortinas laterais, logo creme central (máx. 440 px), rótulo "Ato I · Sobe o pano", título em script "Reviver o passado para celebrar o presente", subtítulo, botões "Ver o cardápio" e "Reservar uma mesa", ornamento dourado e o aviso "Role para entrar".

Cortinas: `repeating-linear-gradient(90deg, #3a0408 0, #6B0E16 22px, #8a1a22 34px, #6B0E16 46px, #3a0408 68px)`, largura `clamp(36px, calc(19vw - 20px), 280px)` quando abertas, `clip-path` com o recolhido do tecido na altura de 52%.

Motion (`motion/curtain.ts`):
```ts
const tl = gsap.timeline({ defaults: { ease: 'power3.inOut' } });
tl.set('.curtain', { width: '50vw' })                         // começa fechada
  .to('.curtain', { width: openWidth, duration: 1.4 })         // abre
  .to('.curtain .fold', { skewY: (i) => (i % 2 ? 1.5 : -1.5), duration: .5, yoyo: true, repeat: 1, stagger: .04 }, '<.6') // balanço
  .from('.logo', { opacity: 0, filter: 'blur(8px)', duration: .6, ease: 'power2.out' }, '-=.8')
  .add(drawOrnament(), '-=.4');                                // traço do centro para fora
```
- Total ≤ 1,6 s. Pulável com clique, tecla ou scroll (`tl.progress(1)`).
- Roda **só na primeira visita da sessão** (`sessionStorage`). Quem entra direto em `/cardapio` nunca vê a cortina.
- Saída (Ato 1→2): ScrollTrigger com scrub em ~40 vh; as cortinas recolhem até virar moldura estreita das laterais. No celular, elas somem.
- O LCP é o logo: ele precisa estar no HTML, visível sem JS. A cortina é só uma camada por cima.

### Ato 2 · A história (médio) · fundo papel
Conteúdo: rótulo "Ato II · O garimpo", título script "Nossa história", ornamento vinho, texto (abaixo), assinatura script "Jardel e Vitor". Em volta, 8 louças recortadas em formatos variados (ovais, arcos com `border-radius: 999px 999px 8px 8px`, círculos).

Texto:
> O Cidró nasceu do amor por louças e objetos de decoração. Garimpando em antiquários e feiras, sem pressa, fomos juntando peça por peça até ter um café-bar inteiro de época.
>
> O nome vem do capim-cidró: o chá e o mate doce na casa da avó, o aroma que traz aconchego e aquece a alma.
>
> *Paredes repletas, onde o vazio não encontra lugar.*

Motion (`motion/wall.ts`): pin da seção por 150 vh. O texto fica parado no centro enquanto as louças entram de fora da tela e se encaixam na parede.
- Cada peça tem `data-depth` de 0 a 3. A profundidade define a distância de origem, a velocidade de parallax e a sombra (`drop-shadow` maior para mais perto).
- Cada peça tem `x`, `y` e `rotate` de origem próprios (±12°), assentando em 0. Use `scrub: 0.6` e um stagger pelo índice.
- Celular: sem pin. A parede vira grade simples e cada peça entra ao aparecer (IntersectionObserver, `--dur-cena`, `--ease-entrada`).

### Ato 3 · A peça (forte) · fundo papel
Conteúdo: à esquerda, o rótulo "Ato III · A peça", o título script "Cada xícara tem uma história", um parágrafo e uma `<dl>` com Peça / Origem / Época (valores `[NOME DA PEÇA]`, `[ONDE FOI GARIMPADA]`, `[DÉCADA APROXIMADA]`). À direita, a vitrine: um círculo de até 520 px com filete duplo (`outline-offset: 10px`), contendo a peça.

Pseudo-3D (`motion/piece.ts`), **sem Three.js nesta fase**:
- A peça é composta por 4 camadas PNG empilhadas (sombra, pires, corpo, alça) dentro de um container com `perspective: 900px`.
- Com o cursor: inclinação até 8° (`rotateX`/`rotateY`), com cada camada deslocada em `translateZ` diferente. Suavize com `gsap.quickTo` (0,4 s).
- Com o scroll (pin de 100 vh): `rotateY` de −12° a 12° e uma luz quente (radial-gradient sobreposta com `mix-blend-mode: soft-light`) que acompanha a rotação.
- Celular: use DeviceOrientation, só depois de um toque do usuário (permissão no iOS). Sem permissão, a peça fica parada.
- Deixe a interface `PieceRenderer` pronta para trocar por Three.js + glTF na fase 2, carregado por IntersectionObserver.

### Ato 4 · Os momentos (forte) · vira papel → noite
Conteúdo: rótulo "Ato IV · Da tarde à noite", título "A casa em três tempos" e três cartões:

| Cartão | Fundo | Horário | Texto | Link |
| --- | --- | --- | --- | --- |
| Tarde | papel | Terça a sábado · a partir das 15h | Cafés, chás servidos no bule, toasts e doces. O crème brûlée leva capim-cidró. | Cardápio da tarde → `/cardapio#tarde` |
| Jantar | veludo | Terça a sexta · das 19h às 22h30 | Polvo na manteiga de ervas, confit de pato, risotos e massas feitas na casa. | Menu do jantar → `/cardapio#jantar` |
| Bar | noite | Terça a sábado · até as 23h | Coquetéis autorais, como o Cidró com espuma de capim-cidró, e uma carta de vinhos e espumantes. | Carta do bar → `/cardapio#bar` |

Motion (`motion/daynight.ts`): ao longo de ~80 vh de scroll, interpole as custom properties `--bg`, `--fg`, `--acc` e `--rule` **do documento inteiro** de papel para noite. O ouro "acende" (opacity de 0 a 1 nos acentos) no último terço.
- Implemente primeiro com CSS scroll-driven animations (`animation-timeline: view()` + `@property` registrando as cores). Use ScrollTrigger como fallback quando `CSS.supports('animation-timeline: view()')` for falso.
- Reduced motion: troca direta, sem interpolação.

### Ato 5 · Agenda (calmo) · noite
Dois cartões-convite com filete duplo dourado:
- **Rodízio de massas e risotos**: próxima data calculada, "19h30 às 23h · R$96 por pessoa", texto "Sorrentino, ravioli, gnocchi, lasanha e cinco risotos, com aperitivos. Em sábados alternados.", botão "Reservar o rodízio".
- **Brunch**: próxima data calculada, "11h às 14h · [PREÇO]", texto "Um convite a desacelerar. Buffet compartilhado para toda a família, no 2º domingo de cada mês.", botão "Reservar o brunch".

Motion: entrada ao aparecer (y 24 px → 0, opacity, `--dur-cena`) e filete desenhado (`clip-path` 0→100% em 0,5 s).

### Ato 6 · Visite (calmo) · noite
Conteúdo: endereço (R. Borges de Medeiros, 312-E, Maria Goretti, Chapecó/SC, 89801-350), tabela de horários com pontilhado, botões WhatsApp / @cidrocafebar / Como chegar (link do Google Maps), e à direita o mapa.

Horários:

| Dia | Horário |
| --- | --- |
| Terça a sexta | 15h às 23h |
| Sábado, café e bar | 15h às 18h30 |
| Sábado, rodízio (alternados) | 19h30 às 23h |
| 2º domingo, brunch | 11h às 14h |

- Mapa: imagem estática estilizada (sépia e vinho) com o pin desenhado. **Não embutir iframe do Google Maps.**
- Rodapé: ornamento dourado, "Com carinho, Jardel e Vitor" em script, nome e cidade.
- Motion: o mapa entra em fade; ao chegar ao fim da página, as cortinas fecham 10% nas laterais, encerrando a "peça". No celular, sem cortina.

## 6. Cardápio (`/cardapio`)

### Dados
Extraia o cardápio do PDF `docs/Menu_Cidro_Inverno_2026.pdf` (coloque-o no repositório) para `src/data/menu.json`. Corrija na migração: "Marguetira" → "Margherita", "búfula" → "búfala", "Couvée" → "Cuvée".

```ts
// schema.ts (resumo)
Item = { id, name, description?, price: number, variants?: {label, price}[], tags?: ('sem-gluten'|'vegano'|'autoral'|'serve-2')[], glass?: string, origin?: string }
Section = { slug, title, moment: 'tarde'|'petiscos'|'jantar'|'bar', available?: {from, to}, items: Item[] }
Season = { season: 'inverno-2026', sections: Section[],
  rodizio: { anchor: '2026-12-05', everyDays: 14, price: 96, from: '19:30', to: '23:00', skip: string[], menu: {massas: string[], risotos: string[], aperitivos: string[]} },
  brunch: { rule: 'second-sunday', from: '11:00', to: '14:00', price: number | null } }
```
- `variants` cobre chá individual/bule (12/42), vinho taça/garrafa e adicionais (leite vegetal +4, chantilly +3).
- O asterisco do PDF vira a tag `sem-gluten`; os drinks Cidró, Margot, Amélie, Charlotte e Minerva levam `autoral`.
- Lista do rodízio — Massas: Sorrentino caprese, Ravioli de nozes e ricota, Ravioli 4 queijos, Sorrentino de cabotiá, Carbonara, Lasanha à bolonhesa, Conchiglione de ricota e figo, Gnocchi com iscas de mignon e gorgonzola, Rondelli de espinafre. Risotos: Frango com tomate seco e salsa, Camarão com coco, Queijos com salmão, Carne seca e gorgonzola, Cogumelos e alho-poró. Aperitivos: Frango à passarinho, Mandioquinha com bacon, Almofadas de queijo gouda, Arancini de salmão.
- Escreva testes (Vitest) para `lib/agenda.ts`: o próximo rodízio a partir de 05/12/2026 a cada 14 dias, respeitando `skip`; o 2º domingo do mês (13/12/2026, 10/01/2027); fuso America/Sao_Paulo.

### Página
- Abas por momento: Tarde · Petiscos · Jantar · Bar. Ao abrir, ative a aba do momento atual (`lib/hours.ts`; fora do horário, Tarde). Deep link via hash (`#bar`).
- Tarde e Petiscos usam o tema papel; Jantar e Bar, o tema `.noite`. A troca de aba usa View Transition: o conteúdo desliza 24 px e esmaece, as cores interpolam em 0,8 s com `--ease-palco` e o título em script se revela com máscara da esquerda para a direita.
- Índice de categorias: lateral fixo no desktop e barra rolável no celular, com scroll-spy.
- Busca local (filtro em memória, sem acentos/caixa) e filtros por tag.
- Item: nome em `--f-caps`, chip "autoral" quando houver, pontilhado e preço; descrição em itálico. Clicar abre `<dialog>` nativo com `@starting-style` e o nome compartilhado via `view-transition-name`. Nos drinks, o cartão mostra o desenho do copo (SVG de traço).
- Bloco do rodízio no fim: "Próximo: sábado, DD/MM · 19h30 às 23h · R$96 por pessoa" + botão WhatsApp.
- **Zero JS de animação nesta página além das View Transitions.** Ela abre pelo QR da mesa, no 4G.
- `/cardapio/print`: versão em papel, A5, sem abas, para gerar o PDF da estação (`npm run pdf` com Playwright `page.pdf()`).
- Home → `/cardapio`: o logo voa até o cabeçalho (`view-transition-name: logo` nas duas páginas, 0,6 s).

## 7. WhatsApp e reserva

`lib/whatsapp.ts`: `https://wa.me/5549984000101?text=<encodeURIComponent(msg)>`.
- O botão "Reservar" expande em linha (sem modal) para um mini-formulário: tipo (Mesa / Rodízio / Brunch), data, horário, pessoas. Ele monta a mensagem e abre o WhatsApp. Ex.: "Olá! Gostaria de reservar o rodízio de sábado, 05/12, para 4 pessoas, às 20h."
- Sem JS, o botão vira um link direto para o wa.me sem texto.

## 8. Regras de motion (obrigatórias)

1. Anime só `transform`, `opacity`, `clip-path`, `filter` (pontual) e custom properties de cor. Nunca `width`/`height`/`top`/`box-shadow` em loop. A exceção é a largura da cortina, numa única camada com `will-change`; prefira `scaleX` se o tecido não deformar.
2. Use `gsap.matchMedia()` para separar desktop (`min-width: 900px` e `pointer: fine`), celular e `prefers-reduced-motion: reduce`. Cada contexto faz o cleanup do anterior.
3. Pins: no desktop, só Ato 2 (150 vh) e Ato 3 (100 vh). No celular, **nenhum pin**.
4. Lenis só no desktop, integrado ao ticker do GSAP (`lenis.on('scroll', ScrollTrigger.update)`). No celular, o scroll é nativo. Nada de scroll-jacking: a roda do mouse sempre move a página.
5. **Progressive enhancement:** sem JS, tudo está visível na posição final. Estados iniciais de animação só são aplicados por JS (classe `.js-motion` no `<html>`).
6. Reduced motion: sem cortina (cena já aberta, fade de 0,3 s), sem pin, sem parallax, sem inclinação; parede já montada; troca de tema direta.
7. Microinterações (só em hover/focus, `--dur-micro`):
   - sublinhado em arabesco que se desenha nos links;
   - o pontilhado do item do cardápio "corre" no hover;
   - o ponto do status "Aberto agora" pulsa como chama de vela (2,4 s, opacity 0,6–1);
   - lupa de antiquário sobre fotos (1,4x, só com `pointer: fine`).
8. Foco visível em tudo (`outline: 2px solid var(--acc); outline-offset: 3px`), alvos de toque ≥ 44 px e contraste AA nos dois temas.

## 9. Placeholders de foto

Componente `<Placeholder shape="oval|arch|circle|rect" label="..."/>`: borda tracejada 1px `var(--rule)` e o rótulo em itálico. Lista: xícara floral, bule, prato pintado, açucareiro, pires dourado, licoreira, leiteira, taça de cristal (Ato 2); a peça emblemática em 4 camadas (Ato 3); mesa da tarde, prato do jantar à luz de vela, drink Cidró com espuma (Ato 4); mapa (Ato 6). Centralize os caminhos em `src/data/media.ts`, para trocar tudo num lugar só quando as fotos chegarem. Toda foto real recebe o mesmo tratamento: tons quentes, preto puxado para o vinho, grão e vinheta. Faça um filtro CSS ou um script `sharp` no build.

## 10. SEO

- JSON-LD `Restaurant` (+ `BarOrPub`) com endereço, geo, `telephone`, `servesCuisine`, `hasMenu: /cardapio`, `acceptsReservations` e `openingHoursSpecification`.
- Para o rodízio e o brunch, `Event` com a próxima data.
- `<title>`/description em pt-BR, Open Graph com imagem 1200×630 (logo creme sobre veludo) e `lang="pt-BR"`.
- `/cardapio` totalmente indexável (HTML estático com todos os itens).
- Redirecionamento: documente no README como apontar o bit.ly atual para `/cardapio`.

## 11. Orçamento e critérios de aceite

| Métrica (Lighthouse mobile, 4G simulado) | Meta |
| --- | --- |
| LCP | < 2,5 s |
| INP | < 200 ms |
| CLS | < 0,05 |
| JS de animação (gzip) | ≈ 50 KB, carregado depois do primeiro paint |
| Imagens da home | < 900 KB (AVIF/WebP, `srcset`) |
| `/cardapio` | Performance ≥ 95, zero GSAP |
| Acessibilidade | ≥ 95 nas duas páginas |

Antes de dar por pronto:
- [ ] Screenshots Playwright em 390, 768 e 1440 px da home (em cada ato) e do cardápio (cada aba), salvos em `docs/screens/`.
- [ ] Teste com `prefers-reduced-motion: reduce` emulado: nenhuma animação de pin, parallax ou cortina.
- [ ] Teste sem JS: home e cardápio legíveis e navegáveis.
- [ ] Testes de `agenda.ts` e `hours.ts` passando.
- [ ] Lighthouse dentro das metas, com o relatório salvo em `docs/`.
- [ ] `DECISIONS.md` com cada desvio desta especificação.

## 12. Ordem de trabalho

1. Setup (Astro, tokens, fontes, layout base, assets) e o `menu.json` com schema e testes.
2. `/cardapio` completo e estático, com abas, temas e View Transitions. É a entrega mais importante: tem que funcionar sozinha.
3. Landing estática, com os 6 atos sem animação e placeholders.
4. Motion na ordem: Ato 4 (tema) → Ato 1 (cortina) → Ato 2 (parede) → Ato 3 (peça) → entradas dos Atos 5–6 → microinterações.
5. SEO, PDF de impressão, verificação e relatório.

Ao fim de cada etapa, rode o build e os screenshots, e me mostre antes de seguir.
