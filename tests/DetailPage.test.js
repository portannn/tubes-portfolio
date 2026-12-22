import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import DetailPage from '../src/components/DetailPage.vue'
import { CHARACTERS } from '../src/data/characters'
import { getProjectVisuals, PROJECT_VISUALS } from '../src/data/featuredProjects'

const member = (id) => CHARACTERS.find((c) => c.id === id)
const projectIndex = (person, projectId) => person.projects.findIndex((p) => p.id === projectId)

describe('getProjectVisuals', () => {
  it('resolves visuals for every preset project and null for projects without images', () => {
    expect(getProjectVisuals({ id: 'car-dealer-marketplace' })).toEqual({
      platform: 'web',
      screenshots: PROJECT_VISUALS['car-dealer-marketplace'].screenshots,
    })
    expect(getProjectVisuals({ id: 'gymbro' })?.screenshots).toHaveLength(2)
    expect(getProjectVisuals({ id: 'edura' })?.screenshots).toHaveLength(2)
    expect(getProjectVisuals({ id: 'coinpath' })).toBeNull()
    expect(getProjectVisuals(null)).toBeNull()
  })

  it('accepts custom screenshots carried directly on a project record', () => {
    expect(
      getProjectVisuals({
        id: 'custom-mobile-app',
        groups: ['Mobile'],
        screenshots: ['/projects/custom/1.png'],
      })
    ).toEqual({
      platform: 'mobile',
      screenshots: ['/projects/custom/1.png'],
    })
  })
})

describe('DetailPage project visuals', () => {
  it('renders the screenshot gallery for every member project that has images', () => {
    const cases = [
      { who: 'seto', id: 'car-dealer-marketplace', count: 9, frame: 'shot--web' },
      { who: 'seto', id: 'gymbro', count: 2, frame: 'shot--mobile' },
      { who: 'triztan', id: 'gymbro', count: 2, frame: 'shot--mobile' },
      { who: 'dio', id: 'edura', count: 2, frame: 'shot--mobile' },
    ]

    for (const { who, id, count, frame } of cases) {
      const person = member(who)
      const wrapper = mount(DetailPage, {
        props: { character: person, kind: 'project', index: projectIndex(person, id) },
      })
      expect(wrapper.find('.detail-visuals').exists()).toBe(true)
      expect(wrapper.find('.shot').classes()).toContain(frame)
      expect(wrapper.findAll('.shot-dot')).toHaveLength(count)
      expect(wrapper.find('.detail-visuals img').attributes('src')).toBe(
        PROJECT_VISUALS[id].screenshots[0]
      )
    }
  })

  it('cycles screenshots via numbered buttons, prev/next arrows, screen click, and arrow keys', async () => {
    const seto = member('seto')
    const shots = PROJECT_VISUALS['car-dealer-marketplace'].screenshots
    const wrapper = mount(DetailPage, {
      props: { character: seto, kind: 'project', index: projectIndex(seto, 'car-dealer-marketplace') },
    })

    const imgSrc = () => wrapper.find('.detail-visuals img').attributes('src')
    expect(imgSrc()).toBe(shots[0])

    await wrapper.find('.device-cycle').trigger('click')
    expect(imgSrc()).toBe(shots[1])

    await wrapper.findAll('.shot-dot')[4].trigger('click')
    expect(imgSrc()).toBe(shots[4])

    await wrapper.find('.shot').trigger('keydown', { key: 'ArrowRight' })
    expect(imgSrc()).toBe(shots[5])

    await wrapper.find('.shot-step[aria-label="Previous screenshot"]').trigger('click')
    expect(imgSrc()).toBe(shots[4])
  })

  it('omits the visual panel on projects without screenshots and on experience pages', () => {
    const triztan = member('triztan')
    const noImageProject = mount(DetailPage, {
      props: { character: triztan, kind: 'project', index: projectIndex(triztan, 'coinpath') },
    })
    expect(noImageProject.find('.detail-visuals').exists()).toBe(false)

    const expDetail = mount(DetailPage, {
      props: { character: triztan, kind: 'experience', index: 0 },
    })
    expect(expDetail.find('.detail-visuals').exists()).toBe(false)
  })
})
