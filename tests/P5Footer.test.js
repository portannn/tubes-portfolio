import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import P5Footer from '../src/components/ui/P5Footer.vue'

const links = [
  { key: 'projects', label: 'All projects' },
  { key: 'select', label: 'The team' },
]

describe('P5Footer', () => {
  it('shows the team name, tagline and year', () => {
    const w = mount(P5Footer, { props: { teamName: 'The Phantom Thieves', tagline: 'UI Lanjut', year: 2026 } })
    expect(w.text()).toContain('The Phantom Thieves')
    expect(w.text()).toContain('UI Lanjut')
    expect(w.text()).toContain('© 2026')
  })

  it('has no link area without links', () => {
    expect(mount(P5Footer, { props: { teamName: 'X' } }).find('nav').exists()).toBe(false)
  })

  it('emits navigate with the key of the clicked link', async () => {
    const w = mount(P5Footer, { props: { teamName: 'X', links } })
    const buttons = w.findAll('nav button')
    expect(buttons.map((b) => b.text())).toEqual(['All projects', 'The team'])
    await buttons[1].trigger('click')
    expect(w.emitted('navigate')).toEqual([['select']])
  })

  it('emits top from the back-to-top button', async () => {
    const w = mount(P5Footer, { props: { teamName: 'X' } })
    await w.find('.footer-top').trigger('click')
    expect(w.emitted('top')).toHaveLength(1)
  })
})
