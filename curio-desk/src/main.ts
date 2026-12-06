import './style.css'
import { World } from './scene/World.ts'
import { appState } from './state.ts'

function bootstrap(): void {
  const appRoot = document.querySelector<HTMLElement>('#app')
  if (!appRoot) {
    throw new Error('Missing #app mount container')
  }

  const world = new World(
    appRoot.clientWidth || window.innerWidth,
    appRoot.clientHeight || window.innerHeight,
    window.devicePixelRatio || 1,
  )
  appRoot.appendChild(world.canvas)

  // Respect OS reduced-motion preference for subtle breathing camera sway
  const reducedMotionQuery = window.matchMedia(
    '(prefers-reduced-motion: reduce)',
  )
  const syncReducedMotion = (): void => {
    world.setReducedMotion(reducedMotionQuery.matches)
  }
  syncReducedMotion()
  reducedMotionQuery.addEventListener('change', syncReducedMotion)

  // Sync hover state from central store to DOM cursor styling (3D stays DOM-free)
  const unsubscribeState = appState.subscribe((state) => {
    appRoot.dataset.hovering = state.hoveredArtworkId !== null ? 'true' : 'false'
  })

  const handleResize = (): void => {
    world.resize(
      appRoot.clientWidth || window.innerWidth,
      appRoot.clientHeight || window.innerHeight,
      window.devicePixelRatio || 1,
    )
  }

  const handlePointerMove = (event: PointerEvent): void => {
    const rect = world.canvas.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) {
      return
    }
    const ndcX = ((event.clientX - rect.left) / rect.width) * 2 - 1
    const ndcY = -((event.clientY - rect.top) / rect.height) * 2 + 1
    world.setPointer(ndcX, ndcY)
  }

  const handlePointerLeave = (): void => {
    world.clearPointer()
  }

  window.addEventListener('resize', handleResize)
  world.canvas.addEventListener('pointermove', handlePointerMove)
  world.canvas.addEventListener('pointerleave', handlePointerLeave)
  window.addEventListener('blur', handlePointerLeave)

  world.start()

  if (import.meta.hot) {
    import.meta.hot.dispose(() => {
      unsubscribeState()
      reducedMotionQuery.removeEventListener('change', syncReducedMotion)
      window.removeEventListener('resize', handleResize)
      world.canvas.removeEventListener('pointermove', handlePointerMove)
      world.canvas.removeEventListener('pointerleave', handlePointerLeave)
      window.removeEventListener('blur', handlePointerLeave)
      world.dispose()
      world.canvas.remove()
    })
  }
}

bootstrap()
