import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useMedia } from '../context/MediaContext.jsx'
import { formatTime } from '../utils/media.js'
import { assetUrl } from '../utils/assets.js'

const RATES = [1, 1.25, 1.5, 2]

function PersistentAudioDock() {
  const {
    audioTrack,
    audioPlaying,
    setAudioPlaying,
    audioMinimized,
    setAudioMinimized,
    closeAudio,
    audioControlsRef,
  } = useMedia()

  const audioRef = useRef(null)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [rateIndex, setRateIndex] = useState(0)
  const [muted, setMuted] = useState(false)
  const [videoCollapsed, setVideoCollapsed] = useState(false)
  const [volume, setVolume] = useState(0.9)

  const isNative = audioTrack && (audioTrack.provider === 'file' || audioTrack.provider === 'demo')

  useEffect(() => {
    setCurrentTime(0)
    setDuration(0)
    setRateIndex(0)

    if (!isNative || !audioRef.current) return
    const el = audioRef.current
    el.playbackRate = 1
    el.volume = volume
    el.muted = muted
    el.currentTime = 0
    const playPromise = el.play()
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => setAudioPlaying(false))
    }
  }, [audioTrack?.id, audioTrack?.src, isNative])

  useEffect(() => {
    audioControlsRef.current = {
      togglePlay: () => {
        const el = audioRef.current
        if (!el) return
        if (el.paused) {
          el.play().catch(() => {})
        } else {
          el.pause()
        }
      },
    }
    return () => {
      audioControlsRef.current = null
    }
  }, [audioControlsRef, audioTrack?.id])

  if (!audioTrack) return null

  const handleTogglePlay = () => {
    audioControlsRef.current?.togglePlay()
  }

  const handleSeek = (event) => {
    const nextTime = Number(event.target.value)
    setCurrentTime(nextTime)
    if (audioRef.current) audioRef.current.currentTime = nextTime
  }

  const handleSkip = (delta) => {
    if (!audioRef.current) return
    const max = duration || audioRef.current.duration || 0
    const next = Math.min(max, Math.max(0, audioRef.current.currentTime + delta))
    audioRef.current.currentTime = next
    setCurrentTime(next)
  }

  const handleCycleRate = () => {
    const nextIndex = (rateIndex + 1) % RATES.length
    setRateIndex(nextIndex)
    if (audioRef.current) audioRef.current.playbackRate = RATES[nextIndex]
  }

  const handleToggleMute = () => {
    const nextMuted = !muted
    setMuted(nextMuted)
    if (audioRef.current) audioRef.current.muted = nextMuted
  }

  const handleVolumeChange = (event) => {
    const nextVol = Number(event.target.value)
    setVolume(nextVol)
    setMuted(nextVol === 0)
    if (audioRef.current) {
      audioRef.current.volume = nextVol
      audioRef.current.muted = nextVol === 0
    }
  }

  const progressPct = duration > 0 ? (currentTime / duration) * 100 : 0

  return (
    <aside
      className={`audio-dock${audioMinimized ? ' is-minimized' : ''}`}
      aria-label="Player persistente de áudio"
    >
      {isNative && (
        <audio
          ref={audioRef}
          src={audioTrack.src}
          preload="metadata"
          onPlay={() => setAudioPlaying(true)}
          onPause={() => setAudioPlaying(false)}
          onEnded={() => setAudioPlaying(false)}
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime || 0)}
        />
      )}

      <div className="audio-dock-inner">
        <div className="audio-dock-info">
          <div
            className="audio-dock-thumb"
            style={audioTrack.coverBg ? { backgroundColor: audioTrack.coverBg } : undefined}
          >
            {audioTrack.cover ? (
              <img src={assetUrl(audioTrack.cover)} alt="" aria-hidden="true" />
            ) : (
              <span className="audio-dock-badge-icon" aria-hidden="true">♪</span>
            )}
          </div>
          <div className="audio-dock-meta">
            <div className="audio-dock-tags">
              <span className="media-pill">{audioTrack.label}</span>
              {audioPlaying && isNative && (
                <span className="media-live-eq" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
              )}
            </div>
            <a className="audio-dock-title" href={audioTrack.returnHref}>
              {audioTrack.title}
            </a>
            <span className="audio-dock-author">{audioTrack.author}</span>
          </div>
        </div>

        {isNative ? (
          <div className="audio-dock-controls">
            <div className="audio-dock-buttons">
              <button
                type="button"
                className="media-btn"
                onClick={() => handleSkip(-15)}
                aria-label="Voltar 15 segundos"
                title="Voltar 15s"
              >
                -15s
              </button>
              <button
                type="button"
                className="media-btn media-btn-primary"
                onClick={handleTogglePlay}
                aria-label={audioPlaying ? 'Pausar áudio' : 'Reproduzir áudio'}
              >
                {audioPlaying ? '❚❚' : '▶'}
              </button>
              <button
                type="button"
                className="media-btn"
                onClick={() => handleSkip(15)}
                aria-label="Avançar 15 segundos"
                title="Avançar 15s"
              >
                +15s
              </button>
              <button
                type="button"
                className="media-btn"
                onClick={handleCycleRate}
                aria-label="Velocidade de reprodução"
                title="Velocidade"
              >
                {RATES[rateIndex]}x
              </button>
            </div>

            <div className="audio-dock-scrubber">
              <span className="media-time">{formatTime(currentTime)}</span>
              <input
                type="range"
                className="media-range"
                min={0}
                max={duration || 100}
                step={0.1}
                value={currentTime}
                onChange={handleSeek}
                style={{ '--progress': `${progressPct}%` }}
                aria-label="Linha do tempo do áudio"
              />
              <span className="media-time">
                {duration ? formatTime(duration) : audioTrack.durationLabel || '00:00'}
              </span>
            </div>
          </div>
        ) : (
          <div className="audio-dock-embed">
            <iframe
              key={audioTrack.embedUrl}
              src={audioTrack.embedUrl}
              title={audioTrack.title}
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              loading="eager"
            />
          </div>
        )}

        <div className="audio-dock-actions">
          {isNative && (
            <div className="media-volume">
              <button
                type="button"
                className="media-btn"
                onClick={handleToggleMute}
                aria-label={muted ? 'Ativar som' : 'Silenciar'}
                title={muted ? 'Ativar som' : 'Silenciar'}
              >
                {muted ? 'Mudo' : 'Som'}
              </button>
              <input
                type="range"
                className="media-range media-volume-range"
                min={0}
                max={1}
                step={0.05}
                value={muted ? 0 : volume}
                onChange={handleVolumeChange}
                style={{ '--progress': `${(muted ? 0 : volume) * 100}%` }}
                aria-label="Volume do áudio"
              />
            </div>
          )}

          {!isNative && (
            <button
              type="button"
              className="media-btn"
              onClick={() => setAudioMinimized((prev) => !prev)}
              aria-label={audioMinimized ? 'Expandir player' : 'Minimizar player'}
            >
              {audioMinimized ? 'Expandir' : 'Reduzir'}
            </button>
          )}

          <button
            type="button"
            className="media-btn media-btn-close"
            onClick={closeAudio}
            aria-label="Fechar player de áudio"
            title="Parar e fechar"
          >
            ✕
          </button>
        </div>
      </div>
    </aside>
  )
}

