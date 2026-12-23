export type ClassValue = string | false | null | undefined;

/**
 * Joins truthy class names cleanly without external dependencies.
 */
export function cn(...classes: ClassValue[]): string {
  return classes.filter(Boolean).join(' ');
}
