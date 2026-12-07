// Utilitários leves de mídia: detecção de arquivo direto, YouTube e Spotify,
// além de gerador de áudio demonstrativo em memória (WAV) para previews locais.

const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtu.be',
  'www.youtube-nocookie.com',
])

const SPOTIFY_HOSTS = new Set(['open.spotify.com', 'play.spotify.com'])

export function extractYouTubeId(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null
  const trimmed = rawUrl.trim()

  try {
    const url = new URL(trimmed)
    if (!YOUTUBE_HOSTS.has(url.hostname.toLowerCase())) return null

    if (url.hostname.toLowerCase() === 'youtu.be') {
      const id = url.pathname.replace(/^\/+/, '').split('/')[0]
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null
    }

    const vParam = url.searchParams.get('v')
    if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) return vParam

    const match = url.pathname.match(/^\/(?:embed|shorts|live|v)\/([a-zA-Z0-9_-]{11})/)
    return match ? match[1] : null
  } catch {
    return null
  }
}

export function extractSpotifyEmbed(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null
  const trimmed = rawUrl.trim()

  // Suporta spotify:episode:ID, spotify:track:ID, etc.
  const uriMatch = trimmed.match(/^spotify:(episode|show|track|playlist|album):([a-zA-Z0-9]+)$/)
  if (uriMatch) {
    return {
      entity: uriMatch[1],
      id: uriMatch[2],
      embedUrl: `https://open.spotify.com/embed/${uriMatch[1]}/${uriMatch[2]}?utm_source=generator&theme=0`,
    }
  }

  try {
    const url = new URL(trimmed)
    if (!SPOTIFY_HOSTS.has(url.hostname.toLowerCase())) return null

    const cleanPath = url.pathname
      .replace(/^\/intl-[a-z-]+\//i, '/')
      .replace(/^\/embed\//i, '/')
    const match = cleanPath.match(/^\/(episode|show|track|playlist|album)\/([a-zA-Z0-9]+)/)
    if (!match) return null

    return {
      entity: match[1],
      id: match[2],
      embedUrl: `https://open.spotify.com/embed/${match[1]}/${match[2]}?utm_source=generator&theme=0`,
    }
  } catch {
    return null
  }
}

export function parseMediaSource(rawInput, preferredKind = 'audio') {
  if (!rawInput || typeof rawInput !== 'string') {
    return {
      provider: 'demo',
      kind: preferredKind,
      src: '',
      label: preferredKind === 'video' ? 'Estúdio RioMundo' : 'Áudio RioMundo',
    }
  }

  const trimmed = rawInput.trim()

  // Permite colar um snippet <iframe> completo do YouTube ou Spotify
  let candidate = trimmed
  if (trimmed.startsWith('<iframe')) {
    const srcMatch = trimmed.match(/src=["']([^"']+)["']/i)
    if (srcMatch) candidate = srcMatch[1]
  }

  if (candidate.startsWith('demo://')) {
    return {
      provider: 'demo',
      kind: preferredKind,
      src: candidate,
      label: preferredKind === 'video' ? 'Estúdio RioMundo' : 'Áudio RioMundo',
    }
  }

  const ytId = extractYouTubeId(candidate)
  if (ytId) {
    return {
      provider: 'youtube',
      kind: preferredKind,
      id: ytId,
      src: candidate,
      embedUrl: `https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&rel=0&modestbranding=1`,
      label: 'YouTube',
    }
  }

  const spotify = extractSpotifyEmbed(candidate)
  if (spotify) {
    return {
      provider: 'spotify',
      kind: preferredKind,
      id: spotify.id,
      entity: spotify.entity,
      src: candidate,
      embedUrl: spotify.embedUrl,
      label: 'Spotify',
    }
  }

  return {
    provider: 'file',
    kind: preferredKind,
    src: candidate,
    label: preferredKind === 'video' ? 'Vídeo' : 'Áudio',
  }
}

export function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00'
  const total = Math.floor(seconds)
  const mins = Math.floor(total / 60)
  const secs = total % 60
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

// Gera um WAV PCM leve em memória (vinheta ambiente suave) para que episódios
// de demonstração toquem de verdade no elemento <audio> nativo sem arquivos pesados.
const demoAudioCache = new Map()

export function getDemoAudioBlobUrl(seedKey = 'default', durationSec = 42) {
  if (demoAudioCache.has(seedKey)) return demoAudioCache.get(seedKey)

  const sampleRate = 22050
  const numSamples = Math.floor(sampleRate * durationSec)
  const buffer = new ArrayBuffer(44 + numSamples * 2)
  const view = new DataView(buffer)

  const writeString = (offset, str) => {
    for (let i = 0; i < str.length; i += 1) {
      view.setUint8(offset + i, str.charCodeAt(i))
    }
  }

  writeString(0, 'RIFF')
  view.setUint32(4, 36 + numSamples * 2, true)
  writeString(8, 'WAVE')
  writeString(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  writeString(36, 'data')
  view.setUint32(40, numSamples * 2, true)

  let hash = 0
  for (let i = 0; i < seedKey.length; i += 1) {
    hash = (hash * 31 + seedKey.charCodeAt(i)) % 997
  }

  // Acordes suaves de vinheta editorial (Dó / Lá menor / Fá / Sol)
  const progressions = [
    [220.0, 277.18, 329.63, 246.94],
    [196.0, 246.94, 293.66, 220.0],
    [261.63, 329.63, 392.0, 293.66],
  ]
  const notes = progressions[hash % progressions.length]

  for (let i = 0; i < numSamples; i += 1) {
    const t = i / sampleRate
    const beatIndex = Math.floor(t / 3.5) % notes.length
    const localT = t % 3.5
    const freq = notes[beatIndex]

    const attack = Math.min(1, localT / 0.18)
    const decay = Math.exp(-localT * 0.65)
    const fadeIn = Math.min(1, t / 0.4)
    const fadeOut = Math.min(1, (durationSec - t) / 1.2)
    const env = attack * decay * fadeIn * fadeOut

    const tone =
      Math.sin(2 * Math.PI * freq * t) * 0.55 +
      Math.sin(2 * Math.PI * freq * 1.5 * t) * 0.25 +
      Math.sin(2 * Math.PI * freq * 0.5 * t) * 0.2

    const sample = Math.max(-1, Math.min(1, tone * env * 0.26))
    view.setInt16(44 + i * 2, Math.round(sample * 32767), true)
  }

  const blob = new Blob([buffer], { type: 'audio/wav' })
  const url = URL.createObjectURL(blob)
  demoAudioCache.set(seedKey, url)
  return url
}
