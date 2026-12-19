export function BrandMark({ size = 28 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="32" height="32" rx="8" fill="#FFFFFF" />
      <path d="M16 7.5L23.5 22L16 18.8L8.5 22L16 7.5Z" fill="#000000" />
      <circle cx="16" cy="17.2" r="1.7" fill="#FFFFFF" />
    </svg>
  );
}
