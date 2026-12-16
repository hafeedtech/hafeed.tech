import { Schema } from 'effect'

import { BANNER } from './banner'

export const Theme = Schema.Literals(['Light', 'Dark'])
export type Theme = typeof Theme.Type

export const ThemePreference = Schema.Literals(['System', 'Light', 'Dark'])
export type ThemePreference = typeof ThemePreference.Type

export const THEME_STORAGE_KEY = 'hafeed.tech:theme'

export const effectiveTheme = (
  preference: ThemePreference,
  systemTheme: Theme,
): Theme => (preference === 'System' ? systemTheme : preference)

export const oppositeTheme = (theme: Theme): Theme =>
  theme === 'Dark' ? 'Light' : 'Dark'

export const toggledPreference = (
  preference: ThemePreference,
  systemTheme: Theme,
): ThemePreference => {
  const next = oppositeTheme(effectiveTheme(preference, systemTheme))
  return next === systemTheme ? 'System' : next
}

export const themeAttribute = (preference: ThemePreference): string =>
  preference === 'System' ? '' : preference.toLowerCase()

// Width of the console banner, quoted in the "widen the console" hint.
const BANNER_COLUMNS = Math.max(...BANNER.map(line => line.length))

export const THEME_BOOT_SCRIPT = `(function(){var d=document.documentElement;try{var p=localStorage.getItem('${THEME_STORAGE_KEY}');if(p==='Light'||p==='Dark'){d.setAttribute('data-theme',p.toLowerCase())}}catch(e){}d.setAttribute('data-input','pointer');addEventListener('keydown',function(e){if(/^(Tab|Arrow|Enter| |Escape|Home|End|Page)/.test(e.key)){d.setAttribute('data-input','keyboard')}},true);addEventListener('pointerdown',function(){d.setAttribute('data-input','pointer')},true);try{console.log('%c↔ ASCII art looks garbled? Widen the console (it needs ${BANNER_COLUMNS} columns).','font:11px ui-monospace,monospace;color:#8a8a8a');console.log('%c'+${JSON.stringify(BANNER.join('\n'))},'font-family:ui-monospace,Menlo,monospace;font-size:11px;line-height:1');console.log('%cpsst… press \\u0060 (or ²) for a terminal, or add #terminal to the URL.','font:12px ui-monospace,monospace')}catch(e){}})()`
