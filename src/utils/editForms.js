/**
 * The edit forms: which fields each section has, and the conversion between a data item and the
 * text the form holds. No Vue here, so the server can use isSafeLink and the tests can use all of it.
 */

export const PROJECT_GROUPS = ['Web', 'Mobile', 'UI/UX', 'Backend']

const detailsField = { key: 'details', label: 'Detail page sections', type: 'sections' }

/** `name` is what an item is called in buttons and dialogs. */
export const FORMS = {
  about: {
    noun: 'profile',
    name: () => 'profile info',
    fields: [
      { key: 'fullName', label: 'Full name', type: 'text', required: true },
      { key: 'role', label: 'Role', type: 'text', required: true },
      { key: 'status', label: 'Status', type: 'text' },
      { key: 'headline', label: 'Headline', type: 'text' },
      { key: 'paragraphs', label: 'Bio (one paragraph per line)', type: 'list' },
      { key: 'location', label: 'Location', type: 'text' },
      { key: 'focus', label: 'Primary focus', type: 'text' },
    ],
  },
  experience: {
    noun: 'experience',
    name: (item) => item.title,
    fields: [
      { key: 'title', label: 'Position', type: 'text', required: true },
      { key: 'organization', label: 'Organization', type: 'text', required: true },
      { key: 'period', label: 'Period', type: 'text' },
      { key: 'type', label: 'Type (Internship, …)', type: 'text' },
      { key: 'description', label: 'Short description', type: 'textarea' },
      { key: 'tools', label: 'Tools (one per line)', type: 'list' },
      detailsField,
    ],
  },
  education: {
    noun: 'education',
    name: (item) => item.degree,
    fields: [
      { key: 'degree', label: 'Degree / major', type: 'text', required: true },
      { key: 'institution', label: 'Institution', type: 'text', required: true },
      { key: 'period', label: 'Period', type: 'text' },
      { key: 'type', label: 'Level', type: 'text' },
      { key: 'highlights', label: 'Highlights', type: 'textarea' },
    ],
  },
  projects: {
    noun: 'project',
    name: (item) => item.title,
    fields: [
      { key: 'title', label: 'Title', type: 'text', required: true },
      { key: 'category', label: 'Category', type: 'text' },
      { key: 'groups', label: 'Filters on All Projects', type: 'checks', options: PROJECT_GROUPS },
      { key: 'period', label: 'Period', type: 'text' },
      { key: 'role', label: 'Your role', type: 'text' },
      { key: 'description', label: 'Short description', type: 'textarea' },
      { key: 'tech', label: 'Technologies (one per line)', type: 'list' },
      { key: 'link', label: 'Link', type: 'link' },
      detailsField,
    ],
  },
  skills: {
    noun: 'skill group',
    name: (item) => item.category,
    fields: [
      { key: 'category', label: 'Group name', type: 'text', required: true },
      { key: 'items', label: 'Skills (one per line)', type: 'list' },
    ],
  },
  contact: {
    noun: 'contact',
    name: () => 'contact links',
    fields: [
      { key: 'email', label: 'Email', type: 'text' },
      { key: 'github', label: 'GitHub link', type: 'link' },
      { key: 'linkedin', label: 'LinkedIn link', type: 'link' },
    ],
  },
}

/** A web address, an in-page anchor or nothing: anything else (javascript:, …) is refused. */
export function isSafeLink(value) {
  return typeof value === 'string' && /^($|#|https?:\/\/\S+$)/i.test(value)
}

const lines = (text) =>
  String(text ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)

/** data item → what the form holds */
export function toDraft(fields, item = {}) {
  const draft = {}
  for (const { key, type } of fields) {
    const value = item[key]
    if (type === 'list') draft[key] = (value ?? []).join('\n')
    else if (type === 'checks') draft[key] = [...(value ?? [])]
    else if (type === 'sections') {
      // one paragraph per line
      draft[key] = (value ?? []).map((s) => ({ heading: s.heading, text: (s.paragraphs ?? []).join('\n\n') }))
    } else draft[key] = value ?? ''
  }
  return draft
}

/** form → data item; fields the form does not show (such as `id`) are kept from `original` */
export function fromDraft(fields, draft, original = {}) {
  const item = { ...original }
  for (const { key, type } of fields) {
    let value
    if (type === 'list') value = lines(draft[key])
    else if (type === 'checks') value = [...draft[key]]
    else if (type === 'sections') {
      value = draft[key]
        .map((s) => ({ heading: s.heading.trim(), paragraphs: lines(s.text) }))
        .filter((s) => s.heading || s.paragraphs.length)
    } else value = String(draft[key]).trim()

    // do not add an empty field that the item never had
    if (!(key in original) && value.length === 0) continue
    item[key] = value
  }
  return item
}

/** The first thing wrong with the form, or ''. */
export function draftProblem(fields, draft) {
  for (const { key, label, type, required } of fields) {
    if (required && !String(draft[key]).trim()) return `${label} is required.`
    if (type === 'link' && !isSafeLink(String(draft[key]).trim())) return `${label} must start with https://`
    if (type === 'sections' && draft[key].some((s) => !s.heading.trim() && s.text.trim())) {
      return 'Every detail section needs a heading.'
    }
  }
  return ''
}

/** A blank item for "Add", with every field present so the screens can rely on them. */
export function blankItem(section) {
  const item = {}
  for (const { key, type } of FORMS[section].fields) {
    item[key] = ['list', 'checks', 'sections'].includes(type) ? [] : ''
  }
  return item
}

/** "My New App" → "my-new-app", made different from the ids already in use. */
export function makeId(title, taken = []) {
  const base = String(title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'item'
  let id = base
  for (let n = 2; taken.includes(id); n++) id = `${base}-${n}`
  return id
}
