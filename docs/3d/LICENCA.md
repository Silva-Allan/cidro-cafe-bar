# Modelo 3D do Ato III (provisório)

- **Obra:** "England Tea Cup"
- **Autor:** chung_the_artist — https://sketchfab.com/chung_the_artist
- **Fonte:** https://sketchfab.com/3d-models/england-tea-cup-54d1cfdc6ae541729754b6f9be0496f7
- **Licença:** CC BY 4.0 — http://creativecommons.org/licenses/by/4.0/
  Uso permitido, inclusive comercial, **com crédito visível ao autor** (o site mostra o crédito abaixo da vitrine).

`england-tea-cup-original.glb` é o arquivo como baixado (6,8 MB).
`src/assets/3d/xicara.glb` é a versão otimizada para o site (331 KB), gerada com:

```bash
npx @gltf-transform/cli optimize england-tea-cup-original.glb xicara.glb \
  --texture-compress webp --texture-size 1024 --compress quantize --simplify false
```

Alterações: texturas reduzidas a 1024 px e convertidas para WebP; geometria quantizada. A forma não foi alterada.

**Para trocar pela xícara da casa:** escaneie a peça (Polycam, RealityScan, Luma), exporte em .glb, rode o comando acima e substitua `src/assets/3d/xicara.glb`. Remova então o crédito em `src/pages/index.astro`.
