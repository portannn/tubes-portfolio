import { computed, ref } from 'vue'
import { checkEditPassword, updateCharacter } from '../services/charactersApi'
import { useCharacters } from './useCharacters'

/**
 * Edit mode, opened with the password behind the ? button. The password is kept for this browser
 * tab only (sessionStorage), and the server checks it again on every save.
 */
const KEY = 'tubes-portfolio:edit'

const password = ref(readStored())

function readStored() {
  try {
    return sessionStorage.getItem(KEY) ?? ''
  } catch {
    return ''
  }
}

function remember(value) {
  password.value = value
  try {
    if (value) sessionStorage.setItem(KEY, value)
    else sessionStorage.removeItem(KEY)
  } catch {
    // private mode without storage: edit mode then lasts until the page is reloaded
  }
}

export function useEditMode() {
  const { source, replaceCharacter } = useCharacters()

  // the bundled offline copy has no server to save to
  const available = computed(() => source.value === 'api')
  const editing = computed(() => available.value && Boolean(password.value))

  /** `wanted()` is asked once the server agrees: false if the visitor has cancelled meanwhile. */
  async function unlock(value, wanted = () => true) {
    await checkEditPassword(value)
    if (wanted()) remember(value)
  }

  function lock() {
    remember('')
  }

  async function save(id, changes) {
    try {
      replaceCharacter(await updateCharacter(id, changes, password.value))
    } catch (cause) {
      if (cause.status === 401) lock() // the password was changed on the server
      throw cause
    }
  }

  return { available, editing, unlock, lock, save }
}
