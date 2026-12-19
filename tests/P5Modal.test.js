import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import P5Modal from '../src/components/ui/P5Modal.vue'
import { playSfx } from '../src/composables/useSfx'

vi.mock('../src/composables/useSfx', () => ({ playSfx: vi.fn() }))

let wrapper
const open = (props = {}, slots = {}) => {
  wrapper = mount(P5Modal, {
    props: { modelValue: true, title: 'Hello', ...props },
    slots: { default: '<input id="first" />', ...slots },
    attachTo: document.body,
    global: { stubs: { Transition: false } },
  })
  return wrapper
}
const panel = () => document.querySelector('.p5-modal__panel')
const press = (key, init = {}) =>
  document.querySelector('.p5-modal').dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, ...init }))

afterEach(() => {
  wrapper?.unmount()
  wrapper = null
  document.body.innerHTML = ''
  document.body.style.overflow = ''
})

describe('P5Modal', () => {
  it('renders nothing while closed', () => {
    open({ modelValue: false })
    expect(document.querySelector('.p5-modal')).toBeNull()
  })

  it('renders into <body> as a labelled modal dialog', () => {
    open({ description: 'Some help' })
    expect(panel().getAttribute('role')).toBe('dialog')
    expect(panel().getAttribute('aria-modal')).toBe('true')
    expect(document.getElementById(panel().getAttribute('aria-labelledby')).textContent).toBe('Hello')
    expect(document.getElementById(panel().getAttribute('aria-describedby')).textContent).toBe('Some help')
    expect(wrapper.element.parentElement).not.toBe(document.body) // teleported out of the wrapper
  })

  it('can be an alertdialog', () => {
    open({ role: 'alertdialog' })
    expect(panel().getAttribute('role')).toBe('alertdialog')
  })

  it('moves focus to the first field and locks page scroll', async () => {
    open()
    await nextTick()
    await nextTick()
    expect(document.activeElement.id).toBe('first')
    expect(document.body.style.overflow).toBe('hidden')
  })

  it('closes with Escape', async () => {
    open()
    press('Escape')
    expect(wrapper.emitted('update:modelValue')).toEqual([[false]])
    expect(wrapper.emitted('close')).toHaveLength(1)
  })

  it('closes from the ✕ button and the backdrop', () => {
    open()
    document.querySelector('.modal-close').click()
    document.querySelector('.p5-modal__backdrop').click()
    expect(wrapper.emitted('update:modelValue')).toEqual([[false], [false]])
  })

  it('ignores Escape and the backdrop when persistent', () => {
    open({ persistent: true })
    press('Escape')
    document.querySelector('.p5-modal__backdrop').click()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('can hide the ✕ button', () => {
    open({ hideClose: true })
    expect(document.querySelector('.modal-close')).toBeNull()
  })

  it('keeps Tab inside the dialog', async () => {
    open({}, { footer: '<button id="ok">OK</button>' })
    await nextTick()
    document.getElementById('ok').focus()
    press('Tab')
    // focus wraps from the last element back to the first (the ✕ button)
    expect(document.activeElement.classList.contains('modal-close')).toBe(true)
    press('Tab', { shiftKey: true })
    expect(document.activeElement.id).toBe('ok')
  })

  it('gives the footer slot a close function', async () => {
    open({}, { footer: '<template #footer="{ close }"><button id="x" @click="close">Bye</button></template>' })
    await nextTick()
    document.getElementById('x')?.click()
    expect(wrapper.emitted('close')).toBeTruthy()
  })

  it('unlocks scroll and returns focus when it closes', async () => {
    const opener = document.createElement('button')
    document.body.append(opener)
    opener.focus()
    open()
    await nextTick()
    await wrapper.setProps({ modelValue: false })
    await nextTick()
    expect(document.body.style.overflow).toBe('')
    expect(document.activeElement).toBe(opener)
  })

  it('makes no sound until it opens', async () => {
    open({ modelValue: false })
    await nextTick()
    expect(playSfx).not.toHaveBeenCalled()
    await wrapper.setProps({ modelValue: true })
    expect(playSfx).toHaveBeenLastCalledWith('confirm')
    await wrapper.setProps({ modelValue: false })
    expect(playSfx).toHaveBeenLastCalledWith('back')
  })

  it('releases the page when one dialog has handed over to another', async () => {
    wrapper = mount(
      {
        props: ['shown'],
        render() {
          return ['second', 'first'].map((name) => h(P5Modal, { key: name, modelValue: this.shown === name, title: name }))
        },
      },
      { props: { shown: 'first' }, attachTo: document.body }
    )
    await wrapper.setProps({ shown: 'second' })
    expect(document.body.style.overflow).toBe('hidden')
    await wrapper.setProps({ shown: '' })
    expect(document.body.style.overflow).toBe('')
  })
})
