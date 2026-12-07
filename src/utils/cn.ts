/**
 * Joins non-empty CSS class names without introducing extra whitespace.
 */
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}
