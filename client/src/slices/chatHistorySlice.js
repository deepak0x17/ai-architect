import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  messages: [
    {
      sender: "bot",
      message: {
        response:
          "Welcome to the Architecture Assistant! I'm here to help you design a secure, scalable architecture. Would you like to start with text or voice conversation?",
      },
      isStreaming: false,
      streamingId: null,
      transcript: null,
    },
  ],
  prevChatId: null,
  requirementsComplete: false,
  prevArchId: null,
  isProcessing: false,
  streamingMessages: {}, // Track streaming messages by ID
};

const chatHistorySlice = createSlice({
  name: "chatHistory",
  initialState,
  reducers: {
    addMessage: (state, action) => {
      const newMessage = {
        ...action.payload,
        timestamp: Date.now(),
      };

      if (action.payload.streamingId) {
        const existingIndex = state.messages.findIndex(
          (msg) => msg.streamingId === action.payload.streamingId
        );

        if (existingIndex !== -1) {
          // Update existing message
          state.messages[existingIndex] = {
            ...state.messages[existingIndex],
            ...newMessage,
          };
          return;
        }
      }

      // Add new message
      state.messages.push(newMessage);

      // Initialize streaming state if needed
      if (action.payload.isStreaming && action.payload.streamingId) {
        const content =
          action.payload.sender === "user"
            ? action.payload.message || action.payload.transcript || ""
            : action.payload.response || "";

        state.streamingMessages[action.payload.streamingId] = {
          content: content,
          isComplete: false,
        };
      }
    },

    updateStreamingMessage: (state, action) => {
      const { streamingId, content, finalMessage, isComplete } = action.payload;

      if (!streamingId) return;

      // Initialize streaming data if it doesn't exist
      if (!state.streamingMessages[streamingId]) {
        state.streamingMessages[streamingId] = {
          content: action.payload.content || "",
          isComplete: action.payload.isComplete || false,
        };
      }

      const streamingData = state.streamingMessages[streamingId];

      // Append content (don't replace)
      if (content !== undefined) {
        streamingData.content += content;
      }

      // If message is complete, update the actual message
      if (isComplete && finalMessage !== undefined) {
        const messageIndex = state.messages.findIndex(
          (msg) => msg.streamingId === streamingId
        );

        if (messageIndex !== -1) {
          state.messages[messageIndex] = {
            ...state.messages[messageIndex],
            message:
              typeof finalMessage === "string" ? finalMessage : finalMessage,
            isStreaming: false,
          };
        }

        // Clean up streaming state
        delete state.streamingMessages[streamingId];
      } else {
        streamingData.isComplete = isComplete || false;
      }
    },

    setRequirementsComplete: (state, action) => {
      state.requirementsComplete = action.payload;
    },

    setPrevChatId: (state, action) => {
      state.prevChatId = action.payload;
    },

    setPrevArchId: (state, action) => {
      state.prevArchId = action.payload;
    },

    setProcessingState: (state, action) => {
      state.isProcessing = action.payload;
    },

    clearStreamingContent: (state, action) => {
      const { streamingId } = action.payload;
      if (streamingId && state.streamingMessages[streamingId]) {
        delete state.streamingMessages[streamingId];
      }
    },

    resetChatHistory: (state) => {
      return { ...initialState };
    },

    updateConnectionStatus: (state, action) => {
      state.isConnected = action.payload;
    },

    addErrorMessage: (state, action) => {
      state.messages.push({
        sender: "system",
        message: {
          response: `Error: ${action.payload.error}`,
        },
        timestamp: Date.now(),
        isError: true,
      });
    },

    updateStreamingTranscript: (state, action) => {
      const { streamingId, transcript, isStreaming } = action.payload;

      if (streamingId) {
        const messageIndex = state.messages.findIndex(
          (msg) => msg.streamingId === streamingId
        );

        if (messageIndex !== -1) {
          state.messages[messageIndex].transcript = transcript;
          state.messages[messageIndex].message = transcript;
          state.messages[messageIndex].isStreaming = isStreaming;
        }
      }
    },
  },
});

export const {
  addMessage,
  updateStreamingMessage,
  setRequirementsComplete,
  setPrevChatId,
  setPrevArchId,
  setProcessingState,
  clearStreamingContent,
  resetChatHistory,
  updateConnectionStatus,
  addErrorMessage,
  updateStreamingTranscript,
} = chatHistorySlice.actions;

export default chatHistorySlice.reducer;
