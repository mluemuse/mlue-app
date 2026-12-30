export interface Profile {
  name: string;
  /** Local file URI of the user's own photo, or null for initials. */
  photoUri: string | null;
}

export const defaultProfile = (): Profile => ({ name: 'Your name', photoUri: null });

export function initials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || '?'
  );
}
