import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ShardsGrid from '../src/components/welcome/ShardsGrid.vue'
import { playSfx } from '../src/composables/useSfx'

vi.mock('../src/composables/useSfx', () => ({ playSfx: vi.fn() }))

const member = (id, extra = {}) => ({
  id,
  name: `Name${id}`,
  role: `Role${id}`,
  theme: { accent: '#facc15', deep: '#a16207', onAccent: '#0f0f0f' },
  shardAvatarUrl: `/team/${id}.png`,
  ...extra,
})
const TEAM = [1, 2, 3, 4].map((id) => member(id))

let wrapper
// `media` = the media queries that match, for example '(hover: none)' on a touch screen
const open = (characters = TEAM, media = []) => {
  vi.stubGlobal('matchMedia', (query) => ({ matches: media.includes(query) }))
  wrapper = mount(ShardsGrid, { props: { characters } })
  return wrapper
}
const hole = (i) => wrapper.findAll('button')[i]
const openHoles = () => wrapper.findAll('button').map((button) => button.classes('is-open'))
const card = () => wrapper.get('.card')

beforeEach(() => playSfx.mockClear())
afterEach(() => {
  wrapper?.unmount()
  vi.unstubAllGlobals()
})

describe('ShardsGrid', () => {
  it('has a button per member with name and role for screen readers, but shows no text', () => {
    open()
    expect(wrapper.findAll('button').map((button) => button.attributes('aria-label'))).toEqual([
      'Name1, Role1',
      'Name2, Role2',
      'Name3, Role3',
      'Name4, Role4',
    ])
    expect(wrapper.text()).not.toMatch(/Name|Role/)
  })

  it('shows nobody for a fifth member: the wall has four holes', () => {
    open([...TEAM, member(5)])
    expect(wrapper.findAll('button')).toHaveLength(4)
  })

  it('reveals a member while the mouse is over the hole, and the card answers', async () => {
    open()
    expect(card().classes('is-answered')).toBe(false)

    await hole(1).trigger('pointerenter', { pointerType: 'mouse' })
    expect(openHoles()).toEqual([false, true, false, false])
    expect(wrapper.findAll('.outside')[1].classes('is-open')).toBe(true)
    expect(card().classes('is-answered')).toBe(true)
    expect(playSfx).toHaveBeenCalledWith('reveal')

    await hole(1).trigger('pointerleave', { pointerType: 'mouse' })
    expect(openHoles()).toEqual([false, false, false, false])
    expect(card().classes('is-answered')).toBe(false)
  })

  it('enters on a click with the mouse', async () => {
    open()
    await hole(0).trigger('click')
    expect(wrapper.emitted('enter')).toHaveLength(1)
  })

  it('needs two taps on a touch screen: one to reveal, one to enter', async () => {
    open(TEAM, ['(hover: none)'])
    await hole(2).trigger('click')
    expect(openHoles()).toEqual([false, false, true, false])
    expect(wrapper.emitted('enter')).toBeUndefined()

    await hole(2).trigger('click')
    expect(wrapper.emitted('enter')).toHaveLength(1)
  })

  it('moves the pieces around the open hole, and only those', async () => {
    open()
    const moved = () => wrapper.findAll('.piece').filter((p) => p.element.style.transform).length
    expect(moved()).toBe(0)
    await hole(0).trigger('pointerenter', { pointerType: 'mouse' })
    expect(moved()).toBeGreaterThan(0)
    expect(moved()).toBeLessThan(wrapper.findAll('.piece').length)
  })

  it('falls back to a bust and the emblem when the picture does not load', async () => {
    open()
    expect(wrapper.find('.bust').exists()).toBe(false)
    await wrapper.findAll('.outside')[3].get('img').trigger('error')
    expect(hole(3).find('.bust').exists()).toBe(true)
    expect(wrapper.findAll('.outside')[3].find('.emblem').exists()).toBe(true)
    expect(wrapper.findAll('.bust')).toHaveLength(1) // the others keep their picture
  })

  it('keeps a plain photo inside its hole; only cut-outs lean out', () => {
    open([member(1, { shardAvatarUrl: '', avatarUrl: '/photo.jpg' }), member(2)])
    const [photo, cutOut] = wrapper.findAll('.outside')
    expect(photo.get('img').attributes('src')).toBe('/photo.jpg')
    expect(photo.classes('leans-out')).toBe(false)
    expect(cutOut.classes('leans-out')).toBe(true)
  })

  it('ends the entrance when the last shard has flown off', async () => {
    open()
    const plugs = wrapper.findAll('.plug')
    for (const plug of plugs.slice(1)) await plug.trigger('animationend')
    expect(wrapper.classes('is-breaking')).toBe(true)
    await plugs[0].trigger('animationend')
    expect(wrapper.classes('is-breaking')).toBe(false)
    expect(wrapper.find('.plug').exists()).toBe(false)
  })

  it('skips the entrance with reduced motion', () => {
    open(TEAM, ['(prefers-reduced-motion: reduce)'])
    expect(wrapper.classes('is-breaking')).toBe(false)
    expect(wrapper.find('.plug').exists()).toBe(false)
  })
})
