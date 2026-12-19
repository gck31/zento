// apps/web/src/components/AtmosphericBackdrop.tsx
import type { ProfileId } from '../types/todo';

interface Props {
  darkMode: boolean;
  profile: ProfileId;
}

/** Crisp architectural canvas — removes pastel wash while keeping subtle profile focus depth. */
export function AtmosphericBackdrop({ darkMode, profile }: Props) {
  const accentTint =
    profile === 'work'
      ? darkMode
        ? 'rgba(124, 58, 237, 0.08)'
        : 'rgba(124, 58, 237, 0.035)'
      : darkMode
        ? 'rgba(45, 106, 79, 0.08)'
        : 'rgba(45, 106, 79, 0.03)';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10"
      style={{
        backgroundColor: 'var(--surface-bg)',
        backgroundImage: `radial-gradient(ellipse 90% 42% at 50% 0%, ${accentTint} 0%, transparent 70%)`,
      }}
    />
  );
}
