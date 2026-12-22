// Match personality to the original wording, even when a different language
// is displayed. Pack the five independent preferences into one number.
export const preferences = { curious: 1, artistic: 2, thoughtful: 4, friendly: 8, quiet: 16, hurried: 16 }
export function styleMask(s) {
  return (/[？猜]/.test(s) ? 1 : 0) | (/[色光影拍画云]/.test(s) ? 2 : 0) |
    (/[你咱们]/.test(s) ? 4 : 0) | (/[！呀啦]/.test(s) ? 8 : 0) | (/^.{1,12}$/.test(s) ? 16 : 0)
}
