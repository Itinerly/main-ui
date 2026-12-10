import type { IconNode } from 'lucide'
import { ON_COLOR } from '@/shared/lib/colors'
import { CATEGORIES, CATEGORY_ORDER } from './categories'

export const DOT_ICON = 'poi-dot'

export function iconName(category: string): string {
  return `poi-${category}`
}

function glyphMarkup(glyph: IconNode): string {
  return glyph
    .map(([tag, attrs]) => {
      const attributes = Object.entries(attrs)
        .map(([key, value]) => `${key}="${value}"`)
        .join(' ')
      return `<${tag} ${attributes}/>`
    })
    .join('')
}

/** A dark lucide glyph in a muted coloured disc with a dark ring, 30×30. */
function badgeSvg(glyph: IconNode, color: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 30 30">
<circle cx="15" cy="15" r="13" fill="${color}" stroke="${ON_COLOR}" stroke-width="2"/>
<g transform="translate(8 8) scale(0.5833)" fill="none" stroke="${ON_COLOR}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${glyphMarkup(glyph)}</g>
</svg>`
}

const dotSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 14 14">
<circle cx="7" cy="7" r="5" fill="${CATEGORIES.other.color}" stroke="${ON_COLOR}" stroke-width="2"/>
</svg>`

/** Every image the POI layer can ask for, by name. Built once. */
export const POI_ICONS: Record<string, string> = Object.fromEntries([
  [DOT_ICON, dotSvg],
  ...CATEGORY_ORDER.flatMap((category) => {
    const { mapGlyph, color } = CATEGORIES[category]
    return mapGlyph ? [[iconName(category), badgeSvg(mapGlyph, color)]] : []
  }),
])
