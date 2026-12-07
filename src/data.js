import {
  CircleArt,
  TrianglesArt,
  TrianglePanelArt,
  EyeArt,
  HeroArt,
} from './components/Artworks.jsx'
import { parseMarkdownArticle } from './utils/markdown.js'

export const categories = [
  { slug: 'rio', label: 'Rio' },
  { slug: 'brasil', label: 'Brasil' },
  { slug: 'mundo', label: 'Mundo' },
  { slug: 'opiniao', label: 'Opinião' },
  { slug: 'podcasts', label: 'Podcasts' },
  { slug: 'entrevistas', label: 'Entrevistas' },
]

export const sections = categories.map((category) => ({
  slug: category.slug,
  label: category.label,
  href: `#categoria/${category.slug}`,
}))

// Carrega automaticamente todos os arquivos .md em src/content/
// Qualquer arquivo .md gerado pelo futuro editor entra no site automaticamente.
const rawMarkdownModules = import.meta.glob('./content/**/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
})

export const markdownArticles = Object.entries(rawMarkdownModules).map(([path, raw]) => {
  const filename = path.split('/').pop().replace(/\.md$/i, '')
  return parseMarkdownArticle(raw, filename)
})

const markdownById = new Map(markdownArticles.map((article) => [article.id, article]))

const fallbackHero = {
  id: 'reconstrucao-nacional',
  category: 'rio',
  tag: 'Editorial · Rio',
  kicker: 'Editorial · Reconstrução nacional',
  badge: 'Reconstrução nacional',
  title: 'RioMundo: nosso compromisso com a reconstrução nacional e o rigor analítico',
  lead: 'O que mudou, o que ainda depende de decisão e como o Rio se conecta a esse processo. Uma análise com contexto, dados e o rigor que o momento exige.',
  quote: '“A reconstrução só avança com método, contexto e responsabilidade.”',
  author: 'Conselho Editorial',
  date: '07/12/2026',
  readTime: '8 min de leitura',
  cover: '/capa-materia.png',
  coverAlt: 'Capa da matéria sobre reconstrução nacional e desenvolvimento urbano sustentável no Rio',
  caption: 'Metrópole em transformação: entre a preservação, o planejamento e o crescimento.',
  audio: 'demo://reconstrucao-nacional',
  audioTitle: 'Ouça a versão narrada pelo Conselho Editorial',
  audioDuration: '08:15',
  blocks: [],
}

export const heroArticle =
  markdownArticles.find((article) => article.featured) ||
  markdownById.get('reconstrucao-nacional') ||
  fallbackHero

export const cards = [
  {
    id: 'reportagem-rio',
    category: 'rio',
    label: 'Reportagem',
    Art: CircleArt,
    title: 'Nosso compromisso com a reconstrução do Rio',
    author: 'Ana Chamero',
    date: '28/04/2026',
    format: 'Análise',
    desk: 'Rio',
  },
  {
    id: 'perfil-brasil',
    category: 'brasil',
    label: 'Perfil',
    Art: TrianglesArt,
    title: 'A cidade que se reinventa de dentro para fora',
    author: 'Beatriz Nunes',
    date: '22/04/2026',
    format: 'Ensaio',
    desk: 'Brasil',
  },
  {
    id: 'entrevistas-1',
    category: 'entrevistas',
    label: 'Entrevista',
    cover: '/Entrevistas.png',
    coverBg: '#d7e59e',
    title: 'Conversas com quem faz a cidade',
    author: 'Carlos Mello',
    date: '18/04/2026',
    format: 'Entrevista',
    desk: 'Mundo',
    video: 'demo://entrevistas-1',
    videoDuration: '18:40',
  },
  {
    id: 'podcasts-1',
    category: 'podcasts',
    label: 'Podcast',
    cover: '/podcasts.png',
    coverBg: '#dbe3a5',
    title: 'Vozes da reconstrução',
    author: 'Nate Eco',
    date: '12/04/2026',
    format: 'Podcast',
    desk: 'Cultura',
    audio: 'demo://podcasts-1',
    audioDuration: '32:10',
  },
]

