/** Outline of a soft shape with a number of bumps, for a viewBox of 0 0 100 100. More depth makes deeper bumps. */
export function softShape(bumps: number, depth: number): string {
  const steps = bumps * 16;
  const points = Array.from({ length: steps }, (_, index) => {
    const angle = (index / steps) * 2 * Math.PI;
    const radius = 49 - depth + depth * Math.cos(bumps * angle);
    // Rounded, so the server and the browser write the same text
    return `${(50 + radius * Math.sin(angle)).toFixed(1)} ${(50 - radius * Math.cos(angle)).toFixed(1)}`;
  });
  return `M${points.join('L')}Z`;
}
