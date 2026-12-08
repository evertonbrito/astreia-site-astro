# Astreia — astreia.space

Site da Astreia, feito em [Astro](https://astro.build). Páginas estáticas, animações com GSAP + Lenis, e o Loop em 3D com three.js.

## Rodar local

Precisa de Node 20 ou mais novo.

```bash
npm install
npm run dev
```

Abre em http://localhost:4321 e recarrega sozinho a cada mudança.

Para ver a versão final (igual vai ao ar):

```bash
npm run build
npm run preview
```

## Estrutura

```
src/
  pages/index.astro          home (monta as seções na ordem)
  layouts/Base.astro         <head>, metadados, fontes
  components/Nav.astro       menu
  components/Footer.astro    rodapé
  components/home/*.astro    uma seção da home por arquivo
  styles/site.css            estilos (tokens no topo: tipografia, grid, espaços)
  scripts/home.js            entrada da home
  scripts/globals.js         GSAP, plugins e Lenis
  scripts/main.js            coreografia de scroll
  scripts/motion.js          camada de movimento (SplitText, Flip, etc.)
  scripts/loop3d.js          o Loop em 3D (carrega só quando a seção se aproxima)
public/
  assets/                    imagens, logos, fontes
  models/loop.glb            modelos do Loop (comprimidos com Draco)
  models/loop-seams.json     linhas de costura do desenho técnico
  draco/                     decodificador do Draco
```

## Publicar

Qualquer hospedagem estática serve (Vercel, Netlify, Cloudflare Pages).
Comando de build: `npm run build` · pasta de saída: `dist`.
