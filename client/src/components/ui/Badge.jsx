export const Badge = ({ children, variant = "default", className = "" }) => {
  const variants = {
    default: "bg-surface text-textSecondary",
    primary: "bg-primary text-white",
    accent: "bg-accent text-white",
    success:
      "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
    warning:
      "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300",
    error: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
  };

  return (
    <span
      className={`
      inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium
      ${variants[variant]} ${className}
    `}
    >
      {children}
    </span>
  );
};
