import { computed, ref } from 'vue'
import { CHARACTERS } from '../data/characters'

/** Filter categories; each project lists the ones it belongs to in `groups`. */
export const PROJECT_GROUPS = ['Web', 'Mobile', 'UI/UX', 'Backend']
export const ALL_GROUPS = 'All'
export const ALL_MEMBERS = 'all'

// every member's projects in one list; `index` is the position in the owner's own list,
// which is what the detail page expects
export const PROJECT_ENTRIES = CHARACTERS.flatMap((owner) =>
  (owner.projects || []).map((project, index) => ({
    key: `${owner.id}-${index}`,
    owner,
    project,
    index,
    searchText: [
      project.title,
      project.category,
      project.description,
      ...(project.tech || []),
      ...(project.groups || []),
      owner.name,
      owner.fullName,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase(),
  }))
)

// module-level, so the filters are still set after opening a project and coming back
const query = ref('')
const group = ref(ALL_GROUPS)
const member = ref(ALL_MEMBERS)

// everything that passes the search box and the member dropdown
const matched = computed(() => {
  const words = query.value.toLowerCase().split(/\s+/).filter(Boolean)
  return PROJECT_ENTRIES.filter(
    (entry) =>
      (member.value === ALL_MEMBERS || entry.owner.id === member.value) &&
      words.every((word) => entry.searchText.includes(word))
  )
})

const inGroup = (entry, name) => name === ALL_GROUPS || entry.project.groups?.includes(name)

const results = computed(() => matched.value.filter((entry) => inGroup(entry, group.value)))

// how many projects each category button would show right now
const groupCounts = computed(() =>
  Object.fromEntries(
    [ALL_GROUPS, ...PROJECT_GROUPS].map((name) => [
      name,
      matched.value.filter((entry) => inGroup(entry, name)).length,
    ])
  )
)

const isFiltered = computed(
  () => query.value.trim() !== '' || group.value !== ALL_GROUPS || member.value !== ALL_MEMBERS
)

function reset() {
  query.value = ''
  group.value = ALL_GROUPS
  member.value = ALL_MEMBERS
}

export function useProjectShowcase() {
  return {
    query,
    group,
    member,
    results,
    groupCounts,
    isFiltered,
    total: PROJECT_ENTRIES.length,
    reset,
  }
}
