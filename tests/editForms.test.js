import { describe, expect, it } from 'vitest'
import { CHARACTERS } from '../src/data/characters'
import { blankItem, draftProblem, FORMS, fromDraft, isSafeLink, makeId, toDraft } from '../src/utils/editForms'

describe('editing an item without changing anything', () => {
  // opening the form and pressing Save must give back exactly what was there
  for (const character of CHARACTERS) {
    it(`keeps every field of ${character.id}`, () => {
      const cases = [
        ['about', { ...character.about, fullName: character.fullName, role: character.role }],
        ...character.experience.map((item) => ['experience', item]),
        ...character.education.map((item) => ['education', item]),
        ...character.projects.map((item) => ['projects', item]),
        ...[...character.skillGroups.hard, ...character.skillGroups.soft].map((item) => ['skills', item]),
        ['contact', character.contact],
      ]
      for (const [section, item] of cases) {
        const { fields } = FORMS[section]
        expect(fromDraft(fields, toDraft(fields, item), item)).toEqual(item)
      }
    })
  }
})

describe('form values', () => {
  const { fields } = FORMS.projects

  it('turns lines into lists and paragraphs, dropping blank lines', () => {
    const draft = toDraft(fields, blankItem('projects'))
    draft.title = '  New app '
    draft.tech = 'Vue\n\n  Vite \n'
    draft.details = [
      { heading: 'Overview', text: 'First.\n\nSecond.' },
      { heading: '', text: '' },
    ]
    const item = fromDraft(fields, draft, blankItem('projects'))
    expect(item.title).toBe('New app')
    expect(item.tech).toEqual(['Vue', 'Vite'])
    expect(item.details).toEqual([{ heading: 'Overview', paragraphs: ['First.', 'Second.'] }])
  })

  it('names what is missing or wrong', () => {
    const draft = toDraft(fields, blankItem('projects'))
    expect(draftProblem(fields, draft)).toBe('Title is required.')
    draft.title = 'X'
    draft.link = 'javascript:alert(1)'
    expect(draftProblem(fields, draft)).toBe('Link must start with https://')
    draft.link = 'https://example.com'
    draft.details = [{ heading: ' ', text: 'text without a heading' }]
    expect(draftProblem(fields, draft)).toBe('Every detail section needs a heading.')
  })

  it('accepts web links, anchors and nothing', () => {
    for (const ok of ['', '#projects', 'https://a.dev/x', 'HTTP://a.dev']) expect(isSafeLink(ok)).toBe(true)
    for (const bad of ['javascript:alert(1)', 'data:text/html,x', 'github.com/x', undefined]) {
      expect(isSafeLink(bad)).toBe(false)
    }
  })

  it('makes ids that are not taken yet', () => {
    expect(makeId('My New App!')).toBe('my-new-app')
    expect(makeId('Gymbro', ['gymbro', 'gymbro-2'])).toBe('gymbro-3')
    expect(makeId('???')).toBe('item')
  })
})
