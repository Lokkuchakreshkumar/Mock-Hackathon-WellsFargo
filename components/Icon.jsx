export function Icon({ name, size = 20, className = "" }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className={`icon ${className}`}
      style={{ width: size, height: size }}
    >
      <use href={`#i-${name}`} />
    </svg>
  );
}

export const cx = (...values) => values.filter(Boolean).join(" ");
