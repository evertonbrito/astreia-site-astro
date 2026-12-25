# Pedidos de imagens, vídeo e informações · Home V3

Lista de 11 de dezembro de 2026. A seção da hero foi atualizada em 25 de dezembro de 2026.

## 1. Vídeo da hero · Every World Is a Lab

A ignição do Saturn V na Apollo 11 abre o filme. Depois dos voos da Starship, vemos a Terra em timelapse, duas caminhadas espaciais e um experimento na ISS. A câmera passa de um esferoide de tecido humano em 3D à estrutura da insulina.

**De 17,375 a 20,625 s**, uma micrografia da missão STS-60 compara cristais de insulina humana formados na Terra e em órbita. Os dados de raios X dos cristais de voo revelaram mais detalhes da estrutura. A animação seguinte destaca onde duas moléculas de 4-hidroxibenzamida se ligam à insulina. O corte para o frasco inicia uma sequência rápida de transferência de amostras e acoplamento dos módulos da Astreia.

Junto à fuselagem e aos painéis solares da Tessera, a câmera sobrevoa a cratera Tycho na Lua em três planos que somam 1,9 s, com menos zoom na aproximação final. Seguem-se as rochas de Bennu e o relevo de Marte. Na órbita terrestre, a formação reúne nove Tesseras na versão horizontal e oito na vertical. O último plano retoma a ignição do Saturn V e se liga ao primeiro.

As duas versões têm 44,5 segundos, 50 planos e 1.068 quadros a 24 fps em H.264. A hero da V3 exibe o título em HTML sobre o vídeo em loop, sem áudio. Entre 14,25 e 23,25 s, o título e o texto dão lugar às imagens e às legendas do estudo. O botão no canto inferior direito pausa ou retoma a reprodução. O vídeo pausa fora de vista e só começa por comando do visitante quando o navegador indica redução de movimento ou economia de dados.

| Versão | Vídeo | Capa |
|---|---|---|
| Horizontal · 16:9 · 1920 × 1080 | [MP4 · 15,8 MB](../public/video/every-world.mp4) | [WebP](../public/assets/o/every-world.webp) |
| Vertical · 9:16 · 720 × 1280 | [MP4 · 7,7 MB](../public/video/every-world-portrait.mp4) | [WebP](../public/assets/o/every-world-portrait.webp) |

O roteiro interativo local em `outputs/every-world/Roteiro.html` permite escolher um plano e trocar o enquadramento no mesmo instante. Os [créditos](hero-creditos.md) distinguem o arquivo histórico das visualizações conceituais e registram os cuidados para uso comercial. O filme original permanece em `public/video/hero.mp4`.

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
