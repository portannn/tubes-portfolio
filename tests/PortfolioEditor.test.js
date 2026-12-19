import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ref } from 'vue'
import PortfolioEditor from '../src/components/edit/PortfolioEditor.vue'

const mode = vi.hoisted(() => ({}))
vi.mock('../src/composables/useEditMode', () => ({ useEditMode: () => mode }))

const seto = { id: 'seto', name: 'Seto', cardFrontUrl: '/team/seto.png', contact: { email: 'a@b.c' } }
const fahmi = { id: 'fahmi', name: 'Fahmi', cardFrontUrl: '/team/fahmi.png', contact: {} }

/** An error like the one the API service throws. */
const refused = (message = 'Wrong password.', status = 401) => Object.assign(new Error(message), { status })

let wrapper
beforeEach(() => {
  Object.assign(mode, { available: ref(true), editing: ref(false), unlock: vi.fn(), lock: vi.fn(), save: vi.fn() })
  wrapper = mount(PortfolioEditor, { props: { character: seto }, attachTo: document.body })
})
afterEach(() => {
  wrapper.unmount()
  document.body.innerHTML = ''
})

const $ = (selector) => document.querySelector(selector)
const said = () => $('.p5d__spoken')?.textContent
const ask = async () => {
  $('.secret-btn').click()
  await flushPromises()
}
const answer = async (password) => {
  $('.p5d input').value = password
  $('.p5d input').dispatchEvent(new Event('input'))
  $('.p5d__next').click()
  await flushPromises()
}
/** unlock() that answers when the test says so */
function slowUnlock() {
  let settle
  mode.unlock.mockImplementation((value, wanted) => {
    mode.wanted = wanted
    return new Promise((resolve, reject) => (settle = { resolve, reject }))
  })
  return { accept: () => settle.resolve(), refuse: () => settle.reject(refused()) }
}

describe('the password prompt', () => {
  it('has the member of the open portfolio ask the question', async () => {
    await ask()
    expect(said()).toBe("Seto: What's the password?")
    expect($('.p5d__portrait img').getAttribute('src')).toBe('/team/seto.png')
    expect($('.p5d__name .is-marked').textContent).toBe('S')
    $('.p5d__cancel button').click()
    await flushPromises()

    await wrapper.setProps({ character: fahmi })
    await ask()
    expect(said()).toBe("Fahmi: What's the password?")
    expect($('.p5d__name .is-marked').textContent).toBe('m')
  })

  it('does not ask the server about an empty password', async () => {
    await ask()
    await answer('')
    expect(mode.unlock).not.toHaveBeenCalled()
  })

  it('closes on the right password', async () => {
    await ask()
    await answer('take your heart')
    expect(mode.unlock).toHaveBeenCalledWith('take your heart', expect.any(Function))
    expect($('.p5d')).toBeNull()
  })

  it('says so on a wrong one, and lets the visitor try again', async () => {
    mode.unlock.mockRejectedValueOnce(refused())
    await ask()
    await answer('nope')
    expect(said()).toBe('Seto: Wrong password.')
    expect($('.p5d').classList).toContain('is-error')
    expect($('.p5d input').value).toBe('')

    await answer('take your heart')
    expect($('.p5d')).toBeNull()
  })

  it('checks one password at a time', async () => {
    const server = slowUnlock()
    await ask()
    await answer('first')
    expect(said()).toBe('Seto: One moment…')
    $('.p5d form').dispatchEvent(new Event('submit', { cancelable: true }))
    expect(mode.unlock).toHaveBeenCalledTimes(1)
    server.accept()
    await flushPromises()
    expect($('.p5d')).toBeNull()
  })

  it('ignores an answer that arrives after it was cancelled', async () => {
    const server = slowUnlock()
    await ask()
    await answer('nope')
    expect(mode.wanted()).toBe(true)
    $('.p5d__cancel button').click()
    await flushPromises()
    expect(mode.wanted()).toBe(false) // a right password would not open edit mode either

    await ask()
    server.refuse()
    await flushPromises()
    expect(said()).toBe("Seto: What's the password?")
  })

  it('goes away when the visitor moves on to another member', async () => {
    const server = slowUnlock()
    await ask()
    await answer('right')
    await wrapper.setProps({ character: fahmi })
    expect($('.p5d')).toBeNull()
    expect(mode.wanted()).toBe(false)
    server.accept()
  })

  it('comes back when the password was changed on the server meanwhile', async () => {
    mode.editing.value = true
    mode.save.mockRejectedValueOnce(refused())
    wrapper.vm.edit('contact')
    await flushPromises()
    $('.modal-footer button:last-child').click()
    await flushPromises()
    expect(mode.save).toHaveBeenCalledTimes(1)
    expect($('.p5-modal')).toBeNull()
    expect(said()).toBe('Seto: Wrong password.')

    $('.p5d__cancel button').click()
    await flushPromises()
    expect(document.body.style.overflow).toBe('') // the page scrolls again
  })
})
