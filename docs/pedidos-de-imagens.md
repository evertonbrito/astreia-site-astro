# Pedidos de imagens, vídeo e informações · Home V3

Lista de 11 de dezembro de 2026. A seção da hero foi atualizada em 25 de dezembro de 2026.

## 1. Vídeo da hero · Every World Is a Lab

A ignição do Saturn V abre o filme. A câmera acompanha a decolagem da Apollo 11 e corta para o pôr do sol visto da ISS. Junto à fuselagem da Tessera, vemos um furacão sobre o oceano. Dentro da ISS, mãos enluvadas manipulam uma seringa e uma pipeta.

Um detalhe de tecido humano em falsa cor dá lugar a dois planos da superfície da insulina em 3D. **De 14,67 a 18,33 s**, uma micrografia da missão STS-60 compara cristais de insulina humana formados na Terra e em órbita. No galpão, a câmera passa junto ao vidro e revela um técnico na bancada de controle. O logotipo da Astreia aparece na tampa e na lateral da Tessera 01, com acabamento de alumínio escovado. O plano seguinte revela seis módulos acoplados em três pares paralelos dentro de uma célula maior. A pinça leva o frasco 05 de um lado ao outro da escotilha. No meio desse gesto, o galpão dá lugar à Terra vista de órbita. Seguem a inspeção do frasco, a transferência de amostras e o acoplamento dos módulos.

Junto à fuselagem, a câmera acompanha a descida de uma Tessera em direção à base lunar. Após a passagem por Bennu e o sobrevoo da região do Monte Olimpo, uma linha de envase aparece em primeiro plano. A câmera recua e revela um veículo de carga cruzando a base em Marte. As instalações terrestres, orbitais e de superfície são conceituais. No último plano, a estação modular reaparece sobre a Terra. Nos sete quadros finais, a imagem da estação se funde com a ignição do Saturn V que abre o filme.

As duas versões têm 44,92 segundos, 27 planos e 1.078 quadros a 24 fps em H.264. Na abertura da V3, os quatro cantos da tag Space Biotech se desenham e o título aparece letra por letra. Depois da entrada, o título permanece visível e sem sombra durante todo o loop. O vídeo não tem áudio nem botão de reprodução. Com redução de movimento ou economia de dados ativada, a página exibe a capa estática. A redução de movimento também desativa a animação de entrada.

| Versão | Vídeo | Capa |
|---|---|---|
| Horizontal · 16:9 · 1920 × 1080 | [MP4 · 16,6 MB](../public/video/every-world.mp4) | [WebP](../public/assets/o/every-world.webp) |
| Vertical · 9:16 · 720 × 1280 | [MP4 · 9,2 MB](../public/video/every-world-portrait.mp4) | [WebP](../public/assets/o/every-world-portrait.webp) |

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
