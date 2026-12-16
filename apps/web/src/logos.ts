import { Schema } from 'effect'

export type Logo = Readonly<{
  src: string
  invertOnDark: boolean
  // Full-colour artwork: grayscale at rest instead of a flat silhouette.
  keepTones: boolean
  // Whether the artwork already spells out the name.
  isWordmark: boolean
}>

export const fromImage = (
  src: string,
  options: Readonly<{
    invertOnDark?: boolean
    keepTones?: boolean
    isWordmark?: boolean
  }> = {},
): Logo => ({
  src,
  invertOnDark: options.invertOnDark ?? false,
  keepTones: options.keepTones ?? false,
  isWordmark: options.isWordmark ?? true,
})

export const LogoKind = Schema.Literals(['Technology', 'Client'])
export type LogoKind = typeof LogoKind.Type

export const SelectedLogo = Schema.Struct({
  kind: LogoKind,
  id: Schema.String,
})
export type SelectedLogo = typeof SelectedLogo.Type
