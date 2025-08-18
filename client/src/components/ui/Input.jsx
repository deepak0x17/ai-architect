// src/components/ui/Input.jsx
export const Input = ({
  type = "text",
  placeholder,
  value,
  onChange,
  disabled = false,
  error = false,
  icon: Icon,
  className = "",
  ...props
}) => {
  return (
    <div className="relative">
      {Icon && (
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Icon className="w-4 h-4 text-textMuted" />
        </div>
      )}

      <input
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        disabled={disabled}
        className={`
          input w-full
          ${Icon ? "pl-10" : ""}
          ${
            error
              ? "border-red-500 focus:ring-red-500/30 focus:border-red-500"
              : ""
          }
          ${disabled ? "opacity-50 cursor-not-allowed" : ""}
          ${className}
        `}
        {...props}
      />
    </div>
  );
};
