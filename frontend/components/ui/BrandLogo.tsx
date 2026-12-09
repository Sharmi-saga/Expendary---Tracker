import React from 'react';

/** Expendary logo. Use variant="light" on dark (navy) backgrounds. */
export default function BrandLogo({
  variant = 'dark',
  className = 'h-9 w-auto',
}: {
  variant?: 'dark' | 'light';
  className?: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={variant === 'light' ? '/expendary-logo-light.png' : '/expendary-logo.png'}
      alt="Expendary"
      className={className}
      draggable={false}
    />
  );
}
