export type AgeBand = 'minor' | 'adult';

export function ageBand(age: number): AgeBand {
  return age < 18 ? 'minor' : 'adult';
}

/**
 * Returns a safe, clamped discovery range.
 * Preferences never cross the 18th-birthday boundary.
 */
export function safeAgeRange(
  ownAge: number,
  requestedMin: number,
  requestedMax: number,
): { min: number; max: number } {
  if (!Number.isInteger(ownAge) || ownAge < 13 || ownAge > 120) {
    throw new Error('Age must be a verified integer between 13 and 120.');
  }

  const band = ageBand(ownAge);
  const lowerBound = band === 'minor' ? 13 : 18;
  const upperBound = band === 'minor' ? 17 : 120;

  const min = Math.max(lowerBound, Math.min(upperBound, Math.floor(requestedMin)));
  const max = Math.max(lowerBound, Math.min(upperBound, Math.floor(requestedMax)));

  if (min > max) throw new Error('Invalid age range.');
  return { min, max };
}

export function defaultAgeRange(ownAge: number) {
  // Default is ±2 years; UI may let a user narrow/widen within their own band.
  return safeAgeRange(ownAge, ownAge - 2, ownAge + 2);
}

export function canDiscover(viewerAge: number, candidateAge: number): boolean {
  if (viewerAge < 18 || candidateAge < 18) {
    return viewerAge < 18 && candidateAge < 18;
  }
  return true;
}