function PersistentVideoHost() {
  const {
    shellRef,
    audioTrack,
    videoTrack,
    videoPlaying,
    setVideoPlaying,
    videoForceFloating,
    setVideoForceFloating,
    videoSlot,
    closeVideo,
    videoControlsRef,
  } = useMedia()

  const videoElRef = useRef(null)
  const demoAudioRef = useRef(null)
  const stageRef = useRef(null)
  const [dockRect, setDockRect] = useState(null)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [rateIndex, setRateIndex] = useState(0)
  const [muted, setMuted] = useState(false)
  const [videoCollapsed, setVideoCollapsed] = useState(false)

  const shouldDock = Boolean(
    videoTrack &&
      !videoForceFloating &&
      videoSlot &&
      videoSlot.element &&
      videoSlot.trackId === videoTrack.id,
  )

  useLayoutEffect(() => {
    if (!shouldDock || !videoSlot?.element || !shellRef.current) {
      setDockRect(null)
      return
    }

    const measure = () => {
      const slotEl = videoSlot.element
      const shellEl = shellRef.current
      if (!slotEl || !shellEl || !slotEl.isConnected) {
        setDockRect(null)
        return
      }
      const slotBounds = slotEl.getBoundingClientRect()
      const shellBounds = shellEl.getBoundingClientRect()
      setDockRect({
        top: slotBounds.top - shellBounds.top,
        left: slotBounds.left - shellBounds.left,
        width: slotBounds.width,
        height: slotBounds.height,
      })
    }

    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(videoSlot.element)
    observer.observe(shellRef.current)
    window.addEventListener('resize', measure)

    const rafId = window.requestAnimationFrame(measure)
    const timerId = window.setTimeout(measure, 180)

    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
      window.cancelAnimationFrame(rafId)
      window.clearTimeout(timerId)
    }
  }, [shouldDock, videoSlot, shellRef])

  const provider = videoTrack?.provider
  const isFileVideo = provider === 'file'
  const isDemoVideo = provider === 'demo'
  const isEmbedVideo = provider === 'youtube' || provider === 'spotify'

  useEffect(() => {
    setCurrentTime(0)
    setDuration(0)
    setRateIndex(0)

    if (isFileVideo && videoElRef.current) {
      const el = videoElRef.current
      el.playbackRate = 1
      el.muted = muted
      el.currentTime = 0
      el.play().catch(() => setVideoPlaying(false))
    } else if (isDemoVideo && demoAudioRef.current) {
      const el = demoAudioRef.current
      el.playbackRate = 1
      el.muted = muted
      el.currentTime = 0
      el.play().catch(() => setVideoPlaying(false))
    }
  }, [videoTrack?.id, videoTrack?.src, isFileVideo, isDemoVideo])

  useEffect(() => {
    videoControlsRef.current = {
      togglePlay: () => {
        const el = isFileVideo ? videoElRef.current : isDemoVideo ? demoAudioRef.current : null
        if (!el) return
        if (el.paused) {
          el.play().catch(() => {})
        } else {
          el.pause()
        }
      },
    }
    return () => {
      videoControlsRef.current = null
    }
  }, [videoControlsRef, isFileVideo, isDemoVideo, videoTrack?.id])

  if (!videoTrack) return null

  const mediaEl = isFileVideo ? videoElRef.current : isDemoVideo ? demoAudioRef.current : null

  const handleTogglePlay = () => {
    videoControlsRef.current?.togglePlay()
  }

  const handleSeek = (event) => {
    const next = Number(event.target.value)
    setCurrentTime(next)
    if (mediaEl) mediaEl.currentTime = next
  }

  const handleCycleRate = () => {
    const nextIndex = (rateIndex + 1) % RATES.length
    setRateIndex(nextIndex)
    if (mediaEl) mediaEl.playbackRate = RATES[nextIndex]
  }

  const handleToggleMute = () => {
    const nextMuted = !muted
    setMuted(nextMuted)
    if (mediaEl) mediaEl.muted = nextMuted
  }

  const handleFullscreen = () => {
    const target = stageRef.current
    if (!target) return
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {})
    } else if (target.requestFullscreen) {
      target.requestFullscreen().catch(() => {})
    }
  }

  const isDocked = Boolean(shouldDock && dockRect)
  const isCollapsed = !isDocked && videoCollapsed
  const hostStyle = isDocked
    ? {
        top: `${dockRect.top}px`,
        left: `${dockRect.left}px`,
        width: `${dockRect.width}px`,
        height: `${dockRect.height}px`,
      }
    : undefined

  const progressPct = duration > 0 ? (currentTime / duration) * 100 : 0

  return (
    <section
      ref={stageRef}
      className={`video-host ${isDocked ? 'is-docked' : 'is-floating'}${
        !isDocked && audioTrack ? ' has-audio-dock' : ''
      }${isCollapsed ? ' is-collapsed' : ''}`}
      style={hostStyle}
      aria-label={`Player de vídeo: ${videoTrack.title}`}
    >
      <div className="video-host-bar">
        <span className="video-host-badge">{videoTrack.label}</span>
        <span className="video-host-title" title={videoTrack.title}>
          {videoTrack.title}
        </span>
        <div className="video-host-bar-actions">
          {isDocked ? (
            <button
              type="button"
              className="media-btn media-btn-sm"
              onClick={() => {
                setVideoCollapsed(false)
                setVideoForceFloating(true)
              }}
              title="Soltar em miniplayer flutuante"
            >
              Miniplayer
            </button>
          ) : (
            <>
              <button
                type="button"
                className="media-btn media-btn-sm"
                onClick={() => setVideoCollapsed((prev) => !prev)}
                aria-label={isCollapsed ? 'Expandir miniplayer' : 'Recolher miniplayer'}
                title={isCollapsed ? 'Expandir' : 'Recolher'}
              >
                {isCollapsed ? '▢' : '—'}
              </button>
              <a
                className="media-btn media-btn-sm"
                href={videoTrack.returnHref}
                onClick={() => {
                  setVideoCollapsed(false)
                  setVideoForceFloating(false)
                }}
                title="Voltar ao palco do vídeo"
              >
                Abrir palco
              </a>
            </>
          )}
          <button
            type="button"
            className="media-btn media-btn-sm media-btn-close"
            onClick={closeVideo}
            aria-label="Fechar player de vídeo"
            title="Parar e fechar"
          >
            ✕
          </button>
        </div>
      </div>

      <div className="video-host-stage">
        {isEmbedVideo && (
          <iframe
            key={videoTrack.embedUrl}
            className="video-host-iframe"
            src={videoTrack.embedUrl}
            title={videoTrack.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowFullScreen
          />
        )}

        {isFileVideo && (
          <video
            ref={videoElRef}
            className="video-host-video"
            src={videoTrack.src}
            playsInline
            onClick={handleTogglePlay}
            onPlay={() => setVideoPlaying(true)}
            onPause={() => setVideoPlaying(false)}
            onEnded={() => setVideoPlaying(false)}
            onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
            onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime || 0)}
          />
        )}

        {isDemoVideo && (
          <>
            <audio
              ref={demoAudioRef}
              src={videoTrack.src}
              preload="metadata"
              onPlay={() => setVideoPlaying(true)}
              onPause={() => setVideoPlaying(false)}
              onEnded={() => setVideoPlaying(false)}
              onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
              onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime || 0)}
            />
            <div
              className={`demo-video-canvas${videoPlaying ? ' is-playing' : ''}`}
              onClick={handleTogglePlay}
              role="button"
              tabIndex={0}
              aria-label={videoPlaying ? 'Pausar vídeo' : 'Reproduzir vídeo'}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  handleTogglePlay()
                }
              }}
            >
              <svg
                className="demo-video-bg"
                viewBox="0 0 800 450"
                preserveAspectRatio="xMidYMid slice"
                aria-hidden="true"
              >
                <rect width="800" height="450" fill="#213435" />
                <path d="M0 0h340L150 450H0z" fill="#46685b" />
                <path d="M560 0h240v450H420z" fill="#2d4038" />
                <circle className="demo-orbit" cx="610" cy="210" r="115" fill="#648a64" />
                <circle cx="610" cy="210" r="72" fill="#e1e3ac" />
                <path d="M610 138a72 72 0 0 1 72 72h-72z" fill="#213435" />
                <rect x="44" y="42" width="144" height="144" fill="none" stroke="#e1e3ac" strokeWidth="4" />
                <circle cx="116" cy="114" r="36" fill="#a6b985" />
              </svg>

              <div className="demo-video-overlay">
                <div className="demo-video-top">
                  <span className="demo-video-tag">
                    {videoPlaying ? '● NO AR · ESTÚDIO RIOMUNDO' : '❚❚ PAUSADO · ESTÚDIO RIOMUNDO'}
                  </span>
                  <span className="demo-video-timecode">{formatTime(currentTime)}</span>
                </div>
                <div className="demo-video-center">
                  {videoTrack.cover && (
                    <img
                      className="demo-video-thumb"
                      src={assetUrl(videoTrack.cover)}
                      alt=""
                      aria-hidden="true"
                    />
                  )}
                  <div className="demo-video-copy">
                    <p className="demo-video-headline">{videoTrack.title}</p>
                    <p className="demo-video-author">Por {videoTrack.author}</p>
                    <div className="demo-wave" aria-hidden="true">
                      <span />
                      <span />
                      <span />
                      <span />
                      <span />
                      <span />
                      <span />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      {(isFileVideo || isDemoVideo) && (
        <div className="video-host-controls">
          <button
            type="button"
            className="media-btn media-btn-primary media-btn-sm"
            onClick={handleTogglePlay}
            aria-label={videoPlaying ? 'Pausar vídeo' : 'Reproduzir vídeo'}
          >
            {videoPlaying ? '❚❚' : '▶'}
          </button>

          <span className="media-time">{formatTime(currentTime)}</span>

          <input
            type="range"
            className="media-range"
            min={0}
            max={duration || 100}
            step={0.1}
            value={currentTime}
            onChange={handleSeek}
            style={{ '--progress': `${progressPct}%` }}
            aria-label="Linha do tempo do vídeo"
          />

          <span className="media-time">
            {duration ? formatTime(duration) : videoTrack.durationLabel || '00:00'}
          </span>

          <button
            type="button"
            className="media-btn media-btn-sm media-btn-optional"
            onClick={handleCycleRate}
            title="Velocidade"
          >
            {RATES[rateIndex]}x
          </button>

          <button
            type="button"
            className="media-btn media-btn-sm"
            onClick={handleToggleMute}
            title={muted ? 'Ativar som' : 'Silenciar'}
          >
            {muted ? 'Mudo' : 'Som'}
          </button>

          <button
            type="button"
            className="media-btn media-btn-sm media-btn-optional"
            onClick={handleFullscreen}
            title="Tela cheia"
            aria-label="Tela cheia"
          >
            ⛶
          </button>
        </div>
      )}
    </section>
  )
}

export default function PersistentMediaHost() {
  return (
    <>
      <PersistentVideoHost />
      <PersistentAudioDock />
    </>
  )
}