export const updates = [
  {
    id: 'atualizacao-01',
    category: 'brasil',
    number: '01',
    title: 'Reconstrução nacional entra em nova fase',
    date: '07/12/2026 · 14h20',
    author: 'Redação RioMundo',
    format: 'Boletim',
    desk: 'Brasil',
  },
  {
    id: 'atualizacao-02',
    category: 'rio',
    number: '02',
    title: 'Cidade acelera plano de mobilidade sustentável',
    date: '07/12/2026 · 11h05',
    author: 'Redação RioMundo',
    format: 'Boletim',
    desk: 'Rio',
  },
  {
    id: 'atualizacao-03',
    category: 'opiniao',
    number: '03',
    title: 'Conselho editorial publica balanço do ano',
    date: '06/12/2026 · 18h40',
    author: 'Conselho Editorial',
    format: 'Nota',
    desk: 'Editorial',
  },
]

export const opinions = [
  {
    id: 'opiniao-1',
    category: 'opiniao',
    title: 'A reconstrução começa no detalhe',
    author: 'Karla Alves',
    date: '29/01/2026',
    format: 'Análise',
    desk: 'Opinião',
  },
  {
    id: 'opiniao-2',
    category: 'opiniao',
    title: 'O silêncio também é cidade',
    author: 'Redação RioMundo',
    date: '28/01/2026',
    format: 'Ensaio',
    desk: 'Opinião',
  },
  {
    id: 'opiniao-3',
    category: 'opiniao',
    title: 'A cidade como projeto coletivo',
    author: 'Conselho Editorial',
    date: '27/01/2026',
    format: 'Comentário',
    desk: 'Opinião',
  },
]

const titlesByCategory = {
  rio: [
    'Reconstrução do Centro ganha novo cronograma',
    'Mobilidade na Zona Oeste entra em fase de testes',
    'Parques urbanos voltam a crescer na capital',
    'Moradia e saneamento avançam em comunidades',
    'Orla sustentável recebe nova etapa de obras',
    'Cidade discute o futuro das áreas de risco',
  ],
  brasil: [
    'Política habitacional muda prioridades no país',
    'Infraestrutura social entra no orçamento plurianual',
    'Cidades brasileiras apostam em dados abertos',
    'Transporte de baixo carbono sai do papel',
    'Agenda ambiental ganha força nos estados',
    'Novo marco regulatório transforma o saneamento',
  ],
  mundo: [
    'Metrópoles globais enfrentam o calor extremo',
    'Europa acelera o retrofit de habitações antigas',
    'Ásia reinventa o transporte coletivo',
    'América Latina debate cidades mais justas',
    'Planos de adaptação climática saem do papel',
    'Urbanismo participativo cruza fronteiras',
  ],
  opiniao: [
    'A reconstrução começa no detalhe',
    'O silêncio também é cidade',
    'A cidade como projeto coletivo',
    'Por que não construir é uma decisão',
    'Infraestrutura sem manutenção é promessa',
    'O futuro se decide no orçamento',
  ],
  podcasts: [
    'Vozes da reconstrução',
    'O que a cidade ouve quando fala',
    'Linha de frente: quem cuida do Rio',
    'Sustentabilidade em conversa',
    'Cidade em debate: mobilidade',
    'Arquivos da metrópole',
  ],
  entrevistas: [
    'Conversas com quem faz a cidade',
    'Uma tarde com o conselho editorial',
    'O arquiteto e a metrópole',
    'Novos caminhos do transporte',
    'Quem decide o futuro das encostas',
    'Diálogo sobre habitação e permanência',
  ],
}

