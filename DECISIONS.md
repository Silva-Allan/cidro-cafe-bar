# Decisões e desvios da especificação

Cada item: o que a especificação pedia, o que foi feito e por quê.

## Etapa 1 · Setup e dados

1. **Imagens em `src/assets/`, não em `public/assets/`.** A especificação põe logo e ornamentos em `public/assets/`. Arquivos em `public/` não passam pelo otimizador do Astro, e o logo é o LCP (PNGs de 175 a 290 KB). Em `src/assets/`, o `astro:assets` gera WebP/AVIF com `srcset`: o logo vinho caiu de 282 KB para 20 KB (1x) e 61 KB (2x). O `public/` fica para arquivos que precisam de URL fixa (favicon, imagem OG).
2. **Zod 3, não Zod 4.** O Astro 5 usa Zod 3 internamente; manter a mesma versão evita duas cópias no build. O Zod só roda no build e nos testes e nunca vai para o navegador.
3. **`site` provisório: `https://cidrocafebar.com.br`.** O domínio final não foi informado. Ele só afeta canonical, OG e sitemap; troque em `astro.config.mjs`.
4. **Campos extras no schema.** `Section.note` (linha de apoio como "Acompanham folhas verdes") e `Section.extras` (adicionais da seção inteira: leite vegetal +4, chantilly +3). A especificação punha os adicionais em `variants`, mas eles valem para todos os cafés, não para um item. A fase 2 lê `extras` como opcionais do pedido.
5. **Vinhos: `variants` com uma só entrada.** O PDF mostra apenas a taça dos dois Tre Fradéi e apenas a garrafa dos demais (não existe taça e garrafa do mesmo vinho). Cada vinho tem `variants: [{label: 'Taça'|'Garrafa'}]`, e a tela mostra isso como nota ("garrafa · Brasil"). Quando a casa vender o mesmo rótulo em taça e garrafa, basta acrescentar a segunda variante.
6. **`Item.price` com variantes = menor preço.** O schema valida isso. Serve como "a partir de" e para ordenar.
7. **`Item.glass` é enum** (`coupe`, `rocks`, `highball`, `taca`, `flute`, `martini`...), para mapear um SVG de copo por tipo. Os copos foram atribuídos por convenção de coquetelaria; **confirmar com a casa**.
8. **Distribuição dos momentos (abas).**
   - Tarde: cafés, chás, toasts, saladas, sandubas, crepes, doces, refrescos.
   - Petiscos: para compartilhar.
   - Jantar: menu do jantar (19h–22h30).
   - Bar: drinks, cervejas, vinhos brancos, rosés e tintos, espumantes, doses.

   Doces e refrescos ficam na Tarde porque o Ato 4 descreve a tarde como "toasts e doces".
9. **Crepes ganharam nome.** No PDF são três crepes só com descrição. Nomes dados: "Crepe de gorgonzola e carne", "Crepe de frango", "Crepe de muçarela e pesto". **Confirmar com a casa.**
10. **Correções além das três pedidas** (padronização, sem mudar o sentido): "mussarela" → "muçarela"; "Jack Daniels's" → "Jack Daniel's"; "12/18/21 years" → "anos"; hífens de "limão-siciliano", "capim-cidró", "tomate-cereja", "alho-poró", "batata-doce"; "saute" → "sauté". "Capuccino" ficou como no PDF (grafia da casa).
11. **Origem dos vinhos** lida das bandeiras do PDF. Casa Valduga Origem (rosé e merlot) aparece com bandeira do Chile no impresso e foi mantida assim; **conferir com a casa**.
12. **"Momento atual" do cardápio** (`currentMoment`): ter–sex, tarde até 19h, jantar 19h–22h30, bar 22h30–23h; sábado, tarde até 18h30 e bar depois; fora do horário, tarde (como pede a especificação). Domingo de brunch abre na Tarde.
13. **Status do cabeçalho** também cobre sábado ("café e bar até 18h30"), rodízio ("Rodízio agora · até 23h") e brunch ("Brunch agora · até 14h"). Quando fechado, informa a próxima abertura real ("abre hoje às 19h30", "abre amanhã às 11h" quando o dia seguinte é de brunch).
14. **Rodízio antes da âncora:** sábados anteriores a 05/12/2026 não contam como dia de rodízio.
15. **Página de ensaio removida.** O guia de fundamentos da etapa 1 não faz parte do site. Entre as etapas 2 e 3, `/` redirecionou para `/cardapio`; o redirecionamento saiu quando a landing ficou pronta.

## Etapa 2 · Cardápio

