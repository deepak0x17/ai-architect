import { useDispatch, useSelector } from "react-redux";
import { setInput } from "../slices/chatInputSlice";
import { Send, Loader } from "lucide-react";
import { useRef } from "react";
const ChatInputBox = ({ onSend, disabled = false, isProcessing = false }) => {
  const dispatch = useDispatch();
  const input = useSelector((state) => state.chatInput.input);
  const inputRef = useRef("");
  const handleInputChange = (e) => {
    // inputRef.current = inputRef.current + e.target.value;
    dispatch(setInput(e.target.value));
  };

  const handleSubmit = () => {
    dispatch(setInput(inputRef.current));
    onSend();
    inputRef.current = "";
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!disabled && !isProcessing && input.trim()) {
        onSend(e);
      }
    }
  };

  return (
    <form
      className="border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 rounded-2xl flex items-center gap-2 max-w-3xl mx-auto p-2 shadow-sm hover:shadow-md transition-shadow duration-200"
      onSubmit={onSend}
    >
      <textarea
        className={`
          flex-1 text-slate-800 dark:text-slate-200 text-base resize-none max-h-24 min-h-[2.5rem]
          min-w-md max-w-lg
          bg-transparent focus:outline-none focus:ring-0 focus:border-transparent 
          placeholder-slate-500 dark:placeholder-slate-400 leading-relaxed py-2 px-3
          ${disabled || isProcessing ? "cursor-not-allowed opacity-50" : ""}
        `}
        value={input}
        onChange={handleInputChange}
        onKeyDown={handleKeyPress}
        placeholder={disabled ? "Connecting..." : "Type your message..."}
        disabled={disabled || isProcessing}
        rows="1"
        style={{
          resize: "none",
          overflow: "hidden",
        }}
        onInput={(e) => {
          // Auto-resize textarea
          e.target.style.height = "auto";
          e.target.style.height = Math.min(e.target.scrollHeight, 96) + "px";
        }}
      />

      <button
        type="submit"
        disabled={disabled || isProcessing || !input.trim()}
        className={`
          p-2.5 rounded-xl transition-all duration-200 flex items-center justify-center
          ${
            disabled || isProcessing || !input.trim()
              ? "bg-slate-200 dark:bg-slate-700 cursor-not-allowed opacity-50"
              : "bg-slate-800 dark:bg-slate-600 hover:bg-slate-700 dark:hover:bg-slate-500 hover:scale-105 cursor-pointer shadow-sm"
          }
          focus:outline-none focus:ring-2 focus:ring-slate-500/30 dark:focus:ring-slate-400/30
        `}
      >
        {isProcessing ? (
          <Loader className="w-4 h-4 text-slate-600 dark:text-slate-300 animate-spin" />
        ) : (
          <Send className="w-4 h-4 text-white" />
        )}
      </button>
    </form>
  );
};

export default ChatInputBox;
