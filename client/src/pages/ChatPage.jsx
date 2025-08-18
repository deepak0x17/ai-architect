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
  addAudioChunks,
  clearStreamingContent,
} from "../slices/chatHistorySlice";
import { setInput } from "../slices/chatInputSlice";

import ChatInput from "../components/chat/ChatInput";
import VoiceRecorder from "../components/chat/VoiceRecorder";
import ChatMessage from "../components/chat/ChatMessage";
import ModeToggle from "../components/chat/ModeToggle";
import { Card } from "../components/ui/Card";
import { Badge } from "../components/ui/Badge";
import Button from "../components/ui/Button";
import { LoadingSpinner } from "../components/ui/LoadingSpinner";

import { useGlobalWebSocket } from "../contexts/WebSocketContext";
import useAudio from "../hooks/useAudio";
import { Square, Wifi, WifiOff, CheckCircle } from "lucide-react";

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

  const { isConnected, sendMessage, addMessageListener, clientId } =
    useGlobalWebSocket();

  // useAudio hook with enhanced stop functionality
  const {
    isRecording,
    isPlaying,
    isStreamingAudio,
    startRecording,
    stopRecording,
    playAudio,
    stopAudio,
    startStreamingAudio,
    addAudioChunk,
    completeStreamingAudio,
  } = useAudio();

  // Update local playing state when hook state changes
  useEffect(() => {
    setIsPlayingAudio(isPlaying || isStreamingAudio);
  }, [isPlaying, isStreamingAudio]);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streamingMessages]);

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
      if (!botStreamingIdRef.current) {
        console.log("No streaming ID");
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

  // Audio chunk streaming handler
  const handleVoiceAudioChunk = useCallback(
    (data) => {
      const session_id = `bot_${data.request_id}`;
      const audio_data = data.data.content;
      const chunk_index = data.data.chunk_id;
      const isFirst = data.is_first ?? chunk_index === 1;

      if (!audio_data || !session_id) {
        console.warn("audio chunk missing data", data);
        return;
      }

      if (isFirst) {
        try {
          startStreamingAudio(session_id);
        } catch (e) {
          console.warn("startStreamingAudio error", e);
        }
      }

      audioChunksRef.current.push(audio_data);

      try {
        addAudioChunk(audio_data, chunk_index, session_id, !!isFirst);
      } catch (err) {
        console.error("addAudioChunk failed:", err);
      }

      if (botStreamingIdRef.current) {
        const idx = messages.findIndex(
          (m) => m.streamingId === botStreamingIdRef.current
        );
        if (idx !== -1) {
          dispatch(
            addAudioChunks({
              messageIndex: idx,
              audioChunks: audioChunksRef.current.slice(),
            })
          );
        }
      }
    },
    [addAudioChunk, startStreamingAudio, dispatch, messages]
  );

  const handleVoiceAudioStreamComplete = useCallback(
    (data) => {
      const session_id = `bot_${data.request_id}`;
      if (!botStreamingIdRef.current) {
        botStreamingIdRef.current = session_id;
      }
      const audio_chunks = data.data.content || [];
      if (!session_id) return;

      try {
        completeStreamingAudio(session_id, audio_chunks || []);
      } catch (err) {
        console.warn("completeStreamingAudio error", err);
      }

      if (audio_chunks && audio_chunks.length > 0) {
        audioChunksRef.current = audio_chunks.slice();
      }

      if (botStreamingIdRef.current) {
        const idx = messages.findIndex(
          (m) => m.streamingId === botStreamingIdRef.current
        );

        if (idx !== -1) {
          dispatch(
            addAudioChunks({
              messageIndex: idx,
              audioChunks: audioChunksRef.current.slice(),
            })
          );
        } else {
          console.log("index NOT found ::::::::::::::::::");
        }
      }
    },
    [completeStreamingAudio, dispatch, messages]
  );

  const handleVoiceComplete = useCallback(
    (data) => {
      const requirements_complete = data.data.is_requirements_gathered;

      if (audioChunksRef.current.length > 0) {
        try {
          playAudio(audioChunksRef.current);
        } catch (err) {
          console.warn("playAudio error:", err);
        }
      }

      if (botStreamingIdRef.current) {
        dispatch(
          addMessage({
            sender: "bot",
            audioChunks: audioChunksRef.current.slice(),
            isStreaming: false,
            streamingId: botStreamingIdRef.current,
            timestamp: Date.now(),
          })
        );

        dispatch(
          updateStreamingMessage({
            streamingId: botStreamingIdRef.current,
            isComplete: true,
            audioChunks: audioChunksRef.current.slice(),
          })
        );
      } else {
        console.error("NO BOT STREAMING ID::::::::::::::::::::::::");
        // dispatch(
        //   addMessage({
        //     sender: "bot",
        //     audioChunks: audioChunksRef.current.slice(),
        //     isStreaming: false,
        //   })
        // );
      }

      if (requirements_complete) dispatch(setRequirementsComplete(true));
      dispatch(
        clearStreamingContent({ streamingId: botStreamingIdRef.current })
      );
      botStreamingIdRef.current = null;
      audioChunksRef.current = [];
      audioSessionRef.current = null;
      setCurrentStreamingId(null);
      dispatch(setProcessingState(false));
    },
    [dispatch, playAudio]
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
        // case "voice_text_stream":
        //   handleVoiceTextStream(data);
        //   break;
        case "response.audio.chunk":
          handleVoiceAudioChunk(data);
          break;
        case "response.audio.chunk.complete":
          handleVoiceAudioStreamComplete(data);
          break;
        case "request.audio.complete":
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
    handleVoiceAudioChunk,
    handleVoiceAudioStreamComplete,
    handleVoiceComplete,
    handleError,
  ]);

  // UI handlers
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

  const handleVoiceSend = useCallback(
    async (audioData) => {
      if (!audioData || !isConnected) {
        console.log("No audio data or not connected");
        return;
      }
      dispatch(setProcessingState(true));
      sendMessage({
        type: "voice_message",
        audio_data: audioData,
      });
    },
    [isConnected, dispatch, sendMessage]
  );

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
      if (!chunks || chunks.length === 0) return;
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

  // Show requirements complete notification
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

  return (
    <div className="flex flex-col h-full bg-gradient-to-br from-background via-surface/30 to-background">
      {/* Connection Status Bar */}
      {!isConnected && (
        <div className="bg-gradient-to-r from-yellow-500 to-orange-500 text-white px-4 py-3 shadow-lg animate-slide-up">
          <div className="flex items-center justify-center space-x-3 max-w-7xl mx-auto">
            <WifiOff className="w-5 h-5 animate-pulse" />
            <span className="font-medium">Connecting to server...</span>
            <LoadingSpinner
              size="sm"
              className="border-white border-t-transparent"
            />
          </div>
        </div>
      )}

      {/* Connected Status */}
      {isConnected && (
        <div className="bg-gradient-to-r from-accent to-secondary text-white px-4 py-2 shadow-sm">
          <div className="flex items-center justify-center space-x-2 max-w-7xl mx-auto">
            <Wifi className="w-4 h-4" />
            <span className="text-sm font-medium">
              Connected • Client: {clientId?.slice(0, 8)}
            </span>
          </div>
        </div>
      )}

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

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto">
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
                <div className="flex justify-center">
                  <ModeToggle
                    mode={mode}
                    onModeChange={handleModeChange}
                    disabled={!isConnected || isProcessing}
                  />
                </div>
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
            const isCurrentlyStreaming =
              msg.isStreaming && streamingData && !streamingData.isComplete;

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
              <div className="flex items-start space-x-3">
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

      {/* Input Area */}
      <div className="border-t border-border bg-background/80 backdrop-blur-sm">
        <div className="max-w-5xl mx-auto p-4">
          <div className="flex flex-col lg:flex-row items-end gap-4">
            {/* Input Component */}
            <div className="flex-1 w-full">
              {mode === "text" ? (
                <ChatInput
                  onSend={handleTextSend}
                  disabled={!isConnected}
                  isProcessing={isProcessing}
                />
              ) : (
                <div>
                  <h1>
                    {isConnected.toString()} | {isProcessing.toString()}
                  </h1>
                  <VoiceRecorder
                    onSendVoice={handleVoiceSend}
                    isProcessing={isProcessing}
                    disabled={!isConnected}
                  />
                </div>
              )}
            </div>

            {/* Mode Toggle */}
            <div className="flex-shrink-0">
              <ModeToggle
                mode={mode}
                onModeChange={handleModeChange}
                disabled={!isConnected || isProcessing}
              />
            </div>
          </div>

          {/* Status Indicators */}
          <div className="flex items-center justify-between mt-3 px-2">
            <div className="flex items-center space-x-4">
              {isConnected && (
                <Badge variant="success" className="text-xs">
                  <Wifi className="w-3 h-3 mr-1" />
                  Connected
                </Badge>
              )}

              {requirementsComplete && (
                <Badge variant="accent" className="text-xs">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  Ready for Architecture
                </Badge>
              )}
            </div>

            <div className="text-xs text-textMuted">
              {mode === "text" ? "Type your message" : "Click to record"}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatPage;