16. **View Transitions nativas, sem `<ClientRouter />`.** A especificação pede o `ClientRouter` do Astro. Em vez dele, a página usa a View Transition nativa entre documentos (`@view-transition { navigation: auto }` no CSS) e `document.startViewTransition` nas abas. Motivos:
    - o `/cardapio` fica sem os 4,5 KB gzip do roteador (ele abre pelo QR, no 4G);
    - a landing com GSAP não precisa reinicializar ScrollTrigger a cada troca de página;
    - o voo do logo (`view-transition-name: logo`) funciona igual no Chrome/Edge e no Safari 18.2+.

    No Firefox, a navegação é instantânea, sem animação.
17. **Aba inicial decidida antes da primeira pintura.** Um script inline de cerca de 0,6 KB no `<head>` escolhe a aba (hash ou horário de São Paulo) e marca `<html data-moment>`, e o CSS mostra só aquele painel. Isso evita CLS. A regra de horário (`momentAt`) é uma função pura que o script embute como texto; um teste garante que ela continua autocontida.
18. **Hash da aba sem rolar a página.** Com JS, os painéis trocam `id="bar"` por `id="painel-bar"`. No Chromium, `history.replaceState` com um hash que bate num id rola até o elemento, e a busca e as abas sumiriam do topo. Sem JS, os ids originais continuam e os links de aba pulam até cada painel.
19. **Sem JS, todas as abas empilhadas,** cada uma no seu tema de fundo, nesta ordem: tarde, petiscos (papel), jantar, bar (noite). Busca, filtros, índice e botão de detalhe só aparecem com JS.
20. **Busca entre abas.** A busca filtra a aba ativa. Quando não há resultado nela, o estado vazio aponta as outras abas com resultados (ex.: "Em outras abas: Bar (3)").
21. **Abas como links com `aria-current`,** não `role="tablist"`. São links de verdade (`#bar`) que funcionam sem JS; as setas ← → trocam de aba como numa tablist.
22. **Botão fixo "Reservar pelo WhatsApp" no celular,** como na referência visual. Mensagem genérica; o formulário de reserva em linha (§7) entra na landing.
23. **Bloco do rodízio** com a lista do que é servido num `<details>`, e data e link recalculados no navegador (o HTML estático teria a data do build).
24. **JS do cardápio:** 3,2 KB gzip (abas, busca, filtros, scroll-spy, diálogo, status). Nenhuma animação em JS: a troca de aba, o pontilhado que corre e o diálogo são CSS e View Transitions.

## Etapa 3 · Landing estática

25. **Ato 4 estático:** enquanto a interpolação de cores pela rolagem (etapa 4) não existe, o fundo do Ato 4 vira de papel para noite com um degradê atrás dos cartões (`.virada`). É o estado final esperado, não um degradê decorativo; a etapa 4 substitui pela troca das custom properties do documento.
26. **Cartão do Jantar em veludo** com texto creme. A regra "ouro só sobre a noite" se mantém: no veludo, o acento é creme.
27. **Ato 2:** no desktop, 4 louças soltas ao redor do texto e 4 numa fileira abaixo, como na referência. No celular, grade de 2 colunas acima e abaixo do texto.
28. **Barra fixa compacta** (logo pequeno + links) aparece depois do Ato 1 via IntersectionObserver; sem JS ela não existe e o cabeçalho do palco basta.
29. **Formulário de reserva:**
    - para rodízio e brunch, a data é uma lista com as próximas datas válidas, em vez de um calendário livre, para não aceitar dias sem evento;
    - para mesa, o campo de data abre no próximo dia aberto que ainda tenha horário, com pelo menos 1 h de antecedência;
    - os horários seguem o funcionamento (sábado, mesa só à tarde);
    - uma prévia mostra a mensagem exata antes de abrir o WhatsApp.
30. **Mapa:** placeholder com link para o Google Maps (busca pelo endereço). Sem iframe, como pede a especificação.
31. **Tratamento de foto** já está no CSS (`.foto`: sépia leve, contraste, vinheta vinho). O grão fica para o script `sharp`, quando houver fotos reais.

## Etapa 4 · Motion

