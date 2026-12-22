import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { useCharacters } from '../src/composables/useCharacters'
import { useFeaturedProjects } from '../src/composables/useFeaturedProjects'
import { PROJECT_VISUALS } from '../src/data/featuredProjects'
import { ALL_GROUPS, projectEntries, useProjectShowcase } from '../src/composables/useProjectShowcase'

// the bundled copy of the roster stands in for the API answer
beforeAll(async () => {
  await useCharacters().useOfflineCopy()
})

describe('useProjectShowcase', () => {
  const showcase = useProjectShowcase()
  beforeEach(() => showcase.reset())

  it('lists every project of every member', () => {
    expect(projectEntries.value.length).toBeGreaterThan(0)
    expect(showcase.results.value).toHaveLength(showcase.total.value)
  })

  it('is not filtered at the start', () => {
    expect(showcase.isFiltered.value).toBe(false)
  })

  it('filters by search text, case-insensitively', () => {
    const title = projectEntries.value[0].project.title
    showcase.query.value = title.toUpperCase()
    expect(showcase.results.value.length).toBeGreaterThan(0)
    expect(showcase.results.value.every((e) => e.searchText.includes(title.toLowerCase()))).toBe(true)
    expect(showcase.isFiltered.value).toBe(true)
  })

  it('needs every word of the search to match', () => {
    showcase.query.value = 'zzzz-no-such-project'
    expect(showcase.results.value).toEqual([]) // the "empty" state
  })

  it('filters by member', () => {
    const owner = projectEntries.value[0].owner
    showcase.member.value = owner.id
    expect(showcase.results.value.length).toBeGreaterThan(0)
    expect(showcase.results.value.every((e) => e.owner.id === owner.id)).toBe(true)
  })

  it('filters by category and counts them', () => {
    const withGroup = projectEntries.value.find((e) => e.project.groups?.length)
    const name = withGroup.project.groups[0]
    showcase.group.value = name
    expect(showcase.results.value.every((e) => e.project.groups.includes(name))).toBe(true)
    expect(showcase.groupCounts.value[name]).toBe(showcase.results.value.length)
    expect(showcase.groupCounts.value[ALL_GROUPS]).toBe(showcase.total.value)
  })

  it('reset clears every filter', () => {
    showcase.query.value = 'x'
    showcase.group.value = 'Web'
    showcase.member.value = 'dio'
    showcase.reset()
    expect(showcase.isFiltered.value).toBe(false)
    expect(showcase.results.value).toHaveLength(showcase.total.value)
  })
})

describe('useFeaturedProjects', () => {
  const featured = useFeaturedProjects()

  it('only shows featured ids that exist in the data', () => {
    for (const slide of featured.slides.value) expect(slide.project.id).toBeTruthy()
  })

  it('points every configured featured screenshot to an existing file in public/', () => {
    const publicDir = resolve(__dirname, '../public')
    for (const slide of featured.slides.value) {
      expect(slide.screenshots).toHaveLength(2)
      for (const shot of slide.screenshots) {
        expect(existsSync(resolve(publicDir, shot.replace(/^\/+/, '')))).toBe(true)
      }
    }
    for (const { screenshots } of Object.values(PROJECT_VISUALS)) {
      for (const shot of screenshots) {
        expect(existsSync(resolve(publicDir, shot.replace(/^\/+/, '')))).toBe(true)
      }
    }
  })

  it('wraps around at both ends', () => {
    const count = featured.slides.value.length
    expect(count).toBeGreaterThan(1)
    featured.go(0)
    expect(featured.active.value).toBe(0)
    featured.go(-1)
    expect(featured.active.value).toBe(count - 1)
    featured.go(count)
    expect(featured.active.value).toBe(0)
  })

  it('reports whether the slide changed', () => {
    featured.go(0)
    expect(featured.go(0)).toBe(false)
    expect(featured.go(1)).toBe(true)
  })
})