const podcastDetails = [
  {
    duration: '32:10',
    summary: 'Pesquisadores, moradores e gestores discutem os bastidores da reconstrução urbana no Rio.',
  },
  {
    duration: '26:45',
    summary: 'Paisagem sonora, escuta pública e como o barulho revela desigualdades no espaço urbano.',
  },
  {
    duration: '41:05',
    summary: 'Conversas de campo com equipes técnicas de drenagem, parques e manutenção diária da capital.',
  },
  {
    duration: '29:30',
    summary: 'Energia limpa, orçamento verde e o que realmente muda na rotina dos bairros cariocas.',
  },
  {
    duration: '35:15',
    summary: 'BRT, trens, ciclovias e integração tarifária: os gargalos e as saídas para a mobilidade.',
  },
  {
    duration: '38:20',
    summary: 'Memória fotográfica e urbanística dos projetos que redesenharam a metrópole nas últimas décadas.',
  },
]

const interviewDetails = [
  {
    duration: '18:40',
    summary: 'Urbanistas e gestores analisam planejamento, preservação e moradia em estúdio com a redação.',
  },
  {
    duration: '24:15',
    summary: 'Os princípios editoriais, a apuração com dados e os bastidores do projeto RioMundo.',
  },
  {
    duration: '21:50',
    summary: 'Como reconciliar adensamento urbano, clima quente e espaços públicos sombreados.',
  },
  {
    duration: '16:30',
    summary: 'Engenheiros de transporte avaliam corredores de baixo carbono e o futuro do deslocamento metropolitano.',
  },
  {
    duration: '27:10',
    summary: 'Geólogos e lideranças comunitárias detalham prevenção climática e governança das encostas.',
  },
  {
    duration: '22:05',
    summary: 'Habitação de interesse social no Centro e políticas para garantir permanência de famílias.',
  },
]

const authors = [
  'Ana Chamero',
  'Beatriz Nunes',
  'Carlos Mello',
  'Karla Alves',
  'Redação RioMundo',
  'Conselho Editorial',
]

const dates = ['28/04/2026', '22/04/2026', '18/04/2026', '12/04/2026', '29/01/2026', '07/12/2026']

const arts = [CircleArt, TrianglesArt, TrianglePanelArt, EyeArt]

const basePublications = Object.entries(titlesByCategory).flatMap(([slug, titles]) =>
  titles.map((title, index) => {
    const id = `${slug}-${index + 1}`
    const md = markdownById.get(id)
    const isPodcast = slug === 'podcasts'
    const isInterview = slug === 'entrevistas'
    const categoryLabel = categories.find((category) => category.slug === slug).label
    const cover = md?.cover ?? (isPodcast ? '/podcasts.png' : isInterview ? '/Entrevistas.png' : null)
    const matchingOpinion = slug === 'opiniao' ? opinions[index] : null
    const podMeta = isPodcast ? podcastDetails[index] : null
    const intMeta = isInterview ? interviewDetails[index] : null

    return {
      id,
      category: slug,
      episodeNumber: String(index + 1).padStart(2, '0'),
      label: categoryLabel,
      title: md?.title || title,
      lead: md?.lead || podMeta?.summary || intMeta?.summary || '',
      author: md?.author || (matchingOpinion ? matchingOpinion.author : authors[index % authors.length]),
      date: md?.date || (matchingOpinion ? matchingOpinion.date : dates[index % dates.length]),
      format:
        md?.format ||
        (matchingOpinion
          ? matchingOpinion.format
          : isPodcast
            ? 'Podcast'
            : isInterview
              ? 'Entrevista'
              : 'Análise'),
      desk: md?.desk || (isPodcast ? 'Cultura' : isInterview ? 'Rio' : categoryLabel),
      cover,
      coverBg: md?.coverBg || (isPodcast ? '#dbe3a5' : isInterview ? '#d7e59e' : undefined),
      Art: cover ? null : arts[index % arts.length],
      audio: md?.audio || (isPodcast ? `demo://${id}` : undefined),
      audioTitle: md?.audioTitle || (isPodcast ? `Ep. ${String(index + 1).padStart(2, '0')} — ${md?.title || title}` : undefined),
      audioDuration: md?.audioDuration || podMeta?.duration || undefined,
      video: md?.video || (isInterview ? `demo://${id}` : undefined),
      videoTitle: md?.videoTitle || (isInterview ? md?.title || title : undefined),
      videoDuration: md?.videoDuration || intMeta?.duration || undefined,
      fromMarkdown: Boolean(md),
    }
  }),
)