32. **Cortina fechada no primeiro paint, sem JS de animação.** Um script inline de cerca de 0,3 KB no `<head>` marca `html.cortina` na primeira visita da sessão (e não com reduced motion), e o CSS desenha a cortina fechada desde o início. Sem isso, a página apareceria aberta, fecharia quando o GSAP carregasse e abriria de novo. O logo (LCP) é pintado normalmente por baixo da cortina. Se o JS de motion não chegar, uma animação CSS abre a cortina sozinha em 2,5 s.
33. **JS de motion por `import()` dinâmico depois da primeira pintura:** logo na primeira visita (a cortina espera por ele); nas demais, em `requestIdleCallback`. O pacote tem 54 KB gzip (GSAP + ScrollTrigger + Lenis), contra a meta de cerca de 50 KB. O `/cardapio` não carrega nada disso.
34. **Ornamento sem vetorização.** Não havia `potrace` no ambiente, e vetorizar o arabesco à mão não ficaria fiel. O traço do Ato 1 usa a alternativa prevista na especificação: máscara `clip-path` revelando o PNG do centro para as pontas, que acompanha o desenho do ornamento.
35. **Duração da abertura.** Com o balanço escalonado das 24 dobras, a linha do tempo da especificação passa de 1,6 s; ela é comprimida (`timeScale`) para caber no limite.
36. **Recolhido da cortina:** fechada, o tecido fica reto (sem o recolhido a 52%, que abriria um losango no meio); o `clip-path` interpola junto com a largura na abertura.
37. **Virada do Ato 4.** Interpolar papel→noite em linha reta passa por um cinza lamacento e deixa o texto (também interpolado) ilegível no meio. Por isso:
    - o fundo passa rápido pelos tons médios, por um sépia quente;
    - a tinta do texto troca de vinho para creme exatamente no meio, sem tom intermediário.

    O fallback em ScrollTrigger (navegadores sem `animation-timeline`) segue a mesma curva.
38. **Ouro que acende:** além do `--acc` que já vira ouro, um ornamento dourado abaixo dos cartões do Ato 4 ganha opacidade no último terço (`--ouro-on`).
39. **Fim da peça:** as cortinas fecham até 10% das laterais, mas nunca além da margem do conteúdo (75rem centrado), para não cobrir o texto do Ato 6.
40. **Ato 3 sem fotos:** as 4 camadas aparecem desenhadas a traço tracejado (sombra, pires, corpo, alça), para o efeito 3D se ler enquanto as fotos não chegam. O `PieceRenderer` tem a implementação `CssLayersRenderer`; um `ThreeRenderer` da fase 2 só precisa implementar `tilt`, `turn` e `destroy`.
41. **Lupa de antiquário** pronta, mas inativa: só age sobre `img.foto` (fotos reais) e com ponteiro fino.
42. **Sublinhado em arabesco:** máscara SVG de onda recortada por `clip-path`, nos links do cabeçalho e nos links dos cartões do Ato 4.
43. **Screenshots estáticos** (`npm run screens`) usam reduced motion e pulam a abertura, para mostrar o estado final de cada ato. As animações têm verificação e capturas próprias: `npm run verify:motion` → `docs/screens/motion/`.

## Etapa 5 · SEO, impressão, verificação

44. **Coordenadas (`geo`) no JSON-LD:** ficaram vazias até a casa confirmar o ponto (ver 77); um ponto inventado seria pior que nenhum. Agora estão preenchidas.
45. **Eventos com várias datas.** Em vez de só "a próxima data", o JSON-LD lista os próximos 4 rodízios e 3 brunches (`FoodEvent`), para o dado continuar válido entre um build e outro. Recomendado: rebuild semanal (README).
46. **Imagem OG gerada no build** (`src/pages/og.png.ts`, sharp): logo creme sobre noite, dobras de veludo nas laterais e filete duplo dourado. Nenhum binário no repositório.
47. **`sitemap.xml` e `robots.txt` como endpoints** (sem `@astrojs/sitemap`): são só duas páginas. `/cardapio/print` fica fora do índice.
48. **CSS embutido no HTML** (`inlineStylesheets: 'always'`): os dois CSS bloqueantes custavam cerca de 280 ms no 4G simulado.
49. **Fontes de reserva com métricas ajustadas.** Para cada fonte web há uma reserva local (Times New Roman / Liberation Serif / Tinos) com `size-adjust`, `ascent-override` e `descent-override` medidos no Chromium. A troca de fonte quase não mexe no layout. O cardápio também pré-carrega as duas fontes mais usadas.
50. **Cortina por `transform`, não `width`.** A especificação permite animar a largura da cortina, mas o navegador conta isso como deslocamento de layout (CLS 0,058 na home). Cada cortina agora tem 50vw fixos e desliza para fora (`translateX`); o recolhido do tecido vira a variável registrada `--rc`. É a alternativa sem deformação que a especificação prefere.
51. **Busca do cardápio visível desde a primeira pintura.** Ela ficava `hidden` até o JS rodar, e aparecer empurrava o painel (CLS 0,13). Agora é escondida só por `html:not(.js)`, porque a classe `js` entra no `<head>`.
52. **Logo do palco em AVIF (WebP de reserva), só em 300 px e 815 px (original).** Em arte de traço, as versões redimensionadas comprimem pior: o AVIF de 600 px pesava 67 KB e o de 815 px, 37 KB.
53. **INP** não é medido pelo Lighthouse de navegação. O equivalente de laboratório é o TBT: 0 ms na home e 70 ms no cardápio. A medida real de INP exige dados de campo (CrUX / RUM) depois da publicação.
54. **Lighthouse local, não o Lighthouse CI.** A especificação cita Lighthouse CI; aqui roda o pacote `lighthouse` com o Chromium do Playwright (`npm run lighthouse`), com a mediana de 3 execuções. Ainda não há CI configurado no repositório.
55. **PDF da estação em 13 páginas A5:** capa com horários, um momento por página e seções curtas sem quebra no meio.

