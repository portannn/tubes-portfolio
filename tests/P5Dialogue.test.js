import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import P5Dialogue from '../src/components/ui/P5Dialogue.vue'
import { playSfx } from '../src/composables/useSfx'

vi.mock('../src/composables/useSfx', () => ({ playSfx: vi.fn() }))

const FORM = '<form id="answer"><input data-autofocus /></form>'

let wrapper
const open = async (props = {}, slot = FORM) => {
  wrapper = mount(P5Dialogue, {
    props: { modelValue: true, speaker: 'Dio', line: "What's the password?", portrait: '/team/dio.png', ...props },
    slots: { default: slot },
    attachTo: document.body,
  })
  await nextTick()
  return wrapper
}
const $ = (selector) => document.querySelector(selector)
const labelText = () => document.getElementById($('[role="dialog"]').getAttribute('aria-labelledby')).textContent
const typedText = () => $('.p5d__line').textContent.trim()

afterEach(() => {
  wrapper?.unmount()
  wrapper = null
  document.body.innerHTML = ''
})

describe('P5Dialogue', () => {
  it('shows nothing and makes no sound while closed', async () => {
    await open({ modelValue: false })
    expect($('.p5d')).toBeNull()
    expect(playSfx).not.toHaveBeenCalled()

    await wrapper.setProps({ modelValue: true })
    expect($('.p5d')).not.toBeNull()
    expect(playSfx).toHaveBeenCalledWith('flip')
  })

  it('is a modal dialog, named after who says what', async () => {
    await open()
    expect($('[role="dialog"]').getAttribute('aria-modal')).toBe('true')
    expect(labelText()).toBe("Dio: What's the password?")
  })

  it('types the line letter by letter and keeps words together', async () => {
    await open({ line: 'Show me' })
    expect(typedText()).toBe('Show me')
    expect([...document.querySelectorAll('.p5d__line > span')].map((word) => word.textContent)).toEqual(['Show', 'me'])
    const turns = [...document.querySelectorAll('.p5d__line i')].map((i) => i.style.getPropertyValue('--turn'))
    expect(turns).toEqual(['0', '1', '2', '3', '5', '6']) // the space takes a turn too
  })

  it('puts one letter of the name on the black tile', async () => {
    await open({ speaker: 'Fahmi', mark: 3 })
    expect($('.p5d__name').textContent).toBe('Fahmi')
    expect($('.p5d__name .is-marked').textContent).toBe('m')
  })

  it('focuses the field, or the dialog itself on a touch screen', async () => {
    await open()
    expect(document.activeElement).toBe($('input'))
    wrapper.unmount()

    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    await open()
    expect(document.activeElement).toBe($('[role="dialog"]')) // no keyboard over the entrance
    vi.unstubAllGlobals()
  })

  it('closes with Escape, the cancel button and a click beside the box, but not on it', async () => {
    await open({ cancelLabel: 'Never mind' })
    $('.p5d__box').dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(wrapper.emitted('close')).toBeUndefined()

    $('input').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    expect($('.p5d__cancel button').textContent).toBe('Never mind')
    $('.p5d__cancel button').click()
    $('.p5d__shade').click()
    expect(wrapper.emitted('close')).toHaveLength(3)
    expect(wrapper.emitted('update:modelValue')).toEqual([[false], [false], [false]])
  })

  it('keeps focus in the field when the drawing is pressed', async () => {
    await open()
    const press = (selector) => {
      const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true })
      $(selector).dispatchEvent(event)
      return event.defaultPrevented
    }
    expect(press('.p5d__box')).toBe(true)
    expect(press('.p5d__shade')).toBe(true)
    expect(press('input')).toBe(false)
    expect(press('.p5d__next')).toBe(false)
  })

  it('submits the form with the arrow, but not while busy', async () => {
    await open({ nextForm: 'answer', nextLabel: 'Enter' })
    const submitted = vi.fn((event) => event.preventDefault())
    $('form').addEventListener('submit', submitted)
    expect($('.p5d__next').getAttribute('aria-label')).toBe('Enter')

    $('.p5d__next').click()
    expect(submitted).toHaveBeenCalledTimes(1)
    expect(wrapper.emitted('next')).toBeUndefined()

    await wrapper.setProps({ busy: true })
    $('.p5d__next').click()
    expect(submitted).toHaveBeenCalledTimes(1)
    expect($('.p5d__next').disabled).toBe(false) // it keeps its focus, and with it Esc and Tab
  })

  it('emits next when there is no form', async () => {
    await open({}, '')
    $('.p5d__next').click()
    expect(wrapper.emitted('next')).toHaveLength(1)
    await wrapper.setProps({ busy: true })
    $('.p5d__next').click()
    expect(wrapper.emitted('next')).toHaveLength(1)
  })

  it('thinks it over while busy and then says what went wrong', async () => {
    await open()
    await wrapper.setProps({ busy: true })
    expect(typedText()).toBe('......')
    expect(labelText()).toBe('Dio: One moment…')

    await wrapper.setProps({ busy: false, error: true, line: 'Wrong password.' })
    expect($('.p5d').classList).toContain('is-error')
    expect(typedText()).toBe('Wrong password.')
    expect(labelText()).toBe('Dio: Wrong password.')
  })

  it('brings the portrait in once it has loaded, every time it opens', async () => {
    await open()
    const ready = () => $('.p5d__portrait').classList.contains('is-ready')
    const load = async () => {
      $('.p5d__portrait img').dispatchEvent(new Event('load'))
      await nextTick()
      await nextTick()
    }
    expect(ready()).toBe(false)
    await load()
    expect(ready()).toBe(true)

    await wrapper.setProps({ modelValue: false })
    await wrapper.setProps({ modelValue: true })
    expect(ready()).toBe(false)
    await load()
    expect(ready()).toBe(true)
  })

  it('works without a portrait', async () => {
    await open({ portrait: '' })
    expect($('.p5d__portrait')).toBeNull()
    expect(typedText()).toBe("What's the password?")
  })
})
