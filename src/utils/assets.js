// Resolve caminhos de arquivos em public/ respeitando o base path do Vite
// (funciona tanto em "/" local quanto em "/riomundo/" no GitHub Pages).
export function assetUrl(src) {
  if (!src || typeof src !== 'string') return src
  if (/^(https?:|data:|blob:|demo:|#)/i.test(src)) return src
  const base = import.meta.env.BASE_URL || './'
  const cleanBase = base.endsWith('/') ? base : `${base}/`
  const cleanPath = src.replace(/^\/+/, '')
  return `${cleanBase}${cleanPath}`
}