## Fotos provisórias (prévia)

56. **Fotos do Instagram da casa no lugar dos placeholders.** Para a prévia, foram usados 5 prints do Instagram do Cidró (~650×860 px), guardados em `src/assets/fotos/originais/`. Ainda não há fotos de bule, leiteira, licoreira, açucareiro nem moldura grande. A parede do Ato 2 passou a mostrar as peças de época que aparecem nas fotos, **recortadas (fundo removido) e soltas na parede**, como pede a especificação ("louças recortadas"):
    - xícara floral, bailarina de porcelana, prato pintado à mão, taça coupe;
    - busto de Davi, colher de prata, talheres de prata, taça de vinho.

    O fundo foi removido com uma ferramenta local (`@imgly/background-removal-node`), rodada fora do projeto: ela é AGPL e não entra nas dependências do site; só os PNGs resultantes ficam em `src/assets/fotos/recortes/`. Na bailarina, a parte do livro foi apagada com uma máscara. Qualquer removedor de fundo serve para as próximas fotos.
57. **Ato 4:** Tarde = chá na xícara floral com crème brûlée; Jantar = taça à luz do candelabro (não havia foto de prato do jantar); Bar = coquetel na taça coupe.
58. **Tratamento por `sharp`, não por CSS** (`npm run fotos`, `scripts/fotos.mjs`). Nas peças recortadas, o tratamento preserva a transparência, não leva vinheta e limpa o resíduo quase transparente das bordas:
    - recorte;
    - tons quentes (o azul cai);
    - preto puxado para o vinho (`linear`, preto → rgb(18, 5, 7));
    - vinheta em multiply e grão determinístico (o mesmo a cada execução).

    O filtro CSS provisório foi removido, para o tratamento não ser aplicado duas vezes.
59. **Resolução.** Os recortes vêm de prints (a colher tem 63×208 px; a bailarina, 210×232) e ficam um pouco suaves em telas 2x. O garfo, claro sobre o mármore claro, saiu translúcido no recorte. As fotos profissionais (peça sobre fundo liso) resolvem isso.
60. **Ato 3 e mapa continuam em placeholder.** A peça do Ato 3 precisa de recortes em camadas (sombra, pires, corpo, alça) feitos a partir de uma foto de estúdio; o mapa precisa de uma arte própria.
61. **Acabamento das peças recortadas** (`scripts/fotos.mjs`):
    - sem grão (em peça pequena e solta ele virava sujeira) e sem nitidez artificial (puxava a cor do fundo antigo para o contorno);
    - descontaminação de cor na borda: nos pixels semitransparentes, a cor do fundo antigo é substituída pela média da própria peça ao redor. Encolher a máscara foi testado e descartado: abria buracos na renda da bailarina e apagava o garfo;
    - o reflexo amarelo da luminária no busto volta ao cinza do gesso;
    - as peças saem do build em qualidade 90 (o padrão é 80).
62. **`optimizeDeps` no Vite** para `gsap`, `gsap/ScrollTrigger` e `lenis`. Como o motion entra por `import()` dinâmico, no `astro dev` o Vite descobria essas dependências tarde, reotimizava e o módulo de animação falhava com "504 Outdated Optimize Dep". No build de produção isso não acontecia. O ajuste temporário de cache (Clear-Site-Data no dev) foi removido.

## Ato III em 3D

