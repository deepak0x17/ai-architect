import React from "react";
import { Mic, Square } from "lucide-react";
import useAudio from "../hooks/useAudio";

const VoiceRecorder = ({
  onSendVoice,
  isProcessing = false,
  disabled = false,
}) => {
  const { isRecording, audioLevel, error, startRecording, stopRecording } =
    useAudio();

  // Handle toggle recording
  const handleToggleRecording = async () => {
    if (disabled || isProcessing) return;

    if (isRecording) {
      // Stop recording and send audio
      const audioData = await stopRecording();
      if (audioData && onSendVoice) {
        onSendVoice(audioData);
      }
    } else {
      // Start recording
      await startRecording();
    }
  };

  // Audio level visualization
  const getAudioLevelColor = () => {
    if (audioLevel < 20) return "bg-emerald-400";
    if (audioLevel < 60) return "bg-amber-400";
    return "bg-red-400";
  };

  return (
    <div className="flex flex-col items-center justify-between space-y-3 max-w-md min-w-md mt-2 border border-gray-600 p-1 rounded-xl">
      {/* Audio Level Indicator - Compact */}
      {isRecording && (
        <div className="flex items-center space-x-0.5 ">
          {[...Array(8)].map((_, i) => (
            <div
              key={i}
              className={`w-0.5 h-3 rounded-full transition-all duration-150 ${
                audioLevel > i * 12
                  ? getAudioLevelColor()
                  : "bg-slate-300 dark:bg-slate-600"
              }`}
            />
          ))}
        </div>
      )}

      <div className="flex items-center space-x-4">
        {/* Status Text - Inline */}
        <div className="text-center min-w-[140px]">
          {error && (
            <p className="text-red-500 dark:text-red-400 text-sm font-medium">
              {error}
            </p>
          )}
          {isProcessing && (
            <p className="text-amber-600 dark:text-amber-400 text-sm font-medium">
              Processing...
            </p>
          )}
          {isRecording && !error && (
            <p className="text-slate-700 dark:text-slate-300 text-sm font-medium">
              Recording...
            </p>
          )}
          {!isRecording && !isProcessing && !error && (
            <p className="text-slate-500 dark:text-slate-400 text-sm">
              Click to record
            </p>
          )}
        </div>

        {/* Recording Button - Smaller */}
        <button
          onClick={handleToggleRecording}
          disabled={disabled || isProcessing}
          className={`
            relative p-4 rounded-full transition-all duration-200 select-none shadow-sm
            ${
              isRecording
                ? "bg-red-500 hover:bg-red-600 scale-105 shadow-red-500/30 shadow-lg"
                : "bg-slate-800 dark:bg-slate-600 hover:bg-slate-700 dark:hover:bg-slate-500 shadow-slate-800/30"
            }
            ${
              disabled || isProcessing
                ? "opacity-50 cursor-not-allowed"
                : "cursor-pointer hover:scale-105"
            }
            focus:outline-none focus:ring-2 focus:ring-slate-500/30 dark:focus:ring-slate-400/30
          `}
        >
          {isRecording ? (
            <Square className="w-5 h-5 text-white fill-current" />
          ) : (
            <Mic className="w-5 h-5 text-white" />
          )}

          {/* Pulse animation when recording - Subtle */}
          {isRecording && (
            <div className="absolute inset-0 rounded-full bg-red-500 animate-ping opacity-20" />
          )}
        </button>
      </div>
    </div>
  );
};

export default VoiceRecorder;