// Qualquer .md adicional colocado em src/content/ com um ID novo entra automaticamente nas categorias!
const knownIds = new Set([...basePublications.map((p) => p.id), heroArticle.id])
const extraMarkdownPublications = markdownArticles
  .filter((md) => !knownIds.has(md.id) && md.category)
  .map((md, idx) => {
    const categoryObj = categories.find((c) => c.slug === md.category) || categories[0]
    const isPodcast = categoryObj.slug === 'podcasts'
    const isInterview = categoryObj.slug === 'entrevistas'
    const cover = md.cover || (isPodcast ? '/podcasts.png' : isInterview ? '/Entrevistas.png' : null)
    return {
      id: md.id,
      category: categoryObj.slug,
      episodeNumber: 'NOVO',
      label: categoryObj.label,
      title: md.title,
      lead: md.lead || '',
      author: md.author || 'Redação RioMundo',
      date: md.date || '07/12/2026',
      format: md.format || categoryObj.label,
      desk: md.desk || categoryObj.label,
      cover,
      coverBg: md.coverBg || (isPodcast ? '#dbe3a5' : isInterview ? '#d7e59e' : undefined),
      Art: cover ? null : arts[idx % arts.length],
      audio: md.audio || (isPodcast ? `demo://${md.id}` : undefined),
      audioTitle: md.audioTitle || md.title,
      audioDuration: md.audioDuration || '',
      video: md.video || (isInterview ? `demo://${md.id}` : undefined),
      videoTitle: md.videoTitle || md.title,
      videoDuration: md.videoDuration || '',
      fromMarkdown: true,
    }
  })

export const publications = [...extraMarkdownPublications, ...basePublications]

export const podcastEpisodes = publications.filter((item) => item.category === 'podcasts')
export const interviewVideos = publications.filter((item) => item.category === 'entrevistas')

