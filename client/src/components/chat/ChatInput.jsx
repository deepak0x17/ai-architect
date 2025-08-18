// src/components/chat/ChatInput.jsx
import React, { useRef, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { setInput } from "../../slices/chatInputSlice";
import { Send, Loader } from "lucide-react";
import { Card } from "../ui/Card";
import Button from "../ui/Button";

const ChatInput = ({ onSend, disabled = false, isProcessing = false }) => {
  const dispatch = useDispatch();
  const input = useSelector((state) => state.chatInput.input);
  const textareaRef = useRef(null);

  const handleInputChange = (e) => {
    dispatch(setInput(e.target.value));

    // Auto-resize textarea
    const textarea = e.target;
    textarea.style.height = "auto";
    textarea.style.height = Math.min(textarea.scrollHeight, 120) + "px";
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!disabled && !isProcessing && input.trim()) {
      onSend(e);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  // Reset textarea height when input is cleared
  useEffect(() => {
    if (!input && textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  }, [input]);

  return (
    <div className="w-full max-w-4xl mx-auto">
      <Card className="p-3 shadow-lg hover:shadow-xl transition-all duration-300 border-border/50 backdrop-blur-sm">
        <form onSubmit={handleSubmit} className="flex items-end gap-3">
          {/* Textarea */}
          <div className="flex-1 min-w-0">
            <textarea
              ref={textareaRef}
              className={`
                w-full resize-none bg-transparent text-text text-sm leading-relaxed
                placeholder-textMuted focus:outline-none min-h-[2.5rem] max-h-[120px]
                py-2 px-0 border-0 ring-0
                ${
                  disabled || isProcessing
                    ? "cursor-not-allowed opacity-50"
                    : ""
                }
              `}
              value={input}
              onChange={handleInputChange}
              onKeyDown={handleKeyPress}
              placeholder={
                disabled
                  ? "Connecting..."
                  : isProcessing
                  ? "Processing..."
                  : "Type your message... (Shift+Enter for new line)"
              }
              disabled={disabled || isProcessing}
              rows={1}
              style={{ overflow: "hidden" }}
            />
          </div>

          {/* Send Button */}
          <div className="flex-shrink-0">
            <Button
              type="submit"
              variant="accent"
              size="md"
              disabled={disabled || isProcessing || !input.trim()}
              icon={isProcessing ? Loader : Send}
              className={`
                w-10 h-10 !p-0 rounded-xl shadow-md hover:shadow-lg
                ${isProcessing ? "" : "hover:scale-105"}
                transition-all duration-200
              `}
              aria-label="Send message"
            >
              <span className="sr-only">Send</span>
            </Button>
          </div>
        </form>

        {/* Input hints */}
        <div className="flex items-center justify-between mt-2 px-1">
          <div className="flex items-center space-x-4">
            {input.length > 0 && (
              <span className="text-xs text-textMuted">
                {input.length} characters
              </span>
            )}
          </div>

          <div className="flex items-center space-x-2">
            <kbd className="px-2 py-1 bg-surface border border-border rounded text-xs text-textMuted">
              Shift + Enter
            </kbd>
            <span className="text-xs text-textMuted">for new line</span>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default ChatInput;
