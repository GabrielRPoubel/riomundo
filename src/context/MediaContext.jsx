import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from 'react'
import { getDemoAudioBlobUrl, parseMediaSource } from '../utils/media.js'
import { assetUrl } from '../utils/assets.js'

const MediaContext = createContext(null)

function normalizeTrack(raw, kind) {
  const parsed = parseMediaSource(raw.src, kind)
  const resolvedSrc =
    parsed.provider === 'demo'
      ? getDemoAudioBlobUrl(`${kind}-${raw.id || raw.title || 'demo'}`, kind === 'video' ? 48 : 42)
      : parsed.provider === 'file'
        ? assetUrl(parsed.src)
        : parsed.src

  return {
    id: raw.id || `${kind}-${Date.now()}`,
    title: raw.title || (kind === 'video' ? 'Vídeo RioMundo' : 'Áudio RioMundo'),
    author: raw.author || 'Redação RioMundo',
    date: raw.date || '',
    cover: raw.cover || null,
    coverBg: raw.coverBg || undefined,
    articleId: raw.articleId || null,
    returnHref:
      raw.returnHref ||
      (raw.articleId
        ? `#materia/${raw.articleId}`
        : kind === 'video'
          ? '#categoria/entrevistas'
          : '#categoria/podcasts'),
    durationLabel: raw.durationLabel || '',
    kind,
    provider: parsed.provider,
    label: parsed.label,
    src: resolvedSrc,
    originalSrc: raw.src || '',
    embedUrl: parsed.embedUrl || null,
  }
}

export function MediaProvider({ children }) {
  const shellRef = useRef(null)
  const audioControlsRef = useRef(null)
  const videoControlsRef = useRef(null)

  const [audioTrack, setAudioTrack] = useState(null)
  const [audioPlaying, setAudioPlaying] = useState(false)
  const [audioMinimized, setAudioMinimized] = useState(false)

  const [videoTrack, setVideoTrack] = useState(null)
  const [videoPlaying, setVideoPlaying] = useState(false)
  const [videoForceFloating, setVideoForceFloating] = useState(false)
  const [videoSlot, setVideoSlot] = useState(null)

  const playAudio = useCallback(
    (rawTrack) => {
      if (audioTrack && rawTrack.id === audioTrack.id && rawTrack.src === audioTrack.originalSrc) {
        if (audioTrack.provider === 'file' || audioTrack.provider === 'demo') {
          audioControlsRef.current?.togglePlay()
        } else {
          setAudioMinimized(false)
        }
        return
      }
      const next = normalizeTrack(rawTrack, 'audio')
      setAudioTrack(next)
      setAudioMinimized(false)
      setAudioPlaying(true)
    },
    [audioTrack],
  )

  const toggleAudio = useCallback(() => {
    audioControlsRef.current?.togglePlay()
  }, [])

  const closeAudio = useCallback(() => {
    setAudioPlaying(false)
    setAudioTrack(null)
    setAudioMinimized(false)
  }, [])

  const playVideo = useCallback(
    (rawTrack, options = {}) => {
      if (videoTrack && rawTrack.id === videoTrack.id && rawTrack.src === videoTrack.originalSrc) {
        if (options.dock !== false) setVideoForceFloating(false)
        if (videoTrack.provider === 'file' || videoTrack.provider === 'demo') {
          videoControlsRef.current?.togglePlay()
        }
        return
      }
      const next = normalizeTrack(rawTrack, 'video')
      setVideoTrack(next)
      setVideoForceFloating(Boolean(options.floating))
      setVideoPlaying(true)
    },
    [videoTrack],
  )

  const toggleVideo = useCallback(() => {
    videoControlsRef.current?.togglePlay()
  }, [])

  const closeVideo = useCallback(() => {
    setVideoPlaying(false)
    setVideoTrack(null)
    setVideoForceFloating(false)
  }, [])

  const registerVideoSlot = useCallback((slot) => {
    setVideoSlot(slot)
  }, [])

  const unregisterVideoSlot = useCallback((slotElement) => {
    setVideoSlot((current) => (current && current.element === slotElement ? null : current))
  }, [])

  const value = useMemo(
    () => ({
      shellRef,
      audioControlsRef,
      videoControlsRef,
      audioTrack,
      audioPlaying,
      setAudioPlaying,
      audioMinimized,
      setAudioMinimized,
      playAudio,
      toggleAudio,
      closeAudio,
      videoTrack,
      videoPlaying,
      setVideoPlaying,
      videoForceFloating,
      setVideoForceFloating,
      videoSlot,
      registerVideoSlot,
      unregisterVideoSlot,
      playVideo,
      toggleVideo,
      closeVideo,
    }),
    [
      audioTrack,
      audioPlaying,
      audioMinimized,
      playAudio,
      toggleAudio,
      closeAudio,
      videoTrack,
      videoPlaying,
      videoForceFloating,
      videoSlot,
      registerVideoSlot,
      unregisterVideoSlot,
      playVideo,
      toggleVideo,
      closeVideo,
    ],
  )

  return <MediaContext.Provider value={value}>{children}</MediaContext.Provider>
}

export function useMedia() {
  const ctx = useContext(MediaContext)
  if (!ctx) throw new Error('useMedia must be used within MediaProvider')
  return ctx
}
