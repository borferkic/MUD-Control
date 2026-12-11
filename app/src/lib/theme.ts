// Tema visual: "system" (estilo Windows, por defecto) o "neon" (Synthwave '84).
// Ambos siguen el modo claro u oscuro de Windows; se aplica con data-theme en <html>.
export type Theme = 'system' | 'neon'

export function loadTheme(): Theme {
  try { return localStorage.getItem('mud.theme') === 'neon' ? 'neon' : 'system' } catch { return 'system' }
}
export function applyTheme(t: Theme) {
  document.documentElement.dataset.theme = t
  try { if (t === 'system') localStorage.removeItem('mud.theme'); else localStorage.setItem('mud.theme', t) } catch { /* sin almacenamiento */ }
}
