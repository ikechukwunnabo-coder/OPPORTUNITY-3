import { describe, expect, it } from 'vitest'
import {
  DEFAULT_BRAND_COLORS,
  applyBrandTheme,
  contrastRatio,
  cssVariablesFor,
  deriveBrandTokens,
  readBrandColors,
  validateBrandColors,
} from './brandTheme'

describe('brand theme', () => {
  it('derives accessible tokens from default colors', () => {
    const tokens = deriveBrandTokens(DEFAULT_BRAND_COLORS)
    expect(tokens).not.toBeNull()
    expect(tokens?.primary).toBe('#142B4A')
    expect(tokens?.accent).toBe('#C9A45C')
    expect(tokens?.onBrand).toBe('#FFFFFF')
    expect(tokens?.onAccent).toBe('#0B1F36')
    expect(contrastRatio(tokens?.primary ?? '', tokens?.onBrand ?? '')).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(tokens?.accent ?? '', tokens?.onAccent ?? '')).toBeGreaterThanOrEqual(4.5)
  })

  it('exposes channels that preserve opacity utilities', () => {
    const tokens = deriveBrandTokens(DEFAULT_BRAND_COLORS)
    if (!tokens) throw new Error('Default colors should derive tokens')
    const variables = cssVariablesFor(tokens)
    expect(variables['--color-brand']).toBe('20 43 74')
    expect(variables['--color-accent']).toBe('201 164 92')
    expect(variables['--color-on-brand']).toBe('255 255 255')
    expect(variables['--color-accent-on-light']).toBe('129 105 59')
  })

  it('rejects invalid, unreadable, and indistinct colors', () => {
    expect(validateBrandColors({ brand_primary_color: 'navy', brand_accent_color: '#C9A45C' }).valid).toBe(false)
    expect(
      validateBrandColors({ brand_primary_color: '#777777', brand_accent_color: '#888888' }).valid,
    ).toBe(false)
    expect(
      validateBrandColors({ brand_primary_color: '#142B4A', brand_accent_color: '#17304F' }).valid,
    ).toBe(false)
  })

  it('applies and reads cached colors safely', () => {
    const colors = { brand_primary_color: '#1E5A88', brand_accent_color: '#E2B45A' }
    expect(applyBrandTheme(colors)).toBe(true)
    expect(document.documentElement.style.getPropertyValue('--color-brand')).toBe('30 90 136')
    expect(readBrandColors(JSON.stringify(colors))).toEqual(colors)
    expect(readBrandColors('{"brand_primary_color":"navy"}')).toBeNull()
  })
})
