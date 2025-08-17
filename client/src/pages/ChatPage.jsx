// frontend/src/ChatPage.jsx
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
} from "../slices/chatHistorySlice";
import { setInput } from "../slices/chatInputSlice";

import ChatInputBox from "../components/ChatInputBox";
import VoiceRecorder from "../components/VoiceRecorder";
import StreamingMessage from "../components/StreamingMessage";
import ModeToggle from "../components/ModeToggle";
import { useGlobalWebSocket } from "../contexts/WebSocketContext";
import useAudio from "../hooks/useAudio";
import { Square, Volume2, VolumeX } from "lucide-react";

const ChatPage = () => {
  const dispatch = useDispatch();
  const { messages, requirementsComplete, isProcessing, streamingMessages } =
    useSelector((state) => state.chatHistory);
  const chatInput = useSelector((state) => state.chatInput.input);

  const [mode, setMode] = useState("text"); // 'text' or 'voice'
  const [currentStreamingId, setCurrentStreamingId] = useState(null);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  // refs for different streaming ids
  const botStreamingIdRef = useRef(null); // for bot voice streaming
  const userStreamingIdRef = useRef(null); // for transcript streaming
  const audioChunksRef = useRef([]); // raw base64 chunks received
  const audioSessionRef = useRef(null); // server session_id for TTS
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
        case "voice_text_stream":
          handleVoiceTextStream(data);
          break;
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
          console.warn("Unknown WS message type:", data.type);
      }
    });

    return removeListener;
  }, [isConnected, addMessageListener]);

  // --- Text streaming handlers ---
  const streamingIdRef = useRef(null);
  const handleTextStream = useCallback(
    (data) => {
      const content = data.content || "";
      if (!streamingIdRef.current) {
        streamingIdRef.current = `stream_${Date.now()}`;
        setCurrentStreamingId(streamingIdRef.current);
        dispatch(
          addMessage({
            sender: "bot",
            message: { response: "" },
            isStreaming: true,
            streamingId: streamingIdRef.current,
          })
        );
      }
      dispatch(
        updateStreamingMessage({
          streamingId: streamingIdRef.current,
          isComplete: false,
          content,
        })
      );
    },
    [dispatch]
  );

  const handleTextComplete = useCallback(
    (data) => {
      if (!streamingIdRef.current) return;
      const responseText = data.full_response || "";
      dispatch(
        addMessage({
          sender: "bot",
          message: { response: responseText },
          isStreaming: false,
          streamingId: streamingIdRef.current,
        })
      );
      dispatch(
        updateStreamingMessage({
          streamingId: streamingIdRef.current,
          isComplete: true,
        })
      );
      if (data.requirements_complete) dispatch(setRequirementsComplete(true));
      streamingIdRef.current = null;
      setCurrentStreamingId(null);
      dispatch(setProcessingState(false));
    },
    [dispatch]
  );

  // --- Voice / transcript handlers ---
  const handleVoiceProcessing = useCallback(
    (data) => {
      console.log("Voice processing state:", data);
      dispatch(setProcessingState(true));
      if (data.session_id) audioSessionRef.current = data.session_id;
    },
    [dispatch]
  );

  const handleTranscriptStream = useCallback(
    (data) => {
      const transcriptChunk = data.content || "";
      if (!userStreamingIdRef.current && data.is_first) {
        userStreamingIdRef.current = `transcript_${Date.now()}`;
        dispatch(
          addMessage({
            sender: "user",
            message: "",
            isStreaming: true,
            streamingId: userStreamingIdRef.current,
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
      const finalTranscript = data.text || "";
      if (!userStreamingIdRef.current) return;
      dispatch(
        addMessage({
          sender: "user",
          message: finalTranscript,
          isStreaming: false,
          streamingId: userStreamingIdRef.current,
        })
      );
      dispatch(
        updateStreamingMessage({
          streamingId: userStreamingIdRef.current,
          finalMessage: finalTranscript,
          isComplete: true,
        })
      );
      userStreamingIdRef.current = null;
      setCurrentStreamingId(null);
    },
    [dispatch]
  );

  // Bot's voice text streaming
  const handleVoiceTextStream = useCallback(
    (data) => {
      const content = data.content || "";
      if (!botStreamingIdRef.current) {
        botStreamingIdRef.current = `voice_${Date.now()}`;
        setCurrentStreamingId(botStreamingIdRef.current);
        audioChunksRef.current = [];

        dispatch(
          addMessage({
            sender: "bot",
            message: { response: "" },
            audioChunks: [],
            isStreaming: true,
            streamingId: botStreamingIdRef.current,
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
      const { audio_data, chunk_index, session_id } = data;
      const isFirst = data.is_first ?? data.is_first_chunk ?? false;

      if (!audio_data || !session_id) {
        console.warn("audio chunk missing data", data);
        return;
      }

      // If this is first chunk for a session, ensure streaming audio is started
      if (isFirst) {
        try {
          startStreamingAudio(session_id);
        } catch (e) {
          console.warn("startStreamingAudio error", e);
        }
      }

      // Keep a backup in-memory
      audioChunksRef.current.push(audio_data);

      // Pass chunk to audio player hook
      try {
        addAudioChunk(audio_data, chunk_index, session_id, !!isFirst);
      } catch (err) {
        console.error("addAudioChunk failed:", err);
      }

      // Persist audio chunks in redux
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
      const { session_id, audio_chunks = [] } = data;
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
        }
      }
    },
    [completeStreamingAudio, dispatch, messages]
  );

  const handleVoiceComplete = useCallback(
    (data) => {
      const { full_response, requirements_complete } = data || {};

      // Play audio backup automatically (restoring original behavior)
      if (audioChunksRef.current.length > 0) {
        try {
          playAudio(audioChunksRef.current);
        } catch (err) {
          console.warn("playAudio error:", err);
        }
      }

      // Commit final bot message to Redux
      if (botStreamingIdRef.current) {
        dispatch(
          addMessage({
            sender: "bot",
            message: { response: full_response || "" },
            audioChunks: audioChunksRef.current.slice(),
            isStreaming: false,
            streamingId: botStreamingIdRef.current,
          })
        );

        dispatch(
          updateStreamingMessage({
            streamingId: botStreamingIdRef.current,
            isComplete: true,
            finalMessage: full_response || "",
            audioChunks: audioChunksRef.current.slice(),
          })
        );
      } else {
        dispatch(
          addMessage({
            sender: "bot",
            message: { response: full_response || "" },
            audioChunks: audioChunksRef.current.slice(),
            isStreaming: false,
          })
        );
      }

      if (requirements_complete) dispatch(setRequirementsComplete(true));

      // cleanup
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
      // Stop any playing audio on error
      stopAudio();
    },
    [dispatch, stopAudio]
  );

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
      if (!audioData || !isConnected) return;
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

  // Global stop audio function
  const handleGlobalStopAudio = useCallback(() => {
    console.log("Global stop audio triggered");
    stopAudio();
  }, [stopAudio]);

  return (
    <div className="flex flex-col h-full bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      {/* Connection status bar */}
      {!isConnected && (
        <div className="bg-gradient-to-r from-yellow-500 to-orange-500 text-white px-4 py-3 text-center shadow-lg">
          <div className="flex items-center justify-center space-x-2">
            <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
            <span className="font-medium">Connecting to server...</span>
          </div>
        </div>
      )}

      {/* Global audio control bar - only show when audio is playing */}
      {isPlayingAudio &&
        toast(
          <div className="flex items-center justify-between w-full max-w-4xl">
            {/* Audio animation */}
            <div className="flex items-center space-x-3">
              <span className="font-medium text-sm">
                {isStreamingAudio ? "Audio streaming..." : "Audio playing"}
              </span>
            </div>

            {/* Stop button without background */}
            <button
              onClick={handleGlobalStopAudio}
              className="flex items-center space-x-1 text-red-500 hover:text-red-600 transition-transform hover:scale-105"
            >
              <Square className="w-4 h-4" fill="currentColor" />
              <span className="font-semibold text-sm">Stop</span>
            </button>
          </div>,
          {
            toastId: "audio-toast",
            position: "top-right",
            autoClose: true,
            hideProgressBar: true,
            closeOnClick: false,
            draggable: true,
            pauseOnHover: true,
            theme: "dark",
          }
        )}

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-1">
        {messages.map((msg, idx) => {
          const streamingData =
            msg.streamingId && streamingMessages[msg.streamingId]
              ? streamingMessages[msg.streamingId]
              : null;

          const streamingContent = streamingData?.content || "";
          const isCurrentlyStreaming =
            msg.isStreaming && streamingData && !streamingData.isComplete;

          return (
            <StreamingMessage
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
            />
          );
        })}

        {/* Loading indicator */}
        {isProcessing && !currentStreamingId && (
          <div className="flex justify-start ml-4 mt-3">
            <div className="bg-gradient-to-r from-slate-700 to-slate-800 text-white p-4 rounded-2xl shadow-lg">
              <div className="flex space-x-2">
                <div className="w-2 h-2 bg-white rounded-full animate-bounce" />
                <div
                  className="w-2 h-2 bg-white rounded-full animate-bounce"
                  style={{ animationDelay: "0.1s" }}
                />
                <div
                  className="w-2 h-2 bg-white rounded-full animate-bounce"
                  style={{ animationDelay: "0.2s" }}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="px-4 py-3">
        <div className="min-w-md max-w-lg mx-auto">
          <div className="flex flex-cols gap-1.5 justify-between items-center">
            <div className="flex justify-center">
              {mode === "text" ? (
                <ChatInputBox onSend={handleTextSend} disabled={!isConnected} />
              ) : (
                <VoiceRecorder
                  onSendVoice={handleVoiceSend}
                  isProcessing={isProcessing}
                  disabled={!isConnected}
                />
              )}
            </div>
            <div className="flex justify-center mb-1">
              <ModeToggle
                mode={mode}
                onModeChange={handleModeChange}
                disabled={!isConnected || isProcessing}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Requirements complete indicator */}
      {requirementsComplete &&
        toast.info("Ready to Generate Architecture", {
          toastId: "architecture_status",
          position: "top-right",
          autoClose: 3000,
        })}
    </div>
  );
};

export default ChatPage;
