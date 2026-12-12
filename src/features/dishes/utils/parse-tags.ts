export function parseTags(input: string): string[] {
  return [...new Set(input.split(/[\s,、，]+/).filter(Boolean))]
}
