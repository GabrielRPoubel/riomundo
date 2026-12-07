import { useEffect, useState } from 'react'
import { sections } from '../data.js'
import { assetUrl } from '../utils/assets.js'

function BrasaLink({ className = '' }) {
  return (
    <a
      className={className ? `brasa-link ${className}` : 'brasa-link'}
      href="https://brasamov.com.br"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Iniciativa Brasa — visitar brasamov.com.br"
    >
      <span className="brasa-prefix">Iniciativa </span>
      <span className="brasa-word">
        Brasa
        <span className="brasa-flames" aria-hidden="true">
          <svg className="brasa-flame-svg" viewBox="0 0 24 28">
            <path
              className="flame-outer"
              d="M12 1C12 1 19 8.2 19 15.2C19 20.1 15.9 24 12 24C8.1 24 5 20.1 5 15.2C5 12.1 6.7 9.3 8.1 7.6C7.9 10.1 9.2 11.4 9.2 11.4C9.2 11.4 9.1 5.6 12 1Z"
            />
            <path
              className="flame-inner"
              d="M12 9.5C12 9.5 15.5 13.4 15.5 16.9C15.5 19.6 13.9 21.8 12 21.8C10.1 21.8 8.5 19.6 8.5 16.9C8.5 14.8 10.2 12.4 12 9.5Z"
            />
          </svg>
          <i className="brasa-spark s1" />
          <i className="brasa-spark s2" />
          <i className="brasa-spark s3" />
        </span>
      </span>
    </a>
  )
}

export default function SiteLayout({
  pageClassName = '',
  activeSlug = null,
  progress = null,
  children,
}) {
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    setMenuOpen(false)
  }, [activeSlug, pageClassName])

  useEffect(() => {
    if (!menuOpen) return
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [menuOpen])

  return (
    <div className="site" id="top">
      <a className="skip-link" href="#conteudo">
        Pular para o conteúdo
      </a>
      <div className={pageClassName ? `page ${pageClassName}` : 'page'}>
        {progress !== null && (
          <div
            className="progress-rule"
            role="progressbar"
            aria-label="Progresso de leitura"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress)}
          >
            <span style={{ width: `${progress}%` }} />
          </div>
        )}

        <header className="masthead">
          <div className="masthead-grid">
            <a className="masthead-logo" href="#top" aria-label="RioMundo — voltar à capa">
              <img className="mark-logo" src={assetUrl('/logo1.png')} alt="Logo RioMundo" />
            </a>
            <div className="brand">
              <a className="brand-name" href="#top">
                Rio Mundo
              </a>
              <p className="brand-tagline">Uma nova visão do Brasil</p>
            </div>
            <div className="masthead-actions">
              <button
                type="button"
                className={`mobile-menu-toggle${menuOpen ? ' is-open' : ''}`}
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-expanded={menuOpen}
                aria-controls="mobile-nav-drawer"
                aria-label={menuOpen ? 'Fechar menu de navegação' : 'Abrir menu de navegação'}
              >
                <span className="mobile-menu-bars" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </span>
                <span className="mobile-menu-text">{menuOpen ? 'Fechar' : 'Menu'}</span>
              </button>
            </div>
          </div>
        </header>

        {menuOpen && (
          <div className="mobile-drawer" id="mobile-nav-drawer">
            <div className="mobile-drawer-head">
              <span>Seções do RioMundo</span>
              <BrasaLink />
            </div>
            <ul className="mobile-drawer-list">
              <li>
                <a
                  href="#top"
                  className={activeSlug === null && !pageClassName ? 'mobile-drawer-link is-active' : 'mobile-drawer-link'}
                  onClick={() => setMenuOpen(false)}
                >
                  <span>Capa</span>
                  <span aria-hidden="true">→</span>
                </a>
              </li>
              {sections.map((section) => {
                const isActive = activeSlug === section.slug
                return (
                  <li key={section.slug}>
                    <a
                      href={section.href}
                      className={isActive ? 'mobile-drawer-link is-active' : 'mobile-drawer-link'}
                      aria-current={isActive ? 'page' : undefined}
                      onClick={() => setMenuOpen(false)}
                    >
                      <span>{section.label}</span>
                      <span aria-hidden="true">→</span>
                    </a>
                  </li>
                )
              })}
            </ul>
          </div>
        )}

        <nav className="nav" aria-label="Seções do site">
          <span className="nav-label">Navegue</span>
          <ul className="nav-list">
            {sections.map((section) => {
              const isActive = activeSlug === section.slug
              return (
                <li key={section.slug}>
                  <a
                    href={section.href}
                    className={isActive ? 'nav-link is-active' : 'nav-link'}
                    aria-current={isActive ? 'page' : undefined}
                  >
                    {section.label}
                  </a>
                </li>
              )
            })}
          </ul>
          <BrasaLink className="nav-date" />
        </nav>

        {children}

        <footer className="footer">
          <span className="footer-brand">RIO MUNDO</span>
          <span>Uma nova visão do Brasil</span>
          <span>© 2026 — Todos os direitos reservados</span>
        </footer>
      </div>
    </div>
  )
}
