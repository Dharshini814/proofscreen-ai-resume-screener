import type { MouseEvent, ReactNode } from 'react';

interface SpotlightCardProps {
  children: ReactNode;
  className?: string;
}

/**
 * Glass card featuring a cursor-following radial glow and 1px illuminated border.
 */
export function SpotlightCard({ children, className = '' }: SpotlightCardProps) {
  const handleMouseMove = (event: MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty('--mouse-x', `${event.clientX - rect.left}px`);
    event.currentTarget.style.setProperty('--mouse-y', `${event.clientY - rect.top}px`);
  };

  return (
    <div onMouseMove={handleMouseMove} className={`spotlight-card ${className}`}>
      <div className="spotlight-content h-full">{children}</div>
    </div>
  );
}
