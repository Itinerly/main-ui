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
import {
  BinocularsIcon,
  CastleIcon,
  ChurchIcon,
  DramaIcon,
  FerrisWheelIcon,
  Flower2Icon,
  LandmarkIcon,
  type LucideIcon,
  MapPinIcon,
  MountainIcon,
  PaletteIcon,
  PawPrintIcon,
  SparklesIcon,
  StarIcon,
  TreesIcon,
  TrophyIcon,
  WavesIcon,
} from 'lucide-react'
import type { PoiCategory } from '@/api'

export interface CategoryMeta {
  label: string
  /** For the UI. */
  Icon: LucideIcon
  /** For the map; null means the place shows as a plain dot. */
  mapGlyph: IconNode | null
  color: string
}

/**
 * How each backend category looks. Colours are muted to sit on the warm basemap, and group
 * related categories (culture, history, nature…), so a glance at the map tells you what an
 * area is like. Dark ink (`ON_COLOR`) reads on every one of them.
 */
export const CATEGORIES: Record<PoiCategory, CategoryMeta> = {
  museum: { label: 'Museum', Icon: LandmarkIcon, mapGlyph: Landmark, color: '#a99fbf' },
  gallery: { label: 'Gallery', Icon: PaletteIcon, mapGlyph: Palette, color: '#b29fbb' },
  performing_arts: {
    label: 'Performing arts',
    Icon: DramaIcon,
    mapGlyph: Drama,
    color: '#b898ae',
  },
  historical_site: {
    label: 'Historical site',
    Icon: CastleIcon,
    mapGlyph: Castle,
    color: '#bc9f86',
  },
  landmark: { label: 'Landmark', Icon: StarIcon, mapGlyph: Star, color: '#bfb08f' },
  religious_site: {
    label: 'Religious site',
    Icon: ChurchIcon,
    mapGlyph: Church,
    color: '#a3a8b0',
  },
  viewpoint: { label: 'Viewpoint', Icon: BinocularsIcon, mapGlyph: Binoculars, color: '#8fb0ab' },
  park_garden: { label: 'Park or garden', Icon: TreesIcon, mapGlyph: Trees, color: '#94ab94' },
  nature: { label: 'Nature', Icon: MountainIcon, mapGlyph: Trees, color: '#9fae8c' },
  wildlife: { label: 'Wildlife', Icon: PawPrintIcon, mapGlyph: PawPrint, color: '#a9b38e' },
  beach: { label: 'Beach', Icon: WavesIcon, mapGlyph: Waves, color: '#8fa8bc' },
  amusement: {
    label: 'Amusement',
    Icon: FerrisWheelIcon,
    mapGlyph: FerrisWheel,
    color: '#c09aa6',
  },
  sports_venue: { label: 'Sports venue', Icon: TrophyIcon, mapGlyph: null, color: '#9aa3ad' },
  activity: { label: 'Activity', Icon: SparklesIcon, mapGlyph: null, color: '#aaa596' },
  wellness: { label: 'Wellness', Icon: Flower2Icon, mapGlyph: null, color: '#a3b4a6' },
  other: { label: 'Other', Icon: MapPinIcon, mapGlyph: null, color: '#9a958e' },
}

export const CATEGORY_ORDER = Object.keys(CATEGORIES) as PoiCategory[]

/** The category a place is drawn as: the first one that has its own map icon. */
export function primaryCategory(categories: PoiCategory[]): PoiCategory {
  return categories.find((c) => CATEGORIES[c].mapGlyph) ?? categories[0] ?? 'other'
}
