import type {
  AppState,
  ArtworkCategory,
  StateListener,
} from './types/artwork.ts'

class AppStore {
  private state: AppState = {
    selectedArtworkId: null,
    hoveredArtworkId: null,
    activeCategory: 'all',
    isMuted: false,
  }

  private readonly listeners = new Set<StateListener>()

  public getState(): Readonly<AppState> {
    return this.state
  }

  public subscribe(listener: StateListener): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  public setHoveredArtwork(artworkId: string | null): void {
    if (this.state.hoveredArtworkId === artworkId) {
      return
    }
    this.update({ hoveredArtworkId: artworkId })
  }

  public selectArtwork(artworkId: string | null): void {
    if (this.state.selectedArtworkId === artworkId) {
      return
    }
    this.update({ selectedArtworkId: artworkId })
  }

  public setActiveCategory(category: ArtworkCategory | 'all'): void {
    if (this.state.activeCategory === category) {
      return
    }
    this.update({ activeCategory: category })
  }

  public setMuted(isMuted: boolean): void {
    if (this.state.isMuted === isMuted) {
      return
    }
    this.update({ isMuted })
  }

  public toggleMute(): void {
    this.setMuted(!this.state.isMuted)
  }

  private update(patch: Partial<AppState>): void {
    const prevState = this.state
    this.state = { ...prevState, ...patch }
    for (const listener of this.listeners) {
      listener(this.state, prevState)
    }
  }
}

export const appState = new AppStore()
