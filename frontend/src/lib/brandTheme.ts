export type BrandColors = {
  brand_primary_color: string
  brand_accent_color: string
}

export type BrandTokens = {
  primary: string
  brandDeep: string
  accent: string
  accentOnDark: string
  accentOnLight: string
  onBrand: string
  onAccent: string
}

type Channels = [number, number, number]

export const DEFAULT_BRAND_COLORS: BrandColors = {
  brand_primary_color: '#142B4A',
  brand_accent_color: '#C9A45C',
}

const DARK_FOREGROUND = '#0B1F36'
const LIGHT_FOREGROUND = '#FFFFFF'
const MIN_TEXT_CONTRAST = 4.5
const MIN_ACCENT_DISTINCTION = 1.25

function normalizeHex(value: string): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  if (!/^#[0-9a-fA-F]{6}$/.test(trimmed)) return null
  return trimmed.toUpperCase()
}

function channelsFor(value: string): Channels | null {
  const normalized = normalizeHex(value)
  if (!normalized) return null
  return [
    parseInt(normalized.slice(1, 3), 16),
    parseInt(normalized.slice(3, 5), 16),
    parseInt(normalized.slice(5, 7), 16),
  ]
}

function channelsString(value: string): string {
  const channels = channelsFor(value) ?? channelsFor(DEFAULT_BRAND_COLORS.brand_primary_color)
  return (channels ?? [20, 43, 74]).join(' ')
}

function relativeLuminance(value: string): number | null {
  const channels = channelsFor(value)
  if (!channels) return null
  const linear = channels.map((channel) => {
    const normalized = channel / 255
    return normalized <= 0.03928
      ? normalized / 12.92
      : ((normalized + 0.055) / 1.055) ** 2.4
  }) as Channels
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]
}

export function contrastRatio(first: string, second: string): number {
  const firstLuminance = relativeLuminance(first)
  const secondLuminance = relativeLuminance(second)
  if (firstLuminance === null || secondLuminance === null) return 0
  const lighter = Math.max(firstLuminance, secondLuminance)
  const darker = Math.min(firstLuminance, secondLuminance)
  return (lighter + 0.05) / (darker + 0.05)
}

function foregroundFor(value: string): string {
  const lightContrast = contrastRatio(value, LIGHT_FOREGROUND)
  const darkContrast = contrastRatio(value, DARK_FOREGROUND)
  return lightContrast >= darkContrast ? LIGHT_FOREGROUND : DARK_FOREGROUND
}

function mixColors(first: string, second: string, weight: number): string {
  const firstChannels = channelsFor(first)
  const secondChannels = channelsFor(second)
  if (!firstChannels || !secondChannels) return first
  const mixed = firstChannels.map((channel, index) =>
    Math.round(channel * (1 - weight) + secondChannels[index] * weight)
      .toString(16)
      .padStart(2, '0'),
  )
  return `#${mixed.join('').toUpperCase()}`
}

function deriveBrandDeep(primary: string): string {
  for (const weight of [0.18, 0.28, 0.38, 0.48, 0.58, 0.68]) {
    const candidate = mixColors(primary, '#000000', weight)
    if (contrastRatio(candidate, LIGHT_FOREGROUND) >= MIN_TEXT_CONTRAST) return candidate
  }
  return mixColors(primary, '#000000', 0.78)
}

function deriveAccentOnDark(accent: string, surface: string): string {
  if (contrastRatio(accent, surface) >= MIN_TEXT_CONTRAST) return accent
  for (const weight of [0.12, 0.24, 0.36, 0.48, 0.6, 0.72]) {
    const candidate = mixColors(accent, LIGHT_FOREGROUND, weight)
    if (contrastRatio(candidate, surface) >= MIN_TEXT_CONTRAST) return candidate
  }
  return LIGHT_FOREGROUND
}

function deriveAccentOnLight(accent: string): string {
  if (contrastRatio(accent, LIGHT_FOREGROUND) >= MIN_TEXT_CONTRAST) return accent
  for (const weight of [0.12, 0.24, 0.36, 0.48, 0.6, 0.72]) {
    const candidate = mixColors(accent, '#000000', weight)
    if (contrastRatio(candidate, LIGHT_FOREGROUND) >= MIN_TEXT_CONTRAST) return candidate
  }
  return DARK_FOREGROUND
}

export function validateBrandColors(colors: BrandColors): { valid: boolean; message?: string } {
  const primary = normalizeHex(colors.brand_primary_color)
  const accent = normalizeHex(colors.brand_accent_color)
  if (!primary || !accent) {
    return { valid: false, message: 'Enter six-digit hex colors such as #142B4A.' }
  }
  const primaryContrast = Math.max(
    contrastRatio(primary, LIGHT_FOREGROUND),
    contrastRatio(primary, DARK_FOREGROUND),
  )
  const accentContrast = Math.max(
    contrastRatio(accent, LIGHT_FOREGROUND),
    contrastRatio(accent, DARK_FOREGROUND),
  )
  if (primaryContrast < MIN_TEXT_CONTRAST || accentContrast < MIN_TEXT_CONTRAST) {
    return { valid: false, message: 'Choose colors that keep labels readable on both surfaces.' }
  }
  if (contrastRatio(primary, accent) < MIN_ACCENT_DISTINCTION) {
    return { valid: false, message: 'Choose an accent color that stands apart from the primary color.' }
  }
  return { valid: true }
}

export function deriveBrandTokens(colors: BrandColors): BrandTokens | null {
  if (!validateBrandColors(colors).valid) return null
  const primary = normalizeHex(colors.brand_primary_color)
  const accent = normalizeHex(colors.brand_accent_color)
  if (!primary || !accent) return null
  const brandDeep = deriveBrandDeep(primary)
  return {
    primary,
    brandDeep,
    accent,
    accentOnDark: deriveAccentOnDark(accent, brandDeep),
    accentOnLight: deriveAccentOnLight(accent),
    onBrand: foregroundFor(primary),
    onAccent: foregroundFor(accent),
  }
}

export function cssVariablesFor(tokens: BrandTokens): Record<string, string> {
  return {
    '--color-brand': channelsString(tokens.primary),
    '--color-brand-deep': channelsString(tokens.brandDeep),
    '--color-accent': channelsString(tokens.accent),
    '--color-accent-on-dark': channelsString(tokens.accentOnDark),
    '--color-accent-on-light': channelsString(tokens.accentOnLight),
    '--color-on-brand': channelsString(tokens.onBrand),
    '--color-on-accent': channelsString(tokens.onAccent),
  }
}

export function applyBrandTheme(colors: BrandColors): boolean {
  const tokens = deriveBrandTokens(colors) ?? deriveBrandTokens(DEFAULT_BRAND_COLORS)
  if (!tokens || typeof document === 'undefined') return false
  const variables = cssVariablesFor(tokens)
  Object.entries(variables).forEach(([name, value]) => {
    document.documentElement.style.setProperty(name, value)
  })
  return true
}

export function readBrandColors(value: unknown): BrandColors | null {
  if (typeof value !== 'string') return null
  try {
    const parsed = JSON.parse(value) as Partial<BrandColors>
    if (typeof parsed.brand_primary_color !== 'string' || typeof parsed.brand_accent_color !== 'string') {
      return null
    }
    const colors = {
      brand_primary_color: parsed.brand_primary_color,
      brand_accent_color: parsed.brand_accent_color,
    }
    return validateBrandColors(colors).valid ? colors : null
  } catch {
    return null
  }
}
