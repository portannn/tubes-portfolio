// Vercel serverless function for /api/characters; the logic is in server/handleCharacters.js.
import { handleCharacters } from '../server/handleCharacters.js'

export default function handler(req, res) {
  return handleCharacters(req, res)
}