63. **Modelo 3D provisório no Ato III:** "England Tea Cup", de chung_the_artist (Sketchfab), licença CC BY 4.0 (detalhes em `docs/3d/LICENCA.md`). É uma xícara de catálogo, não uma peça da casa; o ideal é escanear a xícara real e trocar o arquivo.
64. **Otimização:** de 6,8 MB para 331 KB (texturas em WebP de 1024 px, geometria quantizada, sem simplificar a malha), com `@gltf-transform/cli` rodado fora do projeto. O original fica em `docs/3d/`.
65. **Three.js só quando a vitrine se aproxima** (`IntersectionObserver`, 600 px de margem), num pacote separado de 159 KB gzip; o motion principal continua com 54 KB. O desenho só é refeito quando a pose muda, e para quando a vitrine sai da tela. Sem WebGL, sem JS ou se o carregamento falhar, fica o desenho em camadas.
66. **`PieceHub`:** cursor, giroscópio e rolagem falam com o hub, que repassa ao renderizador ativo (camadas em CSS → 3D). `turn` passou a ser um progresso de −1 a 1: as camadas giram ±12° (especificação); o 3D gira ±25° a partir de uma pose em que a alça fica sempre à vista. Com reduced motion, o 3D aparece parado.
67. **Bug corrigido: no celular, o motion não rodava.** O `gsap.matchMedia` só executa o bloco quando alguma condição declarada bate. Com só `desktop` e `reduce` declaradas, num celular sem reduced motion nada rodava: nem a entrada da parede, nem o giroscópio. A condição `all: 'all'` resolve. `verify:motion` agora confere que o motion do celular rodou de fato, além de não ter pin.
68. **`content-visibility: auto` nos atos abaixo da primeira tela, só no celular.** Libera a banda do 4G para o logo (LCP de 2,6 s para 2,3 s no Lighthouse mobile). No desktop não, porque os pins do GSAP medem essas seções.
69. **Crédito do modelo removido do HTML** (edição manual em `index.astro`; o CSS `.credito` ficou). A CC BY 4.0 exige crédito ao autor enquanto o modelo estiver em uso: recolocar abaixo da vitrine, no rodapé ou numa página de créditos antes de publicar.

## Ato IV (cartões e virada) e Ato V (contagem e reservas)

70. **Virada sem salto de cor e sem texto ilegível.** Interpolar a cor do texto junto com a do fundo faz os dois passarem por um ponto de mesma luminosidade, e o título some. Por isso o fundo muda de forma contínua (por um sépia quente) e o texto na tela (texto do Ato 3, cabeçalho do Ato 4) esmaece (`--tinta-op`), troca de tinta quando está quase invisível e reaparece. A faixa de rolagem ficou mais longa (`cover 18%` → `cover 56%`). Com reduced motion, a troca é direta, sem esmaecer.
71. **Cartões do Ato 4:**
    - entram em sequência (24 px e opacidade, 0,12 s entre eles), e a foto "assenta" de 106% para 100%;
    - no hover (só com ponteiro fino), o cartão sobe 6 px e a foto aproxima para 104%;
    - só `transform` e `opacity`.
72. **Fotos do Ato 4:** recortes refeitos para mostrar a borda e a guarnição das taças (o pé corta um pouco: as taças são mais altas que um quadro 4:3); vinheta mais leve, grão 9 → 5, nitidez discreta e +3% de brilho.
73. **Janela de reservas do rodízio e do brunch** (`reservas` no `menu.json`): abre `abreDiasAntes` dias antes, às `abreAs`, e fecha no início do evento. Padrão: 3 dias, 10h, porque a casa costuma anunciar o rodízio 2 ou 3 dias antes (o horário das 10h segue **a confirmar com a casa**). O fuso é fixo em −03:00, porque o Brasil não tem horário de verão desde 2019.
74. **Contagem no cartão-convite:**
    - antes da janela: "Reservas abrem em" + dias/horas/min/seg, e o botão bloqueado mostra quando abre;
    - com a janela aberta: "Faltam para o rodízio/brunch", e o botão libera;
    - quando o evento começa, o cartão passa para a próxima data.

    O relógio usa algarismos tabulares (não "pulam") e não é anunciado a cada segundo; uma frase fixa diz quando abre. Sem JS: data e link direto para o WhatsApp, sem bloqueio. O formulário de reserva do palco também só oferece datas com reserva aberta e avisa quando a próxima abre.

## Mapa e títulos

75. **Sem "Ato I…VI" na página.** A divisão em atos é da equipe, não do cliente: as linhas de rótulo acima dos títulos ("Ato II · O garimpo" etc.) foram retiradas, e ficam só os títulos. Os nomes "Ato" continuam no código e na documentação.
76. **Mapa próprio a partir do OpenStreetMap, não da imagem estilizada do Google Maps.** A referência enviada tinha o estilo certo, mas não pode ser publicada:
    - é uma captura do Google Maps alterada (logo, controles e créditos das imagens), e os termos do Google não permitem isso;
    - a IA que a estilizou trocou nomes de ruas e lugares ("Commerial pizzas", "R. Mal Batuess").

    `npm run mapa` desenha o mesmo estilo (papel sépia, quadras com sombra vinho, ruas em creme, nomes reais em Cormorant SC, pino desenhado com "Cidró Café Bar" em Pinyon Script, rosa dos ventos, escala) a partir de dados do OSM guardados em `scripts/mapa/osm.json`. O crédito "© colaboradores do OpenStreetMap", exigido pela ODbL, está no próprio mapa. Os nomes de rua não cobrem o pino nem uns aos outros; ruas pequenas sem espaço ficam sem nome.
