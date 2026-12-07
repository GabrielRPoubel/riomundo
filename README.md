# RioMundo

Site de notícias em estilo bauhausiano, inspirado no layout de referência do RioMundo.
Projeto criado com React + Vite. As ilustrações editoriais são SVGs inline, a marca
do cabeçalho usa `public/logo1.png` e as capas padrão de entrevistas e podcasts usam
`public/Entrevistas.png` e `public/podcasts.png`. As fontes (Anton, Archivo e Space Mono)
são embarcadas via `@fontsource` — sem serviços externos obrigatórios em runtime.

## Rodar localmente

```bash
npm install
npm run dev
```

Abra o endereço exibido no terminal (por padrão, http://localhost:5173).

## Build de produção

```bash
npm run build
npm run preview
```

## Estrutura

```text
src/
  App.jsx                        # capa + roteamento por hash + shell persistente de mídia
  data.js                        # agregação de conteúdo (.md + catálogo editorial)
  styles.css                     # design system bauhausiano, players e responsividade
  content/
    *.md                         # matérias em Markdown com frontmatter (carregadas automaticamente)
  context/
    MediaContext.jsx             # estado global persistente de áudio e vídeo
  components/
    SiteLayout.jsx               # cabeçalho, navegação, barra de leitura e rodapé compartilhados
    ArticlePage.jsx              # página de matéria (#materia/<id>) com suporte a áudio e vídeo
    CategoryPage.jsx             # galerias de categoria (#categoria/<slug>)
    PodcastsPage.jsx             # página de podcasts em formato de lista (#categoria/podcasts)
    EntrevistasPage.jsx          # página de entrevistas em modo player de vídeo (#categoria/entrevistas)
    PersistentMediaHost.jsx      # dock de áudio persistente + player/miniplayer de vídeo contínuo
    MediaWidgets.jsx             # palco de vídeo e card inline de áudio em matéria
    Artworks.jsx                 # ilustrações geométricas em SVG
  utils/
    media.js                     # parser de arquivos, YouTube e Spotify + áudio demo leve
    markdown.js                  # parser e serializador bidirecional de Markdown (.md)
```

## Players contínuos (Áudio e Vídeo)

- **Áudio e vídeo aceitam:** arquivos diretos (`.mp3`, `.wav`, `.ogg`, `.mp4`, `.webm` ou upload local) e embeds do **Spotify** e do **YouTube** (URL normal ou tag `<iframe>`).
- **Continuidade entre páginas:** tanto o player de áudio (dock inferior) quanto o player de vídeo (encaixado no palco em `#categoria/entrevistas` ou `#materia/<id>`, virando miniplayer flutuante ao navegar para outra página) permanecem montados na raiz do app, garantindo reprodução ininterrupta sem recarregar `<iframe>`, `<audio>` ou `<video>` até que o usuário pause/feche ou recarregue o site.

## Formato Markdown (`.md`) e RioMundo Studio (`/#editor`)

O RioMundo inclui o **RioMundo Studio** em `/#editor` (acesso direto pela URL, protegido por senha), projetado tanto para publicação humana quanto para controle determinístico por agentes de IA:

- **Escrever e editar:** lista arquivos `.md` de `src/content/` e matérias do catálogo, com modos rápidos para **Matéria / Opinião**, **Podcast (Áudio)** e **Vídeo / Entrevista**.
- **Thumbnails e mídia:** seletor visual de capas em `public/`, upload direto para `public/uploads/` (imagem, `.mp3`/`.wav`, `.mp4`/`.webm`), além de links/embeds do **Spotify** e **YouTube**.
- **Salvamento ao vivo:** em `npm run dev`, clicar em **Publicar no site** grava diretamente `src/content/<slug>.md` via API local do Vite e atualiza o site automaticamente.
- **Controle por IA no navegador:** a página expõe `window.RioMundoEditor` (`getSchema`, `listPosts`, `loadPost`, `setDraft`, `importMarkdown`, `getDraft`, `getMarkdown`, `publish`, `deletePost`), além de atributos semânticos `data-ai-field` / `data-ai-action` e a aba **IA / JSON**.
- **Controle por IA via terminal (headless):**
  ```bash
  npm run publish -- --schema
  npm run publish -- --list
  npm run publish -- --json caminho/post.json
  npm run publish -- --delete slug-da-materia
  ```

Qualquer arquivo `.md` adicionado em `src/content/` é carregado automaticamente via `import.meta.glob`:

```markdown
---
id: minha-materia
title: "Título da matéria"
category: rio
kicker: "Reportagem · Rio"
lead: "Linha fina da matéria."
author: "Nome do Autor"
date: "07/12/2026"
readTime: "6 min de leitura"
cover: "/capa-materia.png"
audio: "https://open.spotify.com/episode/..."
audioDuration: "24:10"
video: "https://www.youtube.com/watch?v=..."
videoDuration: "18:40"
---

## Subtítulo

Parágrafo com **negrito**, *itálico* e [links](https://exemplo.com).

> “Citação em destaque.”

::audio[https://open.spotify.com/episode/...]{Ouvir entrevista}
::video[https://www.youtube.com/watch?v=...]{Assistir trecho}
```

## Paleta

| Cor    | Hex       | Uso                         |
| ------ | --------- | --------------------------- |
| Tinta  | `#213435` | molduras e textos           |
| Verde  | `#46685B` | destaques e fundo externo   |
| Sálvia | `#648A64` | formas geométricas          |
| Oliva  | `#A6B985` | formas e ilustrações        |
| Limão  | `#E1E3AC` | fundo das páginas e da logo |

Para manter o contraste, os cartões e painéis usam um bege claro (`#FBF6E7`) como superfície de leitura.
