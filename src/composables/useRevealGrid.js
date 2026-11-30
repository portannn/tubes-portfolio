import { ref, watch } from 'vue'
import { playSfx } from './useSfx'

/**
 * Open/close state for the welcome screen's mystery grids (columns and shards share it).
 * Only one cell is open at a time. Mouse hover, keyboard focus, or (touch) the first tap opens one.
 */
export function useRevealGrid(onEnter) {
  const openIndex = ref(-1)
  const photoFailed = ref({})
  const silhouetteFailed = ref({})

  // one sound for every way a cell opens: hover, keyboard focus or first tap
  watch(openIndex, (i) => {
    if (i >= 0) playSfx('reveal')
  })

  function photoUrl(character) {
    return character.teaserAvatarUrl || character.avatarUrl || ''
  }

  function hasPhoto(character) {
    return Boolean(photoUrl(character)) && !photoFailed.value[character.id]
  }

  function silhouetteUrl(character) {
    return character.silhouetteUrl || ''
  }

  function hasSilhouette(character) {
    return Boolean(silhouetteUrl(character)) && !silhouetteFailed.value[character.id]
  }

  function onTileEnter(i, event) {
    if (event.pointerType === 'mouse') openIndex.value = i
  }

  function onTileLeave(i, event) {
    if (event.pointerType === 'mouse' && openIndex.value === i) openIndex.value = -1
  }

  function onTileFocus(i, event) {
    if (event.target.matches(':focus-visible')) openIndex.value = i
  }

  function onTileBlur(i) {
    if (openIndex.value === i) openIndex.value = -1
  }

  function onTileClick(i) {
    // Touch has no hover: the first tap reveals, a second tap on the open tile enters.
    // On mouse (hover available), clicking a tile enters straight away.
    if (window.matchMedia('(hover: none)').matches && openIndex.value !== i) {
      openIndex.value = i
      return
    }
    onEnter?.()
  }

  return {
    openIndex,
    photoFailed,
    silhouetteFailed,
    photoUrl,
    hasPhoto,
    silhouetteUrl,
    hasSilhouette,
    onTileEnter,
    onTileLeave,
    onTileFocus,
    onTileBlur,
    onTileClick,
  }
}