77. **Posição do pino e `geo`:** coordenadas confirmadas pela casa (−27,100244, −52,607406; plus code V9XV+W3), no cruzamento da R. Borges de Medeiros com a R. Pará. A estimativa anterior, pela numeração métrica, tinha caído a 10 m. Valem para o pino do mapa, o JSON-LD (`geo`) e o botão "Como chegar", que agora abre o Google Maps direto nas coordenadas.
78. **Favicon e ícones** (`npm run favicon`, `scripts/favicon.mjs`): "C" em Pinyon Script, creme sobre veludo.
    - Ícones grandes (180–512 px: tela inicial do iPhone, manifesto): com o filete duplo dourado da imagem OG.
    - Favicons (16–48 px): sem filete, sem as dobras do veludo e com a letra reforçada, para ler na aba.
    - Formatos: `favicon.ico` (16/32/48, montado à mão com PNGs dentro), PNG de 32 px, SVG e `site.webmanifest`, que abre o cardápio a partir do atalho.

    O SVG anterior (um "C" geométrico fino) quase sumia na aba e não servia para iPhone.

## Cardápio com a cara do cardápio da casa

79. **Folhas no lugar de seções.** Cada seção do `/cardapio` é uma "página" do cardápio impresso: papel um pouco mais claro que o fundo, os quatro cantos de arabesco e o filete ligando os cantos de baixo. O arabesco foi extraído do próprio PDF da casa: desenho vetorial renderizado a 300 dpi, com a tinta convertida em alfa (`src/assets/ornamentos/canto.png`, 27 KB). Ele é aplicado como máscara CSS, então a cor segue o tema: vinho na tarde, ouro no jantar e no bar. Uma imagem só, espelhada por `transform`, serve aos 68 cantos.
80. **Dois estilos de item, como no impresso** (`estiloDaSecao` em `menu.ts`):
    - pratos (toasts, saladas, sandubas, crepes, doces, para compartilhar, jantar) centralizados: nome em versalete espaçado, descrição em itálico, preço embaixo;
    - bebidas (cafés, chás, refrescos, drinks, cervejas, vinhos, doses) continuam em linha, com o pontilhado.

    No desktop, os pratos ficam em duas colunas com um filete no meio, como a dobra de um livro aberto.
81. **Marcas do impresso:**
    - "sem glúten" volta a ser o asterisco do cardápio, com "*Contém opção sem glúten." no pé da folha (para leitor de tela: "tem opção sem glúten");
    - "autoral" vira um selo de cera com o "C" da casa (`Selo.astro`);
    - "vegano" e "serve 2" em itálico discreto.

    Os filtros continuam funcionando pelas tags.
82. **Desenho a traço por categoria** no topo de cada folha (`DesenhoSecao.astro`): xícara, bule, prato com talheres, cloche, fatia de bolo, copo, taças (vinho, flûte, coupe), caneca e copo baixo. Mesmo traço dos ornamentos, na cor do acento.
83. **Títulos das seções em Pinyon Script**, como no impresso ("Toasts", "Saladas"), no lugar do versalete.
84. **Hierarquia de títulos:** o nome do item passou de `h3` para `h4` (o `h3` é o título da folha).
85. **Versão de impressão** (`/cardapio/print`, `npm run pdf`) com os mesmos estilos de item e a nota de sem glúten por seção: 16 páginas A5 (o impresso original tem 14).
86. **A foto do cardápio físico (Google Maps)** serviu só de referência visual; ela não é publicada. Os itens dela (empada, misto quente, tostada de cogumelos, salada veg) não estão no cardápio de inverno 2026 do PDF: parece ser uma edição anterior. O `menu.json` segue o PDF.

## Stack (confirmada em 01/12/2026)

87. **O front continua em Astro.** O site público (landing + cardápio) é estático, precisa ser rápido no 4G do QR da mesa e indexável, e é o ponto forte do Astro. A fase 2 (painel interno + fila de pedidos em tempo real) fica numa aplicação separada, numa stack que a equipe já domina (ex.: Supabase, ou NestJS + Postgres, com painel em Next.js). O site lê o cardápio dessa API, no build (o painel dispara um rebuild ao salvar) ou em SSR só no `/cardapio`. O contrato de dados é o `src/data/schema.ts` (ids estáveis por item). `src/lib/`, `src/motion/`, `src/data/` e o CSS não dependem do Astro e seriam reaproveitados em qualquer outra stack.

