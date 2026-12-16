// Shared by the terminal easter egg (src/terminal.ts) and the browser console
// greeting (THEME_BOOT_SCRIPT, src/theme.ts). No dependencies on purpose.

// "hafeed.tech_" in the figlet "ANSI Shadow" style, shown when the terminal
// opens (89 columns).
export const BANNER: ReadonlyArray<string> = [
  '██╗  ██╗ █████╗ ███████╗███████╗███████╗██████╗ ████████╗███████╗ ██████╗██╗  ██╗',
  '██║  ██║██╔══██╗██╔════╝██╔════╝██╔════╝██╔══██╗╚══██╔══╝██╔════╝██╔════╝██║  ██║',
  '███████║███████║█████╗  █████╗  █████╗  ██║  ██║   ██║   █████╗  ██║     ███████║',
  '██╔══██║██╔══██║██╔══╝  ██╔══╝  ██╔══╝  ██║  ██║   ██║   ██╔══╝  ██║     ██╔══██║',
  '██║  ██║██║  ██║██║     ███████╗███████╗██████╔╝██╗██║   ███████╗╚██████╗██║  ██║███████╗',
  '╚═╝  ╚═╝╚═╝  ╚═╝╚═╝     ╚══════╝╚══════╝╚═════╝ ╚═╝╚═╝   ╚══════╝ ╚═════╝╚═╝  ╚═╝╚══════╝',
]
