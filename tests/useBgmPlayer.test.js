import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useBgmPlayer } from '../src/composables/useBgmPlayer'

/**
 * A stand-in for <audio> with the browser's autoplay rule, as Firefox applies it: without the
 * visitor's interaction only a volume of 0 may play, and it is paused when it gets louder.
 */
let activated = false
let audio
class FakeAudio {
  constructor() {
    audio = this
    this.paused = true
    this.src = ''
    this._volume = 1
  }
  get volume() {
    return this._volume
  }
  set volume(value) {
    this._volume = value
    if (value > 0 && !this.allowed) this.paused = true
  }
  play() {
    if (activated) this.allowed = true
    else if (this._volume > 0) return Promise.reject(new DOMException('blocked', 'NotAllowedError'))
    this.paused = false
    return Promise.resolve()
  }
  pause() {
    this.paused = true
  }
  removeAttribute() {
    this.src = ''
  }
  load() {}
}

let wrapper, player
beforeEach(async () => {
  activated = false
  audio = null
  vi.useFakeTimers()
  vi.stubGlobal('Audio', FakeAudio)
  vi.stubGlobal('fetch', async () => new Response('', { headers: { 'content-type': 'audio/mpeg' } }))
  wrapper = mount(
    {
      setup() {
        player = useBgmPlayer()
        return {}
      },
      template: '<button class="play-btn" @click="0">play</button><p>page</p>',
    },
    { attachTo: document.body }
  )
  await flushPromises()
})
afterEach(() => {
  wrapper.unmount()
  document.body.innerHTML = ''
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

const fire = async (type, target = window) => {
  target.dispatchEvent(new Event(type, { bubbles: true }))
  await flushPromises()
}

describe('background music autoplay', () => {
  it('does not claim to play while the browser blocks it', () => {
    expect(audio.paused).toBe(true)
    expect(player.isPlaying.value).toBe(false)
  })

  // on a touch screen the browser only counts the end of the tap
  it.each(['pointerup', 'touchend', 'click', 'keydown'])('starts on the first %s', async (type) => {
    await fire('pointerdown') // not yet an interaction on a phone
    expect(player.isPlaying.value).toBe(false)

    activated = true
    await fire(type, document.querySelector('p'))
    expect(player.isPlaying.value).toBe(true)
    vi.advanceTimersByTime(3000)
    expect(audio.paused).toBe(false)
    expect(audio.volume).toBeGreaterThan(0.01)
  })

  it('leaves a press on the play button to the button', async () => {
    activated = true
    await fire('pointerdown', document.querySelector('.play-btn'))
    expect(player.isPlaying.value).toBe(false)
    player.togglePlay() // what the button does
    await flushPromises()
    expect(player.isPlaying.value).toBe(true)
  })
})