## Segurança e infraestrutura (auditoria de 01/12/2026)

88. **Cabeçalhos de segurança** no `public/_headers` (Cloudflare Pages): `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` (só o próprio site pode usar acelerômetro/giroscópio, por causa da xícara 3D; câmera, microfone, localização e pagamento bloqueados), `Cross-Origin-Opener-Policy` e HSTS. Ainda falta uma Content-Security-Policy: ela exige os hashes dos 3 scripts inline (tema do cardápio, cortina, classe `js`).
89. **`npm audit` (5 alertas).** Nenhum é explorável no site publicado, que é estático (HTML/CSS/JS servidos pela CDN, sem código de servidor nem entrada de usuário processada no servidor). Os alertas do Astro afetam SSR, endpoints de imagem, server islands e `define:vars`, e o projeto não usa nenhum desses (`output: 'static'`). O do esbuild é do servidor de desenvolvimento no Windows. Os do sharp/libvips e do zod só valem com arquivos maliciosos de terceiros (aqui só se processam fotos e o `menu.json` da própria casa). **Mas o Astro 5 (pedido pela especificação) não recebe mais correções: elas saem só nas versões 6.x/7.x (a atual é a 7.4.13).** Recomendado atualizar para o Astro 7 (com sharp 0.35 e zod 4) antes da fase 2, que vai ter SSR e upload de imagens pelo painel, quando esses alertas passam a valer.

## Astro 7 (02/12/2026)

90. **Atualizado para Astro 7.4, sharp 0.35 e zod 4**, desviando da especificação (que pedia Astro 5): o Astro 5 parou de receber correções de segurança. Depois da atualização, `npm audit` acusa 0 vulnerabilidades. O código do site não precisou de mudanças, além do item 91. Node mínimo: 22.23.4 (fixado em 24 no `.nvmrc`, para o Cloudflare Pages e o CI).
91. **Minificador do Vite 8 juntava `animation` + `animation-timeline`** no atalho `animation: … virada --virada`, que não aceita a linha do tempo. O navegador descartava a regra e a virada do Ato IV parava. `animation-timeline` agora fica numa regra à parte (`html:root:has(#momentos)`), que o minificador não funde. `verify:motion` pegou a regressão.
92. **Scripts de verificação com servidor estático próprio** (`scripts/servidor.mjs`), no lugar do `astro preview`, que no Astro 7 virou um serviço único em segundo plano (os scripts encerravam a prévia e ela continuava rodando; a seguinte saía na hora). O servidor serve `dist/` como o Cloudflare Pages: rotas sem `.html` e texto comprimido com brotli/gzip, para o Lighthouse medir como em produção.

## Safari (WebKit), 02/12/2026

93. **Verificação no WebKit** (`npm run verify:webkit`, `scripts/verify-webkit.mjs`): Safari de desktop e iPhone, com cortina, motion, virada do Ato IV, xícara 3D, contagem dos convites, abas, busca, detalhe e erros de JS, além de capturas em `docs/screens/webkit/`. Como o Playwright só instala o WebKit em Ubuntu/Debian, o script roda no contêiner oficial (`mcr.microsoft.com/playwright`, mesma versão do `@playwright/test`), com podman ou docker. No CI (Ubuntu), roda nativo.
94. **Safari não liga a animação do documento à linha do tempo do Ato IV.** O WebKit (27.2) diz suportar `timeline-scope` (`CSS.supports` = true), mas a animação do `<html>` fica sem `timeline` e não anda. Por isso a virada agora confere, depois de carregar, se a animação CSS ganhou de fato uma linha do tempo; se não ganhou, desliga a versão CSS (`html.tema-js`) e usa a versão em GSAP, a mesma do Firefox.
95. **Gatilho da virada recalculado depois dos pins** (`refreshPriority: -1`). Sem isso, a versão em GSAP calculava a posição do Ato IV sem o espaço dos pins dos Atos II e III, e a virada terminava antes de a pessoa chegar lá (só no desktop; no Chromium não aparecia porque a versão CSS não depende disso).

## CI e dependências (02/12/2026)

96. **GitHub Actions** (`.github/workflows/ci.yml`), a cada push na `main` e a cada pull request: `npm ci`, testes, build (com `astro check`), verificação de motion no Chromium e de Safari no WebKit (nativo no Ubuntu do runner). Se falhar, as capturas ficam como artefato por 7 dias. O Lighthouse ficou de fora do CI, porque varia de uma execução para outra; roda localmente com `npm run lighthouse`. Os passos foram simulados num contêiner Ubuntu limpo antes do commit.
97. **Dependabot** (`.github/dependabot.yml`): npm toda segunda às 8h (atualizações menores juntas num PR só; majors separadas) e GitHub Actions mensalmente. Alertas de segurança chegam independentemente do agendamento. O CI testa cada PR antes do merge.

