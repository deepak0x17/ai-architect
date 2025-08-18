// src/components/ui/Card.jsx
export const Card = ({ children, className = "", hover = false, ...props }) => {
  return (
    <div
      className={`
        bg-surface border border-border rounded-xl shadow-sm
        ${
          hover
            ? "hover:shadow-md hover:border-borderHover hover:-translate-y-0.5 transition-all duration-300"
            : ""
        }
        ${className}
      `}
      {...props}
    >
      {children}
    </div>
  );
};
