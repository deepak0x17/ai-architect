// src/components/chat/VoiceRecorder.jsx
import React, { useEffect, useCallback } from "react";
import { Mic, Square, AlertCircle } from "lucide-react";
import useAudio from "../../hooks/useAudio";
import { Card } from "../ui/Card";
import Button from "../ui/Button";
import { Badge } from "../ui/Badge";

const VoiceRecorder = ({
  onSendVoice,
  isProcessing = false,
  disabled = false,
}) => {
  const { isRecording, audioLevel, error, startRecording, stopRecording } =
    useAudio();

  // DEBUG: Log state changes
  useEffect(() => {
    console.log("🔄 VoiceRecorder state changed:", {
      isRecording,
      isProcessing,
      disabled,
      error,
    });
  }, [isRecording, isProcessing, disabled, error]);

  // Handle toggle recording - USE useCallback with proper dependencies
  const handleToggleRecording = useCallback(async () => {
    console.log("🎯 handleToggleRecording called with state:", {
      disabled,
      isProcessing,
      isRecording,
      "disabled || isProcessing": disabled || isProcessing,
    });
    console.log("🎯 handleToggleRecording ENTRY:", Date.now());
    console.log("🎯 Current isRecording state:", isRecording);

    if (disabled || isProcessing) {
      console.log("⌛ Audio processing can't toggle - disabled or processing");
      return;
    }

    if (isRecording) {
      console.log("🛑 Attempting to STOP recording");
      try {
        // Stop recording and send audio
        const audioData = await stopRecording();
        console.log(
          "✅ stopRecording completed, audioData:",
          audioData ? "received" : "null"
        );

        if (audioData) {
          console.log("Audio datapresent" + audioData);
        } else {
          console.log("no audio data" + audioData);
        }

        if (onSendVoice) {
          console.log("Onsec present");
        } else {
          console.log("Onsend not presernt");
        }

        if (audioData && onSendVoice) {
          console.log("📤 Sending audio data to parent");
          onSendVoice(audioData);
        } else {
          console.log("⌛ No audio data or onSendVoice callback");
        }
      } catch (error) {
        console.error("💥 Error in stopRecording:", error);
      }
    } else {
      console.log("🎤 Attempting to START recording");
      try {
        await startRecording();
        console.log("✅ startRecording completed");
      } catch (error) {
        console.error("💥 Error in startRecording:", error);
      }
    }
  }, [
    disabled,
    isProcessing,
    isRecording,
    stopRecording,
    startRecording,
    onSendVoice,
  ]); // Added all dependencies

  // Audio level visualization
  const getAudioLevelColor = () => {
    if (audioLevel < 20) return "bg-accent";
    if (audioLevel < 60) return "bg-yellow-400";
    return "bg-red-400";
  };

  const getStatusMessage = () => {
    if (error) return { text: error, variant: "error" };
    if (isProcessing) return { text: "Processing...", variant: "warning" };
    if (isRecording)
      return { text: "Recording... Click to stop", variant: "accent" };
    return { text: "Click to start recording", variant: "default" };
  };

  const status = getStatusMessage();

  // DEBUG: Log button state
  const buttonDisabled = disabled || isProcessing;

  return (
    <div className="w-full max-w-md mx-auto">
      <Card className="p-6 shadow-lg hover:shadow-xl transition-all duration-300 backdrop-blur-sm">
        <div className="flex flex-col items-center space-y-4">
          {/* DEBUG: Status display */}
          <div className="text-xs bg-gray-100 dark:bg-gray-800 p-2 rounded font-mono">
            DEBUG: disabled={disabled.toString()}, processing=
            {isProcessing.toString()}, recording={isRecording.toString()}
          </div>

          {/* Status Badge */}
          <Badge variant={status.variant} className="text-sm px-3 py-1">
            {status.text}
          </Badge>

          {/* Audio Level Indicator */}
          {isRecording && (
            <div className="w-full max-w-xs">
              <div className="flex justify-center items-center space-x-1 h-12">
                {[...Array(16)].map((_, i) => (
                  <div
                    key={i}
                    className={`
                      w-1 rounded-full transition-all duration-150 ease-out
                      ${audioLevel > i * 6 ? getAudioLevelColor() : "bg-border"}
                    `}
                    style={{
                      height: `${Math.max(
                        8,
                        Math.min(
                          48,
                          audioLevel > i * 6 ? audioLevel / 2 + 16 : 8
                        )
                      )}px`,
                    }}
                  />
                ))}
              </div>

              {/* Recording timer could go here */}
              <div className="text-center mt-2">
                <div className="flex items-center justify-center space-x-2">
                  <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                  <span className="text-xs text-textMuted">
                    Recording in progress
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Recording Button */}
          <div className="relative">
            {/* DEBUG: Add more detailed logging */}
            <div className="text-xs bg-blue-100 dark:bg-blue-900 p-1 rounded font-mono mb-2">
              BUTTON STATE: disabled={buttonDisabled.toString()}, cursor=
              {buttonDisabled ? "not-allowed" : "pointer"}
            </div>

            <Button
              onClick={handleToggleRecording} // Use the useCallback version directly
              disabled={buttonDisabled}
              variant={isRecording ? "accent" : "primary"}
              size="xl"
              className={`
                w-16 h-16 !p-0 rounded-full shadow-xl hover:shadow-2xl
                ${
                  isRecording
                    ? "bg-red-500 hover:bg-red-600 animate-pulse"
                    : "bg-gradient-to-br from-primary to-secondary"
                }
                transition-all duration-300 group
                ${
                  !buttonDisabled
                    ? "hover:scale-110 active:scale-95 cursor-pointer"
                    : "cursor-not-allowed opacity-50"
                }
              `}
            >
              {isRecording ? (
                <Square className="w-6 h-6 text-white fill-current" />
              ) : (
                <Mic className="w-6 h-6 text-white group-hover:scale-110 transition-transform duration-200" />
              )}
            </Button>

            {/* Pulse animation ring when recording */}
            {isRecording && (
              <>
                <div className="absolute inset-0 rounded-full bg-red-500 animate-ping opacity-20 pointer-events-none -z-10" />
                <div
                  className="absolute inset-0 rounded-full bg-red-500 animate-ping opacity-10 pointer-events-none -z-10"
                  style={{ animationDelay: "0.5s" }}
                />
              </>
            )}
          </div>

          {/* Test button for debugging (remove in production) */}
          <button
            onClick={() =>
              console.log("🧪 TEST BUTTON CLICKED - this should always work")
            }
            className="text-xs bg-green-500 text-white px-2 py-1 rounded"
          >
            Test Click (should always work)
          </button>

          {/* Error Message */}
          {error && (
            <div className="flex items-center space-x-2 text-red-500 bg-red-50 dark:bg-red-900/20 px-3 py-2 rounded-lg">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span className="text-sm">{error}</span>
            </div>
          )}

          {/* Instructions */}
          {!isRecording && !error && !isProcessing && (
            <div className="text-center">
              <p className="text-sm text-textMuted mb-2">
                Click the microphone to start recording
              </p>
              <div className="flex items-center justify-center space-x-4 text-xs text-textMuted">
                <div className="flex items-center space-x-1">
                  <div className="w-2 h-2 bg-accent rounded-full" />
                  <span>Good signal</span>
                </div>
                <div className="flex items-center space-x-1">
                  <div className="w-2 h-2 bg-yellow-400 rounded-full" />
                  <span>Medium</span>
                </div>
                <div className="flex items-center space-x-1">
                  <div className="w-2 h-2 bg-red-400 rounded-full" />
                  <span>Too loud</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
};

export default VoiceRecorder;