## Hospedagem na Vercel (02/12/2026)

98. **Site publicado na Vercel**, não no Cloudflare Pages previsto pela especificação. O `vercel.json` liga `cleanUrls`: com `build.format: 'file'`, o cardápio sai como `cardapio.html`, e a Vercel, ao contrário do Cloudflare, não serve `/cardapio` a partir dele, daí o 404. Os cabeçalhos de segurança e de cache do `public/_headers` foram replicados no `vercel.json`, porque a Vercel ignora o `_headers`. `engines.node` (≥ 22.23.4) no `package.json` garante a versão do Node no build.
99. **Troca de aba com resposta imediata.** A View Transition fotografa a tela antes de trocar a aba. Sem placa de vídeo (contêiner e runner do CI), isso levou de 350 ms a mais de 1 s (sem a transição, ~50 ms); foi o que fez o CI falhar no Safari de desktop. Fotografar só a parte visível do painel não mudou o atraso (testado), porque o custo é do mecanismo, não do tamanho do painel. Por isso a aba clicada passa a se destacar na hora, antes da transição, e o teste espera a troca acontecer (até 5 s) em vez de 1 s fixo. O mesmo vale para o teste do detalhe do item.
100. **Animações da troca de aba nunca tinham rodado** (corrigido em 02/12/2026). Os `@keyframes` do cardápio usavam o prefixo `-global-` (convenção do Svelte; no Astro os nomes de keyframes já são globais e o prefixo fica literal), então `sai-cena`, `entra-cena`, `some` e `mascara` não existiam e o navegador caía no cruzamento padrão de 0,25 s. Isso causava os títulos sobrepostos (Tarde/Petiscos) e o conteúdo trocando de cor antes da página (Petiscos → Jantar). Corrigidos os nomes e sincronizados os tempos: conteúdo e página em 0,8 s com a mesma curva (a folha antiga só esmaece; a nova sobe 24 px); o título antigo some em 0,15 s e só então o novo se revela pela máscara. `verify:motion` agora confere que essas animações estão em execução durante a troca (testado com o defeito reintroduzido: a checagem acusa).
101. **Troca de aba no iPhone: botão desbotado e retângulo de contraste** (02/12/2026, visto num iPhone real). Durante a View Transition, o conteúdo do cardápio é uma camada própria, desenhada por cima da "foto" da página, que inclui o que é fixo na tela. Por isso o botão "Reservar pelo WhatsApp" aparecia desbotado por baixo do conteúdo. E o painel pintava o próprio fundo, que entrava junto na foto e aparecia como um retângulo de outro tom enquanto a página mudava de cor. Correções:
    - botão do WhatsApp, abas e índice ganham camadas próprias (`view-transition-name`), acima do conteúdo;
    - com JS, o painel não pinta fundo (a cor vem só da página; sem JS, cada painel mantém o seu);
    - `plus-lighter` no cruzamento do conteúdo;
    - o conteúdo antigo sai em 0,3 s com curva que desacelera, e o novo entra a partir de 0,15 s, quando o antigo está com 4% de opacidade (antes, 87%): os textos não se sobrepõem.
102. **Textos e brunch pelas publicações da casa** (stories "Menu" e "Brunch" do Instagram): a história do Ato II segue o texto assinado por Jardel e Vitor, levemente condensado para a web; o brunch virou "Banquete de brunch", das 11h30 às 14h, R$99 por pessoa, livre. O story do brunch é de cerca de 80 semanas atrás e diz "Domingos"; o site mantém o 2º domingo do mês até a casa confirmar a frequência e o preço atuais. Em telas de desktop baixas (até 860 px de altura), a tipografia da história fica mais compacta, para o texto inteiro caber durante o pin.
103. **Parede do Ato II com 4 peças.** Saíram xícara, bailarina, colher e talheres: nos prints do Instagram (~650 px) eles ficavam pequenos, fora de foco ou com o recorte cortando a peça (a xícara perdia o pires). Ficaram busto, taça de vinho, prato e coupe, cada um exibido numa largura compatível com a sua resolução, e os recortes foram limpos: simetria no pé das taças (some o reflexo da mesa), elipse no prato (some a sombra) e sem o pedaço de livro dourado no pescoço do busto. Com fotos profissionais, dá para voltar a ter mais peças.
