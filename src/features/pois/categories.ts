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
 * How each backend category looks. Colours group related categories (culture, history,
 * nature…), so a glance at the map tells you what an area is like.
 */
export const CATEGORIES: Record<PoiCategory, CategoryMeta> = {
  museum: { label: 'Museum', Icon: LandmarkIcon, mapGlyph: Landmark, color: '#7c3aed' },
  gallery: { label: 'Gallery', Icon: PaletteIcon, mapGlyph: Palette, color: '#9333ea' },
  performing_arts: {
    label: 'Performing arts',
    Icon: DramaIcon,
    mapGlyph: Drama,
    color: '#c026d3',
  },
  historical_site: {
    label: 'Historical site',
    Icon: CastleIcon,
    mapGlyph: Castle,
    color: '#b45309',
  },
  landmark: { label: 'Landmark', Icon: StarIcon, mapGlyph: Star, color: '#d97706' },
  religious_site: {
    label: 'Religious site',
    Icon: ChurchIcon,
    mapGlyph: Church,
    color: '#475569',
  },
  viewpoint: { label: 'Viewpoint', Icon: BinocularsIcon, mapGlyph: Binoculars, color: '#0f766e' },
  park_garden: { label: 'Park or garden', Icon: TreesIcon, mapGlyph: Trees, color: '#15803d' },
  nature: { label: 'Nature', Icon: MountainIcon, mapGlyph: Trees, color: '#4d7c0f' },
  wildlife: { label: 'Wildlife', Icon: PawPrintIcon, mapGlyph: PawPrint, color: '#65a30d' },
  beach: { label: 'Beach', Icon: WavesIcon, mapGlyph: Waves, color: '#0284c7' },
  amusement: {
    label: 'Amusement',
    Icon: FerrisWheelIcon,
    mapGlyph: FerrisWheel,
    color: '#db2777',
  },
  sports_venue: { label: 'Sports venue', Icon: TrophyIcon, mapGlyph: null, color: '#64748b' },
  activity: { label: 'Activity', Icon: SparklesIcon, mapGlyph: null, color: '#64748b' },
  wellness: { label: 'Wellness', Icon: Flower2Icon, mapGlyph: null, color: '#64748b' },
  other: { label: 'Other', Icon: MapPinIcon, mapGlyph: null, color: '#64748b' },
}

export const CATEGORY_ORDER = Object.keys(CATEGORIES) as PoiCategory[]

/** The category a place is drawn as: the first one that has its own map icon. */
export function primaryCategory(categories: PoiCategory[]): PoiCategory {
  return categories.find((c) => CATEGORIES[c].mapGlyph) ?? categories[0] ?? 'other'
}
