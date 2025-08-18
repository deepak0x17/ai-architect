// src/components/ui/Textarea.jsx
export const Textarea = ({
  placeholder,
  value,
  onChange,
  disabled = false,
  error = false,
  rows = 3,
  className = "",
  ...props
}) => {
  return (
    <textarea
      placeholder={placeholder}
      value={value}
      onChange={onChange}
      disabled={disabled}
      rows={rows}
      className={`
        input w-full resize-none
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
  );
};
