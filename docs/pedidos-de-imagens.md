# Pedidos de imagens, vídeo e informações · Home V3

Estado em 11 de dezembro de 2026. Para trocar um arquivo, salve-o com o nome indicado no caminho indicado. O layout não muda.

## 1. Vídeo do hero (o que mais falta)

| Onde | O que mostrar | Formato | Arquivos |
|---|---|---|---|
| Topo da home (fundo do hero) | Visão de futuro com tom grandioso: Tessera e estações crescendo, satélites, manufatura no espaço. A pergunta é "se isso der certo, como fica?" | 30 a 35 s, cerca de 15 cortes de 1,5 a 4 s, 16:9, 1920×1080 (ou 3840×2160), sem áudio, em loop, até 15 MB | `public/video/hero.mp4` (H.264) e `public/video/hero.webm` (VP9) |
| Capa do vídeo | Um quadro do próprio vídeo, sem texto | 1920×1080, WebP | `public/assets/o/hero-poster.webp` |

O texto fica no lado esquerdo, então a ação deve ficar no centro e à direita. Hoje o hero usa a versão "Tessera – Hero 30s – Movimento revisado", em 960×540, que perde nitidez em telas grandes.

## 2. Informações que dependem da equipe

| Onde aparece | O que falta |
|---|---|
| Home, seção da visão ("[ Next ] First flight") | Nome e data reais do próximo marco. Hoje está "Date to be announced". |
| Home, os 3 diferenciais ("No crew on board", "Results come home", "Built to repeat") | Confirmar os textos. |
| Home, caixinhas dos marcadores no "How it works" | Confirmar os textos (Launch, Tessera, Ground station, Splashdown, Kármán line, Low Earth orbit). |
| Home, FAQ | Definir se volta e onde entra (home ou página de contato). |
| Checkout `/v3/book` | Definir se fica como prévia (hoje o "Reserve now" só mostra um aviso) ou se o botão leva ao checkout real em `checkout.astreia.space`. |
| "How it works" | Confirmar a recuperação: hoje o Thor cai no mar, um helicóptero o iça e o leva ao navio. |

## 3. Renders opcionais (melhoram, mas o site já funciona sem)

| Onde | O que mostrar | Formato | Arquivo |
|---|---|---|---|
| Checkout `/v3/book`, palco da esquerda | Mais quadros do tour da Tessera, da vista geral até o compartimento de carga, no mesmo movimento de câmera dos atuais | 1920×1080, WebP, fundo preto | `public/inner/tessera/tour/desktop/` (seguir a numeração 000, 028, 056…) |
| Card de produtos (home) | Tessera e Thor em PNG com fundo transparente, com luz vinda de cima, para combinar com a Terra ao fundo | 2400 px na maior dimensão, PNG ou WebP com transparência | `public/assets/o/tessera-new.webp` e `public/assets/o/thor-new.webp` |

## O que não é mais necessário

- Os três renders de "momentos" (Up, Run, Home): a seção virou o diagrama em linha.
- Os dados da faixa de mercado: já estão no site, com fonte.
- Os renders da estação crescendo (Tessera-1, 2, 3): a seção da visão agora é desenhada em linha e monta a estação módulo a módulo. Os arquivos `public/assets/t1.webp`, `t2.webp` e `t3.webp` continuam na pasta, mas não aparecem na home.
