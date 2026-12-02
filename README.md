# Cidró Café Bar · site

Landing (a "peça em 6 atos") e cardápio digital do Cidró Café Bar, em Chapecó (SC).
Astro 5 estático, CSS puro, cardápio em JSON. Sem backend.

## Comandos

```bash
npm install
npm run dev              # http://localhost:4321
npm test                 # Vitest: agenda, horários, reservas, WhatsApp, menu.json
npm run build            # astro check + build estático em dist/
npm run screens          # screenshots 390/768/1440 em docs/screens/ (depois do build)
npm run verify:motion    # regras de motion: pins, reduced motion, sem JS, cortina (depois do build)
npm run lighthouse       # Lighthouse mobile em / e /cardapio → docs/lighthouse/ (depois do build)
npm run pdf              # PDF A5 do cardápio da estação → docs/cardapio-<estação>.pdf (depois do build)
npm run fotos            # trata as fotos (recorte, tons da casa, grão, vinheta) → src/assets/fotos/
npm run mapa             # redesenha o mapa do Ato VI a partir de scripts/mapa/osm.json (--baixar atualiza os dados)
npm run verify:webkit    # Safari (WebKit) de desktop e iPhone, no contêiner oficial do Playwright (podman/docker)
```

## Trocar o cardápio da estação

1. Edite `src/data/menu.json`. O build valida tudo com Zod (`src/data/schema.ts`): um erro de digitação derruba o build com a mensagem do problema.
2. Datas sem rodízio vão em `rodizio.skip` (`AAAA-MM-DD`). O preço do brunch vai em `brunch.price` (com `null`, o site mostra "[PREÇO]"). Se mudar o horário do brunch, mude também `BRUNCH` em `src/lib/agenda.ts` (um teste avisa se os dois não baterem).
3. `npm run build && npm run pdf` gera também o PDF da estação, para imprimir ou mandar por WhatsApp.
4. **Quando as reservas abrem:** em `rodizio.reservas` e `brunch.reservas`, `abreDiasAntes` (dias antes do evento) e `abreAs` (horário). As reservas fecham no início do evento. Os cartões do Ato 5 mostram a contagem e só liberam o botão dentro dessa janela.

## Fotos

Todos os lugares de foto estão em `src/data/media.ts`. Hoje a parede do Ato 2 e os cartões do Ato 4 usam prints do Instagram da casa (provisórios).

Para trocar ou acrescentar uma foto:
1. Coloque o original em `src/assets/fotos/originais/`.
2. Defina o recorte em `scripts/fotos.mjs` (`[esquerda, topo, largura, altura]` em px).
3. Rode `npm run fotos`: ele aplica o tratamento da casa (tons quentes, preto puxado para o vinho, grão e vinheta) e grava `src/assets/fotos/<nome>.jpg`.
4. Aponte o item em `src/data/media.ts` para o arquivo. O build gera AVIF/WebP em vários tamanhos.

## Publicar (Vercel)

O site está na Vercel. O `vercel.json` cuida de tudo:
- **`cleanUrls`**: serve `/cardapio` a partir de `cardapio.html`. Sem isso, o cardápio dá 404, porque o build gera páginas como arquivo (`build.format: 'file'`);
- **cabeçalhos de segurança e de cache**, os mesmos do `public/_headers` (que só vale no Cloudflare).

Configuração do projeto na Vercel: *Framework* Astro, *Build Command* `npm run build`, *Output Directory* `dist`. O Node vem do `engines` do `package.json` (22.23.4 ou mais).

**Rebuild semanal:** em *Settings → Git → Deploy Hooks*, crie um hook e chame-o toda segunda-feira (por exemplo, com um GitHub Action agendado: `curl -X POST <url-do-hook>`), para as datas no HTML não ficarem velhas.

## Publicar (Cloudflare Pages, alternativa)

- **Build command:** `npm run build` · **Output directory:** `dist` · **Node:** 24 (`.nvmrc`; o Astro 7 exige 22.23.4 ou mais).
- `public/_headers` já configura cache longo para `/_astro/*` (arquivos com hash) e revalidação para o HTML.
- **Rebuild semanal.** O site é estático: "aberto agora", próximas datas e aba do momento são recalculados no navegador, mas o HTML e o JSON-LD dos eventos guardam as datas do dia do build. Crie um *Deploy Hook* no Cloudflare Pages e chame-o toda segunda-feira, por exemplo com um Cron Trigger de Worker ou um GitHub Action agendado (`curl -X POST <deploy-hook-url>`).
- Ajuste o domínio em `astro.config.mjs` (`site`) e em `src/data/site.ts` (`url`). Hoje estão com `https://cidrocafebar.com.br`, provisório.
- Preencha as coordenadas em `src/data/site.ts` (`geo`) para o JSON-LD. Elas ficam vazias até alguém confirmar o ponto no mapa.

## Apontar o bit.ly antigo para o novo cardápio

O cardápio hoje é um PDF no Drive, acessado por um link bit.ly (o mesmo dos QR codes das mesas). Para os QR codes impressos continuarem funcionando, **troque o destino do link, não o link**:

1. Entre em bit.ly com a conta que criou o link e abra **Links**.
2. Clique no link do cardápio → **Edit** (ícone de lápis) → **Destination URL**.
3. Troque a URL do Drive por `https://<seu-domínio>/cardapio` e salve.

Observações:
- Editar o destino depende do plano do bit.ly. Se a conta não permitir, crie um link novo para `/cardapio` e reimprima os QR codes, ou gere os QR direto para `https://<seu-domínio>/cardapio` (sem depender do bit.ly).
- Para abrir já numa aba, use o hash: `/cardapio#bar` (mesas do balcão), `/cardapio#jantar`.
- Mantenha o PDF antigo no Drive por algumas semanas, para links compartilhados por fora.

## CI

A cada push na `main` e a cada pull request, o GitHub Actions roda testes, build e as verificações de motion (Chromium) e de Safari (WebKit). O Dependabot abre PRs de atualização toda segunda-feira, e o CI testa cada um.

## Documentos

- `docs/SPEC.md`: especificação original.
- `DECISIONS.md`: cada desvio da especificação e por quê.
- `docs/screens/`: screenshots por página, ato e aba; `docs/screens/motion/`: as animações.
- `docs/lighthouse/`: relatórios Lighthouse (HTML + JSON) e `resumo.json`.
- `docs/Menu_Cidro_Inverno_2026.pdf`: cardápio impresso de origem; `docs/cardapio-inverno-2026.pdf`: o gerado pelo site.
- `docs/reference/`: direção estética (artifact exportado).
