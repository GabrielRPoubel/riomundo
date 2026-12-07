import { useEffect, useRef } from 'react'
import { useMedia } from '../context/MediaContext.jsx'
import { parseMediaSource } from '../utils/media.js'
import { assetUrl } from '../utils/assets.js'

// Espaço reservado no layout onde o player persistente de vídeo se encaixa
// sem desmontar o <video> ou o <iframe> ao trocar de página.
export function VideoTheaterSlot({ track }) {
  const slotRef = useRef(null)
  const {
    videoTrack,
    videoPlaying,
    videoForceFloating,
    setVideoForceFloating,
    playVideo,
    registerVideoSlot,
    unregisterVideoSlot,
  } = useMedia()

  const isThisTrackActive = Boolean(videoTrack && videoTrack.id === track.id)
  const isDockedHere = isThisTrackActive && !videoForceFloating

  useEffect(() => {
    const el = slotRef.current
    if (!el || !track?.id) return
    registerVideoSlot({ element: el, trackId: track.id })
    return () => unregisterVideoSlot(el)
  }, [track?.id, registerVideoSlot, unregisterVideoSlot])

  const parsed = parseMediaSource(track.src, 'video')

  return (
    <div
      ref={slotRef}
      className={`video-slot${isDockedHere ? ' is-occupied' : ''}`}
      data-track-id={track.id}
    >
      {!isDockedHere && (
        <div
          className="video-slot-poster"
          style={track.coverBg ? { backgroundColor: track.coverBg } : undefined}
        >
          {track.cover && (
            <img className="video-slot-cover" src={assetUrl(track.cover)} alt="" aria-hidden="true" />
          )}
          <div className="video-slot-scrim">
            <div className="video-slot-badges">
              <span className="media-pill">{parsed.label}</span>
              {track.durationLabel && <span className="media-pill is-light">{track.durationLabel}</span>}
            </div>

            <button
              type="button"
              className="video-slot-play"
              onClick={() => {
                if (isThisTrackActive) {
                  setVideoForceFloating(false)
                } else {
                  playVideo(track)
                }
              }}
            >
              <span className="video-slot-play-icon" aria-hidden="true">▶</span>
              <span>
                {isThisTrackActive
                  ? 'Trazer vídeo de volta ao palco'
                  : 'Reproduzir vídeo'}
              </span>
            </button>

            <p className="video-slot-hint">
              {isThisTrackActive && videoPlaying
                ? 'Em reprodução no miniplayer flutuante'
                : 'Continua tocando mesmo se você navegar para outra página'}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

// Bloco editorial inline para áudio dentro de uma matéria (conecta ao dock persistente).
export function InlineAudioCard({ track }) {
  const { audioTrack, audioPlaying, playAudio } = useMedia()
  const isCurrent = Boolean(audioTrack && audioTrack.id === track.id)
  const isPlayingCurrent = isCurrent && audioPlaying
  const parsed = parseMediaSource(track.src, 'audio')

  return (
    <div className={`inline-audio-card${isCurrent ? ' is-active' : ''}`}>
      <button
        type="button"
        className="inline-audio-play"
        onClick={() => playAudio(track)}
        aria-label={isPlayingCurrent ? `Pausar ${track.title}` : `Ouvir ${track.title}`}
      >
        {isPlayingCurrent ? '❚❚' : '▶'}
      </button>

      <div className="inline-audio-body">
        <div className="inline-audio-kicker">
          <span className="media-pill">{parsed.label}</span>
          {track.durationLabel && <span className="inline-audio-duration">{track.durationLabel}</span>}
          {isPlayingCurrent && <span className="inline-audio-status">Tocando no player</span>}
        </div>
        <p className="inline-audio-title">{track.title}</p>
        <p className="inline-audio-note">
          O áudio segue tocando no rodapé enquanto você lê ou navega pelo RioMundo.
        </p>
      </div>
    </div>
  )
}
