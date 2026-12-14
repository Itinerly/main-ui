import {
  Binoculars,
  Castle,
  Church,
  Drama,
  FerrisWheel,
  type IconNode,
  Landmark,
  Palette,
  PawPrint,
  Star,
  Trees,
  Waves,
} from 'lucide'
import type { PoiCategory } from '@/api'

interface CategoryMeta {
  label: string
  /** Its icon on the map; null means the place shows as a plain dot. */
  mapGlyph: IconNode | null
  color: string
}

/**
 * How each backend category looks. Colours are muted to sit on the warm basemap, and group
 * related categories (culture, history, nature…), so a glance at the map tells you what an
 * area is like. Dark ink (`ON_COLOR`) reads on every one of them.
 */
export const CATEGORIES: Record<PoiCategory, CategoryMeta> = {
  museum: { label: 'Museum', mapGlyph: Landmark, color: '#a99fbf' },
  gallery: { label: 'Gallery', mapGlyph: Palette, color: '#b29fbb' },
  performing_arts: { label: 'Performing arts', mapGlyph: Drama, color: '#b898ae' },
  historical_site: { label: 'Historical site', mapGlyph: Castle, color: '#bc9f86' },
  landmark: { label: 'Landmark', mapGlyph: Star, color: '#bfb08f' },
  religious_site: { label: 'Religious site', mapGlyph: Church, color: '#a3a8b0' },
  viewpoint: { label: 'Viewpoint', mapGlyph: Binoculars, color: '#8fb0ab' },
  park_garden: { label: 'Park or garden', mapGlyph: Trees, color: '#94ab94' },
  nature: { label: 'Nature', mapGlyph: Trees, color: '#9fae8c' },
  wildlife: { label: 'Wildlife', mapGlyph: PawPrint, color: '#a9b38e' },
  beach: { label: 'Beach', mapGlyph: Waves, color: '#8fa8bc' },
  amusement: { label: 'Amusement', mapGlyph: FerrisWheel, color: '#c09aa6' },
  sports_venue: { label: 'Sports venue', mapGlyph: null, color: '#9aa3ad' },
  activity: { label: 'Activity', mapGlyph: null, color: '#aaa596' },
  wellness: { label: 'Wellness', mapGlyph: null, color: '#a3b4a6' },
  other: { label: 'Other', mapGlyph: null, color: '#9a958e' },
}

export const CATEGORY_ORDER = Object.keys(CATEGORIES) as PoiCategory[]

/** The category a place is drawn as: the first one that has its own map icon. */
export function primaryCategory(categories: PoiCategory[]): PoiCategory {
  return categories.find((c) => CATEGORIES[c].mapGlyph) ?? categories[0] ?? 'other'
}
