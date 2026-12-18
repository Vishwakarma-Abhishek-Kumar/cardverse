import { create } from 'zustand'

/** Transient 3D-scene interaction state (hover, selection, camera commands). */
interface SceneState {
  hovered: string | null
  selected: string | null
  controlsEnabled: boolean
  cameraReset: number
  zoom: { n: number; factor: number }
  setHovered: (id: string | null) => void
  setSelected: (id: string | null) => void
  setControlsEnabled: (v: boolean) => void
  resetCamera: () => void
  zoomBy: (factor: number) => void
}

export const useScene = create<SceneState>((set, get) => ({
  hovered: null,
  selected: null,
  controlsEnabled: true,
  cameraReset: 0,
  zoom: { n: 0, factor: 1 },
  setHovered: (hovered) => set({ hovered }),
  setSelected: (selected) => set({ selected }),
  setControlsEnabled: (controlsEnabled) => set({ controlsEnabled }),
  resetCamera: () => set({ cameraReset: get().cameraReset + 1 }),
  zoomBy: (factor) => set({ zoom: { n: get().zoom.n + 1, factor } }),
}))
