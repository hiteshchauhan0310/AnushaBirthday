import { memories, cards, memoryById } from '../data/memories'

/**
 * Asset validation. Runs once at start-up in development (and quietly in
 * production) and reports every configured file that cannot be fetched, plus
 * card entries pointing at unknown memories. The UI never breaks: missing
 * files render a composed placeholder instead.
 */
export async function validateMedia() {
  const problems: string[] = []
  for (const c of cards) if (!memoryById(c.memoryId)) problems.push(`card references unknown memory "${c.memoryId}"`)
  const seen = new Set<string>()
  for (const m of memories) {
    if (seen.has(m.id)) problems.push(`duplicate memory id "${m.id}"`)
    seen.add(m.id)
    if (!m.image && !m.video) problems.push(`memory "${m.id}" has neither image nor video`)
  }
  const files = memories.flatMap(m => [m.image, m.video, m.voiceNote].filter(Boolean) as string[])
  await Promise.all(
    files.map(async f => {
      try {
        const res = await fetch(f, { method: 'HEAD' })
        const type = res.headers.get('content-type') ?? ''
        if (!res.ok || type.includes('html')) problems.push(`missing file: ${f}`)
      } catch {
        problems.push(`unreachable file: ${f}`)
      }
    }),
  )
  if (problems.length) console.warn(`[media] ${problems.length} issue(s):\n- ${problems.join('\n- ')}`)
  else if (import.meta.env.DEV) console.info(`[media] all ${files.length} files OK`)
  return problems
}
