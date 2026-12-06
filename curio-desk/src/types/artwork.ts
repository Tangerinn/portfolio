export type ArtworkCategory =
  | 'paper-origami'
  | 'rough-sketches'
  | 'originals'
  | 'weird-art'

export type ArtworkKind = '2d' | '3d'

export type Vector3Tuple = readonly [number, number, number]

export type PlaceholderVariant =
  | 'sketch-card-portrait'
  | 'sketch-card-landscape'
  | 'origami-polyhedron'
  | 'clay-trinket-totem'
  | 'clay-trinket-vessel'

export interface ArtworkBtsImage {
  src: string
  caption: string
}

export interface Artwork {
  id: string
  title: string
  category: ArtworkCategory
  type: ArtworkKind
  medium: string
  date: string
  assetPath?: string
  placeholderVariant?: PlaceholderVariant
  deskPosition: Vector3Tuple
  deskRotation: Vector3Tuple
  scale?: number
  story: string
  btsImages: ArtworkBtsImage[]
}

export interface AppState {
  selectedArtworkId: string | null
  hoveredArtworkId: string | null
  activeCategory: ArtworkCategory | 'all'
  isMuted: boolean
}

export type StateListener = (
  state: Readonly<AppState>,
  prevState: Readonly<AppState>,
) => void
