export default function NoTranslate({ children, className = "" }) {
  return (
    <span translate="no" className={`notranslate ${className}`}>
      {children}
    </span>
  );
}
