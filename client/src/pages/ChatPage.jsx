// src/pages/ChatPage.jsx
import { useState, useEffect, useRef, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import {
  addMessage,
  updateStreamingMessage,
  setRequirementsComplete,
  setProcessingState,
  updateStreamingTranscript,
  clearStreamingContent,
} from "../slices/chatHistorySlice";
import { setInput } from "../slices/chatInputSlice";

import ChatMessage from "../components/chat/ChatMessage";
import { Card } from "../components/ui/Card";
import Button from "../components/ui/Button";
import { LoadingSpinner } from "../components/ui/LoadingSpinner";

import { useGlobalWebSocket } from "../contexts/WebSocketContext";
import useAudio from "../hooks/useAudio";
import {
  Square,
  CheckCircle,
  Send,
  Loader,
  MessageSquare,
  Mic,
  AlertCircle,
  MicVocal,
} from "lucide-react";

const ChatPage = () => {
  const dispatch = useDispatch();
  const { messages, requirementsComplete, isProcessing, streamingMessages } =
    useSelector((state) => state.chatHistory);
  const chatInput = useSelector((state) => state.chatInput.input);

  const [mode, setMode] = useState("text");
  const [currentStreamingId, setCurrentStreamingId] = useState(null);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  // refs for different streaming ids
  const botStreamingIdRef = useRef(null);
  const userStreamingIdRef = useRef(null);
  const audioChunksRef = useRef([]);
  const audioSessionRef = useRef(null);
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  const { isConnected, sendMessage, addMessageListener, clientId } =
    useGlobalWebSocket();

  // useAudio hook with enhanced stop functionality
  const {
    isRecording,
    isPlaying,
    isStreamingAudio,
    audioLevel,
    error: audioError,
    startRecording,
    stopRecording,
    playAudio,
    stopAudio,
    playAudioSentence,
  } = useAudio();

  // Update local playing state when hook state changes
  useEffect(() => {
    setIsPlayingAudio(isPlaying || isStreamingAudio);
  }, [isPlaying, isStreamingAudio]);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streamingMessages]);

  // Mode configuration
  const modes = [
    {
      id: "text",
      label: "Text",
      icon: MessageSquare,
      description: "Type your messages",
      color: "text-accent",
    },
    {
      id: "voice",
      label: "Voice",
      icon: MicVocal,
      description: "Speak your messages",
      color: "text-red-500",
    },
  ];

  // --- Text streaming handlers ---
  const streamingIdRef = useRef(null);

  const handleTextStream = useCallback(
    (data) => {
      const content = data.data.content || "No";
      if (
        !botStreamingIdRef.current ||
        currentStreamingId === userStreamingIdRef.current ||
        userStreamingIdRef.current === botStreamingIdRef.current
      ) {
        botStreamingIdRef.current = `bot_${data.request_id}`;

        setCurrentStreamingId(botStreamingIdRef.current);
        dispatch(
          addMessage({
            sender: "bot",
            message: { response: "" },
            audioChunks: [],
            isStreaming: true,
            streamingId: botStreamingIdRef.current,
            timestamp: Date.now(),
          })
        );
      }

      if (botStreamingIdRef.current) {
        dispatch(
          updateStreamingMessage({
            streamingId: botStreamingIdRef.current,
            isComplete: false,
            content,
          })
        );
      }
    },
    [dispatch, currentStreamingId]
  );

  const handleTextComplete = useCallback(
    (data) => {
      console.log("Inside handle text complete");
      if (!botStreamingIdRef.current) {
        console.log("No idref");
      } else if (data.request_id) {
        console.log("Found id in data");
        botStreamingIdRef.current = `bot_${data.request_id}`;
      } else if (!data.request_id) {
        console.log("No streaming ID anywhere");
        return;
      }

      const responseText = data.data.content || "";
      console.log("complete" + responseText);
      dispatch(
        addMessage({
          sender: "bot",
          message: { response: responseText },
          isStreaming: false,
          streamingId: botStreamingIdRef.current,
          timestamp: Date.now(),
        })
      );
      dispatch(
        updateStreamingMessage({
          streamingId: botStreamingIdRef.current,
          isComplete: true,
        })
      );
      if (data.data.is_requirements_gathered)
        dispatch(setRequirementsComplete(true));
      dispatch(
        clearStreamingContent({ streamingId: botStreamingIdRef.current })
      );
      botStreamingIdRef.current = null;
      setCurrentStreamingId(null);
      dispatch(setProcessingState(false));
    },
    [dispatch]
  );

  // Voice handlers
  const handleVoiceProcessing = useCallback(
    (data) => {
      console.log("Voice processing state:", data);
      dispatch(setProcessingState(true));
      if (data?.request_id) audioSessionRef.current = data?.request_id;
    },
    [dispatch]
  );

  const handleTranscriptStream = useCallback(
    (data) => {
      console.log("Inside trans stream");
      const transcriptChunk = data.data.content || "";
      console.log(`Trans data ${transcriptChunk}`);
      if (!userStreamingIdRef.current) {
        userStreamingIdRef.current =
          data.request_id || `transcript_${Date.now()}`;
        console.log("Adding message from trans stream");
        dispatch(
          addMessage({
            sender: "user",
            message: "",
            isStreaming: true,
            transcript: "",
            streamingId: userStreamingIdRef.current,
            timestamp: Date.now(),
          })
        );
        setCurrentStreamingId(userStreamingIdRef.current);
      }

      if (userStreamingIdRef.current) {
        dispatch(
          updateStreamingTranscript({
            streamingId: userStreamingIdRef.current,
            transcript: transcriptChunk,
            isStreaming: true,
          })
        );
      }
    },
    [dispatch]
  );

  const handleTranscriptComplete = useCallback(
    (data) => {
      const finalTranscript = data.data.content || "";
      if (!userStreamingIdRef.current) return;
      dispatch(
        addMessage({
          sender: "user",
          message: finalTranscript,
          isStreaming: false,
          streamingId: userStreamingIdRef.current,
          timestamp: Date.now(),
        })
      );
      dispatch(
        updateStreamingMessage({
          streamingId: userStreamingIdRef.current,
          finalMessage: finalTranscript,
          isComplete: true,
        })
      );
      dispatch(
        clearStreamingContent({ streamingId: userStreamingIdRef.current })
      );
      userStreamingIdRef.current = null;
      setCurrentStreamingId(null);
    },
    [dispatch]
  );

  const handleVoiceTextStream = useCallback(
    (data) => {
      const content = data.data.content || "";
      const request_id = data.request_id;
      if (!botStreamingIdRef.current) {
        botStreamingIdRef.current = `bot_${request_id}`;
        setCurrentStreamingId(botStreamingIdRef.current);
        audioChunksRef.current = [];

        dispatch(
          addMessage({
            sender: "bot",
            message: { response: "" },
            audioChunks: [],
            isStreaming: true,
            streamingId: botStreamingIdRef.current,
            timestamp: Date.now(),
          })
        );
      }

      if (botStreamingIdRef.current) {
        dispatch(
          updateStreamingMessage({
            streamingId: botStreamingIdRef.current,
            isComplete: false,
            content,
          })
        );
      }
    },
    [dispatch]
  );

  const handleVoiceAudioSentence = useCallback(
    (data) => {
      const session_id = `bot_${data.request_id}`;
      const audio_data = data.data.content;
      console.log("Inside the sentence handler", {
        session: session_id,
        data: audio_data,
      });

      if (!audio_data || !session_id) {
        console.warn("audio sentence missing data", data);
        return;
      }

      try {
        playAudioSentence(audio_data);
      } catch (err) {
        console.error("playAudio failed:", err);
      }
    },
    [playAudioSentence]
  );

  const handleVoiceComplete = useCallback(
    (data) => {
      const requirements_complete = data.data.is_requirements_gathered;

      if (botStreamingIdRef.current) {
        dispatch(
          addMessage({
            sender: "bot",
            message: { response: data.data.content || "" },
            isStreaming: false,
            streamingId: botStreamingIdRef.current,
            timestamp: Date.now(),
          })
        );

        dispatch(
          updateStreamingMessage({
            streamingId: botStreamingIdRef.current,
            isComplete: true,
          })
        );
      }

      if (requirements_complete) dispatch(setRequirementsComplete(true));
      dispatch(
        clearStreamingContent({ streamingId: botStreamingIdRef.current })
      );

      botStreamingIdRef.current = null;
      setCurrentStreamingId(null);
      dispatch(setProcessingState(false));
    },
    [dispatch]
  );

  const handleError = useCallback(
    (data) => {
      console.error("WS error:", data.message);
      dispatch(setProcessingState(false));
      botStreamingIdRef.current = null;
      userStreamingIdRef.current = null;
      audioChunksRef.current = [];
      setCurrentStreamingId(null);
      stopAudio();

      toast.error(data.message || "Something went wrong", {
        position: "top-right",
        autoClose: 5000,
      });
    },
    [dispatch, stopAudio]
  );

  // Centralized incoming message handler wiring
  useEffect(() => {
    if (!isConnected) return;

    const removeListener = addMessageListener((data) => {
      switch (data.event) {
        case "connected":
          console.log("Connected:", data.client_id);
          break;
        case "response.text.stream":
          handleTextStream(data);
          break;
        case "response.text.complete":
          console.log("Text complete case");
          handleTextComplete(data);
          break;
        case "request.transcribe.started":
          handleVoiceProcessing(data);
          break;
        case "response.transcript.stream":
          handleTranscriptStream(data);
          break;
        case "response.transcript.complete":
          handleTranscriptComplete(data);
          break;
        case "response.audio.sentence":
          console.log("response.audio.sentence event received");
          handleVoiceAudioSentence(data);
          break;
        case "response.audio.complete":
          handleVoiceComplete(data);
          break;
        case "error":
          handleError(data);
          break;
        default:
          console.warn("Unknown WS message type:", data.event);
      }
    });

    return removeListener;
  }, [
    isConnected,
    addMessageListener,
    handleTextStream,
    handleTextComplete,
    handleVoiceProcessing,
    handleTranscriptStream,
    handleTranscriptComplete,
    handleVoiceTextStream,
    handleVoiceComplete,
    handleError,
    handleVoiceAudioSentence,
  ]);

  // Input handlers
  const handleInputChange = (e) => {
    dispatch(setInput(e.target.value));

    // Auto-resize textarea
    const textarea = e.target;
    textarea.style.height = "auto";
    textarea.style.height = Math.min(textarea.scrollHeight, 120) + "px";
  };

  const handleTextSend = useCallback(
    (e) => {
      e.preventDefault();
      if (!chatInput.trim() || !isConnected) return;
      const message = chatInput.trim();
      dispatch(setInput(""));
      dispatch(setProcessingState(true));

      dispatch(
        addMessage({
          sender: "user",
          message,
          isStreaming: false,
          timestamp: Date.now(),
        })
      );

      sendMessage({
        type: "text_message",
        message,
      });
    },
    [chatInput, isConnected, dispatch, sendMessage]
  );

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey && mode === "text") {
      e.preventDefault();
      handleTextSend(e);
    }
  };

  const handleToggleRecording = useCallback(async () => {
    if (!isConnected || isProcessing || mode !== "voice") {
      return;
    }

    if (isRecording) {
      try {
        const audioData = await stopRecording();
        if (audioData) {
          dispatch(setProcessingState(true));
          sendMessage({
            type: "voice_message",
            audio_data: audioData,
          });
        }
      } catch (error) {
        console.error("Error in stopRecording:", error);
      }
    } else {
      try {
        await startRecording();
      } catch (error) {
        console.error("Error in startRecording:", error);
      }
    }
  }, [
    isConnected,
    isProcessing,
    mode,
    isRecording,
    stopRecording,
    startRecording,
    dispatch,
    sendMessage,
  ]);

  const handleModeChange = useCallback(
    (newMode) => {
      setMode(newMode);
      if (isConnected) {
        sendMessage({
          type: "mode_change",
          mode: newMode,
        });
      }
    },
    [isConnected, sendMessage]
  );

  const handlePlayAudio = useCallback(
    (chunks) => {
      if (!chunks || chunks.length === 0) {
        console.warn("No audio chunks to play");
        return;
      }
      playAudio(chunks);
    },
    [playAudio]
  );

  const handleStopAudio = useCallback(() => {
    stopAudio();
  }, [stopAudio]);

  const handleGlobalStopAudio = useCallback(() => {
    console.log("Global stop audio triggered");
    stopAudio();
  }, [stopAudio]);

  // Reset textarea height when input is cleared
  useEffect(() => {
    if (!chatInput && textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
  }, [chatInput]);

  // Audio level visualization
  const getAudioLevelColor = () => {
    if (audioLevel < 20) return "bg-accent";
    if (audioLevel < 60) return "bg-yellow-400";
    return "bg-red-400";
  };

  // Show requirements complete notification
  useEffect(() => {
    if (!isProcessing) {
      setIsPlayingAudio(false);
    }
  }, [isProcessing]);

  useEffect(() => {
    if (requirementsComplete) {
      toast.success("Ready to Generate Architecture!", {
        toastId: "architecture_ready",
        position: "top-right",
        autoClose: 3000,
        icon: <CheckCircle className="w-5 h-5" />,
      });
    }
  }, [requirementsComplete]);

  const buttonDisabled = !isConnected || isProcessing;

  return (
    <div className="flex flex-col h-screen bg-gradient-to-br from-background via-surface/30 to-background">
      {/* Global Audio Control */}
      {isPlayingAudio && (
        <div className="bg-surface border-b border-border px-4 py-3 shadow-sm">
          <div className="flex items-center justify-between max-w-7xl mx-auto">
            <div className="flex items-center space-x-3">
              <div className="flex space-x-1">
                {[...Array(4)].map((_, i) => (
                  <div
                    key={i}
                    className="w-1 bg-accent rounded-full animate-pulse"
                    style={{
                      height: `${Math.random() * 16 + 8}px`,
                      animationDelay: `${i * 0.1}s`,
                    }}
                  />
                ))}
              </div>
              <span className="text-sm font-medium text-text">
                {isStreamingAudio ? "Audio streaming..." : "Audio playing"}
              </span>
            </div>

            <Button
              onClick={handleGlobalStopAudio}
              variant="ghost"
              size="sm"
              icon={Square}
              className="text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
            >
              Stop Audio
            </Button>
          </div>
        </div>
      )}

      {/* Messages Area - Scrollable */}
      <div className="flex-1 overflow-y-auto min-h-0">
        <div className="max-w-5xl mx-auto px-4 py-6 space-y-2">
          {/* Welcome Message */}
          {messages.length <= 1 && (
            <div className="text-center py-12 animate-fade-in">
              <div className="max-w-md mx-auto">
                <div className="w-16 h-16 bg-gradient-to-br from-accent to-secondary rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg">
                  <CheckCircle className="w-8 h-8 text-white" />
                </div>
                <h2 className="text-2xl font-bold text-text mb-2">
                  Welcome to Secure Design Architect
                </h2>
                <p className="text-textMuted mb-6">
                  I'm here to help you design secure, scalable architectures.
                  Start by describing your requirements using text or voice.
                </p>
              </div>
            </div>
          )}

          {/* Chat Messages */}
          {messages.map((msg, idx) => {
            const streamingData =
              msg.streamingId && streamingMessages[msg.streamingId]
                ? streamingMessages[msg.streamingId]
                : null;

            const streamingContent = streamingData?.content || "";
            const isCurrentlyStreaming = msg.isStreaming;

            return (
              <ChatMessage
                key={msg.streamingId || `msg-${idx}`}
                sender={msg.sender}
                message={msg.message}
                streamingContent={streamingContent}
                isStreaming={isCurrentlyStreaming}
                audioChunks={msg.audioChunks}
                isPlayingAudio={isPlayingAudio}
                isStreamingAudio={isStreamingAudio && isCurrentlyStreaming}
                onPlayAudio={handlePlayAudio}
                onStopAudio={handleStopAudio}
                transcript={msg.transcript}
                timestamp={msg.timestamp}
              />
            );
          })}

          {/* Processing Indicator */}
          {isProcessing && !currentStreamingId && (
            <div className="flex justify-start animate-fade-in">
              <div className="flex space-x-3">
                <div className="w-8 h-8 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center shadow-md">
                  <LoadingSpinner
                    size="sm"
                    className="border-white border-t-transparent"
                  />
                </div>
                <Card className="bg-surface p-4 rounded-2xl rounded-bl-md shadow-lg">
                  <div className="flex space-x-2">
                    <div className="w-2 h-2 bg-accent rounded-full animate-bounce" />
                    <div
                      className="w-2 h-2 bg-accent rounded-full animate-bounce"
                      style={{ animationDelay: "0.1s" }}
                    />
                    <div
                      className="w-2 h-2 bg-accent rounded-full animate-bounce"
                      style={{ animationDelay: "0.2s" }}
                    />
                  </div>
                </Card>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Fixed Input Area - Never scrolls */}
      <div className="bg-background/80 backdrop-blur-sm sticky bottom-0 z-10">
        <div className="max-w-5xl mx-auto p-4">
          {/* Unified Input Container */}
          <Card className="p-4 shadow-lg hover:shadow-xl transition-all duration-300 border-border/50 backdrop-blur-sm">
            <div className="flex items-start gap-4">
              {/* Mode Toggle - Vertical */}
              <div className="flex space-x-2 flex-shrink-0">
                {modes.map((modeOption) => {
                  const Icon = modeOption.icon;
                  const isActive = mode === modeOption.id;

                  return (
                    <button
                      key={modeOption.id}
                      onClick={() => handleModeChange(modeOption.id)}
                      disabled={buttonDisabled}
                      className={`
                        flex items-center justify-center w-12 h-12 rounded-xl font-medium
                        transition-all duration-300 ease-in-out group relative
                        ${
                          isActive
                            ? `bg-gradient-to-r from-primary to-secondary text-white shadow-lg`
                            : `text-textSecondary hover:text-text hover:bg-surface border border-border`
                        }
                        ${
                          buttonDisabled
                            ? "opacity-50 cursor-not-allowed"
                            : "cursor-pointer hover:scale-105 active:scale-95"
                        }
                      `}
                      title={modeOption.description}
                    >
                      <Icon
                        className={`
                          w-5 h-5 transition-all duration-300
                          ${
                            isActive
                              ? "text-white"
                              : `${modeOption.color} group-hover:scale-110`
                          }
                        `}
                      />

                      {/* Active indicator */}
                      {isActive && (
                        <div className="absolute -right-1 -top-1 w-3 h-3 bg-accent rounded-full animate-pulse" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Input Area */}
              <div className="flex-1 min-w-0 items-center">
                {mode === "text" ? (
                  /* Text Input */
                  <form
                    onSubmit={handleTextSend}
                    className="flex items-end gap-3"
                  >
                    <div className="flex-1 items-center min-w-0">
                      <textarea
                        ref={textareaRef}
                        className={`
                          w-full resize-none bg-transparent text-text text-sm leading-relaxed
                          placeholder-textMuted focus:outline-none min-h-[3rem] max-h-[120px]
                          py-3 px-4 border border-border rounded-xl
                          focus:border-accent focus:ring-1 focus:ring-accent/50
                          transition-all duration-200
                          ${
                            buttonDisabled
                              ? "cursor-not-allowed opacity-50"
                              : ""
                          }
                        `}
                        value={chatInput}
                        onChange={handleInputChange}
                        onKeyDown={handleKeyPress}
                        placeholder={
                          !isConnected
                            ? "Connecting..."
                            : isProcessing
                            ? "Processing..."
                            : "Type your message... (Shift+Enter for new line)"
                        }
                        disabled={buttonDisabled}
                        rows={1}
                        style={{ overflow: "hidden" }}
                      />
                    </div>

                    <div className="flex-shrink-0 pb-1">
                      <Button
                        type="submit"
                        variant="accent"
                        size="md"
                        disabled={buttonDisabled || !chatInput.trim()}
                        icon={isProcessing ? Loader : Send}
                        className={`
                          w-12 h-12 !p-0 rounded-xl shadow-md hover:shadow-lg
                          ${isProcessing ? "" : "hover:scale-105"}
                          transition-all duration-200
                        `}
                        aria-label="Send message"
                      >
                        <span className="sr-only">Send</span>
                      </Button>
                    </div>
                  </form>
                ) : (
                  /* Voice Input */
                  <div className="flex items-center justify-center min-h-[3rem]">
                    <div className="flex items-center space-x-6">
                      {/* Audio Level Indicator */}
                      {isRecording && (
                        <div className="flex items-center space-x-1">
                          {[...Array(12)].map((_, i) => (
                            <div
                              key={i}
                              className={`
                                w-1 rounded-full transition-all duration-150 ease-out
                                ${
                                  audioLevel > i * 8
                                    ? getAudioLevelColor()
                                    : "bg-border"
                                }
                              `}
                              style={{
                                height: `${Math.max(
                                  8,
                                  Math.min(
                                    32,
                                    audioLevel > i * 8 ? audioLevel / 3 + 12 : 8
                                  )
                                )}px`,
                              }}
                            />
                          ))}
                        </div>
                      )}

                      {/* Recording Button */}
                      <div className="relative">
                        <Button
                          onClick={handleToggleRecording}
                          disabled={buttonDisabled}
                          variant={isRecording ? "accent" : "primary"}
                          size="lg"
                          className={`
                            w-12 h-12 !p-0 rounded-full shadow-xl hover:shadow-2xl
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

                      {/* Recording Status */}
                      {isRecording && (
                        <div className="flex items-center space-x-2">
                          <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                          <span className="text-sm text-textMuted">
                            Recording...
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Error Message */}
                    {audioError && (
                      <div className="flex items-center space-x-2 text-red-500 bg-red-50 dark:bg-red-900/20 px-3 py-2 rounded-lg mt-2">
                        <AlertCircle className="w-4 h-4 flex-shrink-0" />
                        <span className="text-sm">{audioError}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default ChatPage;
