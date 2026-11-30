// Native share sheet where there is one, clipboard otherwise. Returns false if neither worked.
export async function shareText(text: string): Promise<boolean> {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share({ text })
      return true
    } catch (e) {
      if ((e as Error).name === 'AbortError') return true // the person closed the sheet
    }
  }
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}
