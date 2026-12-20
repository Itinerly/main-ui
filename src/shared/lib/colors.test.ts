import { describe, expect, test } from 'bun:test'
import { ON_COLOR, otherDayColor, routeColor, routeTextColor, type Theme } from './colors'

describe('otherDayColor', () => {
  /** How far a colour is from grey: the spread of its channels. */
  const colorfulness = (hex: string) => {
    const channels = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16))
    return Math.max(...channels) - Math.min(...channels)
  }

  test.each(['light', 'dark'] as const)('is greyer than the route in the %s theme', (theme) => {
    const color = routeColor(0, theme)
    expect(colorfulness(otherDayColor(color, theme))).toBeLessThan(colorfulness(color))
  })

  test("keeps a tint of the route's own colour", () => {
    const [blue, green] = [routeColor(0, 'dark'), routeColor(1, 'dark')]
    expect(otherDayColor(blue, 'dark')).not.toBe(otherDayColor(green, 'dark'))
  })
})

describe('contrast', () => {
  const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5]
      .map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)) as [
      number,
      number,
      number,
    ]
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const contrast = (a: string, b: string) => {
    const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y) as [number, number]
    return (light + 0.05) / (dark + 0.05)
  }
  /** A theme's tokens, from the stylesheet itself. */
  const tokens = async (theme: Theme) => {
    const css = await Bun.file(new URL('../../styles/index.css', import.meta.url)).text()
    const block = css.split(theme === 'light' ? '\n:root {' : '\n.dark {')[1]?.split('}')[0] ?? ''
    const found = new Map(
      [...block.matchAll(/--([\w-]+): (#[0-9a-f]{6});/g)].map((m) => [m[1], m[2]]),
    )
    return (name: string) => found.get(name) ?? expect.unreachable(`no --${name}`)
  }

  /** Text, and what it sits on. */
  const PAIRS = [
    ['muted-foreground', ['panel', 'card', 'control', 'sunken', 'badge']],
    ['label', ['panel', 'card']],
    ['faint', ['panel', 'card', 'control']],
    ['subtle', ['panel', 'avoid']],
    ['warning', ['panel', 'card', 'control']],
  ] as const

  test.each(['light', 'dark'] as const)('text is legible in the %s theme', async (theme) => {
    const token = await tokens(theme)
    const illegible = PAIRS.flatMap(([text, surfaces]) =>
      surfaces
        .filter((surface) => contrast(token(text), token(surface)) < 4.5)
        .map((surface) => `${text} on ${surface}`),
    )
    expect(illegible).toEqual([])
  })

  test.each(['light', 'dark'] as const)('so is every route in the %s theme', async (theme) => {
    const token = await tokens(theme)
    for (let i = 0; i < 6; i++) {
      expect(contrast(ON_COLOR, routeColor(i, theme))).toBeGreaterThanOrEqual(4.5)
      expect(contrast(routeTextColor(i, theme), token('panel'))).toBeGreaterThanOrEqual(4.5)
    }
  })
})
