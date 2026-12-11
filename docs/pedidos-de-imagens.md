# Pedidos de imagens e vídeo · Home V3

Para ver cada espaço marcado na página, abra `localhost:4321/v3?slots`.
Para trocar um arquivo, salve-o com o nome indicado no caminho indicado. O layout não muda.

## Vídeo

| Onde | O que mostrar | Formato | Arquivo |
|---|---|---|---|
| Topo da home (fundo do hero) | Visão de futuro com tom grandioso: Tessera e estações crescendo, satélites, asteroides em órbita lunar, manufatura no espaço. A pergunta é "se isso der certo, como fica?" | 30 a 35 s, cerca de 15 cortes de 1,5 a 4 s, 16:9, 3840×2160 (ou 1920×1080), MP4 H.264, sem áudio, até 15 MB | `public/video/hero.mp4` |

O vídeo deve funcionar em loop e precisa de um quadro final que sirva de capa (`poster`). Hoje a capa é `public/assets/o/hero.webp`. O texto fica do lado esquerdo, então a ação deve ficar no centro e à direita.

## Renders: três momentos (seção "Up. Run. Home.")

| Momento | O que mostrar | Formato | Arquivo |
|---|---|---|---|
| 1 · Up | Thor a caminho da órbita | 4:3, 2400×1800, WebP | `public/assets/o/m-up.webp` |
| 2 · Run | Tessera trabalhando, com o Thor acoplado | 4:3, 2400×1800, WebP | `public/assets/o/m-run.webp` |
| 3 · Home | Pouso no mar e o resultado de volta ao laboratório | 4:3, 2400×1800, WebP | `public/assets/o/m-home.webp` |

Mesmo modelo, com outro ângulo de câmera e outra luz para cada momento. Os três devem ter fundo escuro, porque ficam dentro do cartão preto.

## Dados: faixa de mercado (seção "Why orbit")

| Espaço | O que falta |
|---|---|
| Market size | Tamanho do mercado, com fonte |
| Demand | Demanda (por exemplo, experimentos por ano ou fila de espera), com fonte |
| Cost today | Custo atual por experimento ou por kg em órbita, com fonte |

## Depois: páginas da Tessera e do Thor

Para as animações acionadas pelo scroll, a sequência de quadros vem do Blender. A quantidade de quadros e o movimento de câmera serão definidos quando o arquivo chegar.
