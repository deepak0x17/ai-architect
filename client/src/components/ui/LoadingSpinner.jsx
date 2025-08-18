// src/components/ui/LoadingSpinner.jsx
export const LoadingSpinner = ({ size = "md", className = "" }) => {
  const sizes = {
    sm: "w-4 h-4",
    md: "w-6 h-6",
    lg: "w-8 h-8",
    xl: "w-12 h-12",
  };

  return <div className={`spinner ${sizes[size]} ${className}`} />;
};
