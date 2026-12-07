import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import P5Button from '../src/components/ui/P5Button.vue'

describe('P5Button', () => {
  it('renders a button with the slot text', () => {
    const w = mount(P5Button, { slots: { default: 'Save' } })
    expect(w.element.tagName).toBe('BUTTON')
    expect(w.text()).toBe('Save')
    expect(w.attributes('type')).toBe('button') // never submits a form by accident
  })

  it('applies the variant and size classes', () => {
    const w = mount(P5Button, { props: { variant: 'ink', size: 'sm', block: true } })
    expect(w.classes()).toEqual(expect.arrayContaining(['p5-btn', 'p5-btn--ink', 'p5-btn--sm', 'p5-btn--block']))
  })

  it('emits click and passes extra attributes through', async () => {
    let clicks = 0
    const w = mount(P5Button, { attrs: { 'aria-label': 'Close', onClick: () => clicks++, class: 'mine' } })
    await w.trigger('click')
    expect(clicks).toBe(1)
    expect(w.attributes('aria-label')).toBe('Close')
    expect(w.classes()).toContain('mine')
  })

  it('can be a submit button', () => {
    expect(mount(P5Button, { props: { type: 'submit' } }).attributes('type')).toBe('submit')
  })

  it('does not react when disabled', async () => {
    let clicks = 0
    const w = mount(P5Button, { props: { disabled: true }, attrs: { onClick: () => clicks++ } })
    await w.trigger('click')
    expect(clicks).toBe(0)
    expect(w.attributes('disabled')).toBeDefined()
  })

  it('is busy and blocked while loading', () => {
    const w = mount(P5Button, { props: { loading: true } })
    expect(w.attributes('aria-busy')).toBe('true')
    expect(w.attributes('disabled')).toBeDefined()
    expect(w.classes()).toContain('is-loading')
  })

  it('renders a link when given href', () => {
    const w = mount(P5Button, { props: { href: 'https://example.com' } })
    expect(w.element.tagName).toBe('A')
    expect(w.attributes('href')).toBe('https://example.com')
    expect(w.attributes('target')).toBeUndefined()
  })

  it('opens an external link in a new tab safely', () => {
    const w = mount(P5Button, { props: { href: 'https://example.com', external: true } })
    expect(w.attributes('target')).toBe('_blank')
    expect(w.attributes('rel')).toBe('noreferrer')
  })

  it('drops the href of a disabled link', () => {
    const w = mount(P5Button, { props: { href: 'https://example.com', disabled: true } })
    expect(w.attributes('href')).toBeUndefined()
    expect(w.attributes('aria-disabled')).toBe('true')
  })
})