function buildArticleFromItem(item) {
  const isPodcast = item.category === 'podcasts' || item.format === 'Podcast'
  const isInterview = item.category === 'entrevistas' || item.format === 'Entrevista'
  const isOpinion = item.category === 'opiniao' || item.desk === 'Opinião'

  const standfirst =
    item.lead ||
    (isPodcast
      ? `Neste episódio de "${item.title}", nossa equipe reúne pesquisadores, moradores e gestores públicos para debater os bastidores e os próximos passos dessa agenda.`
      : isInterview
        ? `Em conversa com o RioMundo, especialistas e protagonistas da cena urbana analisam o tema "${item.title}" com foco em soluções concretas e transparência.`
        : isOpinion
          ? `Uma leitura crítica sobre "${item.title}": por que o desenho das políticas públicas e a escuta cotidiana definem o futuro das nossas cidades.`
          : `Contexto, dados e análise editorial sobre "${item.title}" — o que está em disputa, quem é impactado e quais decisões moldam os próximos anos.`)

  const readTime = isPodcast
    ? `${item.audioDuration || '32 min'} de áudio`
    : isInterview
      ? `${item.videoDuration || '18 min'} de vídeo`
      : '6 min de leitura'

  const blocks = isPodcast
    ? [
        { type: 'subhead', text: 'Sobre o episódio' },
        {
          type: 'paragraph',
          text: `Gravado nos estúdios da redação RioMundo, o episódio "${item.title}" investiga como iniciativas locais e decisões estruturais se cruzam no dia a dia de quem vive a metrópole.`,
        },
        {
          type: 'paragraph',
          text: 'Ao longo da conversa, os convidados trazem dados recentes, experiências de campo e propostas práticas para destravar gargalos históricos sem abrir mão do rigor técnico.',
        },
        {
          type: 'pullquote',
          text: '“Ouvir a cidade com atenção é condição básica para propor qualquer transformação duradoura.”',
        },
        { type: 'subhead', text: 'Principais pontos discutidos' },
        {
          type: 'paragraph',
          text: 'Entre os destaques estão o papel do financiamento de longo prazo, a integração entre bairros e a necessidade de metas públicas auditáveis pela população.',
        },
      ]
    : isInterview
      ? [
          { type: 'subhead', text: 'O ponto de partida' },
          {
            type: 'paragraph',
            text: `Na entrevista "${item.title}", acompanhamos de perto quem atua na linha de frente do planejamento, da cultura e da gestão cotidiana. A conversa busca fugir dos diagnósticos genéricos para olhar o que funciona na prática.`,
          },
          { type: 'subhead', text: 'Desafios e prioridades' },
          {
            type: 'paragraph',
            text: 'Os entrevistados destacam que a continuidade institucional vale tanto quanto grandes anúncios. Sem manutenção, governança transparente e diálogo com o território, projetos perdem fôlego antes de entregar resultados.',
          },
          {
            type: 'pullquote',
            text: '“Transformar a cidade exige consistência diária, não apenas soluções de vitrine.”',
          },
          { type: 'subhead', text: 'O que vem a seguir' },
          {
            type: 'paragraph',
            text: 'Para os próximos meses, a expectativa gira em torno de novas parcerias técnicas e da ampliação de canais abertos de prestação de contas com a sociedade civil.',
          },
        ]
      : [
          { type: 'subhead', text: 'Contexto e relevância' },
          {
            type: 'paragraph',
            text: `O debate em torno de "${item.title}" ganhou novo peso diante das transformações sociais, econômicas e climáticas que atravessam o país. Entender suas causas estruturais é essencial para separar medidas de curto prazo de avanços consistentes.`,
          },
          {
            type: 'paragraph',
            text: 'Levantamentos recentes apontam que regiões com maior coordenação entre planejamento urbano, orçamento estável e participação comunitária conseguem responder melhor a crises e entregar serviços mais eficientes.',
          },
          {
            type: 'pullquote',
            text: '“Planejamento público só se confirma quando melhora a rotina de quem depende da cidade todos os dias.”',
          },
          { type: 'subhead', text: 'Perspectivas e próximos passos' },
          {
            type: 'paragraph',
            text: 'Nos próximos ciclos, o acompanhamento rigoroso de indicadores — da execução orçamentária à qualidade da infraestrutura entregue — será decisivo para consolidar ganhos e corrigir desvios de rota.',
          },
        ]

  return {
    id: item.id,
    category: item.category ?? null,
    kicker: `${item.format ?? item.label ?? 'Editorial'} · ${item.desk ?? item.label ?? 'RioMundo'}`,
    title: item.title,
    lead: standfirst,
    author: item.author ?? 'Redação RioMundo',
    date: item.date,
    readTime,
    cover: item.cover ?? null,
    coverBg: item.coverBg,
    coverAlt: item.title,
    Art: item.cover ? null : (item.Art ?? HeroArt),
    caption: `${item.format ?? 'Editorial'} · ${item.desk ?? 'RioMundo'} — Arquivo editorial RioMundo.`,
    audio: item.audio || null,
    audioTitle: item.audioTitle || item.title,
    audioDuration: item.audioDuration || '',
    video: item.video || null,
    videoTitle: item.videoTitle || item.title,
    videoDuration: item.videoDuration || '',
    blocks,
  }
}

const allItems = [...publications, ...cards, ...updates, ...opinions]

export function getArticleById(id) {
  if (!id || id === heroArticle.id) {
    return heroArticle
  }

  const md = markdownById.get(id)
  if (md) {
    return {
      ...md,
      kicker: md.kicker || `${md.format || 'Editorial'} · ${md.desk || 'RioMundo'}`,
      readTime: md.readTime || '6 min de leitura',
      coverAlt: md.coverAlt || md.title,
      caption: md.caption || 'Arquivo editorial RioMundo.',
      Art: md.cover ? null : HeroArt,
    }
  }

  const found = allItems.find((item) => item.id === id)
  if (!found) {
    return heroArticle
  }

  return buildArticleFromItem(found)
}
