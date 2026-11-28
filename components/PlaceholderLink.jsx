"use client";

export function PlaceholderLink({ children }) {
  return (
    <a
      href="#"
      className="text-sm text-link underline decoration-1 underline-offset-4 hover:decoration-2"
      onClick={(event) => event.preventDefault()}
    >
      {children}
    </a>
  );
}
