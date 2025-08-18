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
      audioChunks: [],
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
    // FIXED: addMessage should only add complete messages or create streaming placeholders
    addMessage: (state, action) => {
      console.info(action.payload);
      const newMessage = {
        ...action.payload,
        timestamp: Date.now(),
      };

      if (action.payload.streamingId) {
        const existingIndex = state.messages.findIndex(
          (msg) => msg.streamingId === action.payload.streamingId
        );

        if (existingIndex !== -1) {
          // Update existing message with new payload properties
          state.messages[existingIndex] = {
            ...state.messages[existingIndex],
            ...newMessage,
          };
          return;
        } else {
          console.log("Not exists Index");
        }
      }

      // If no streamingId or no existing message, just push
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

    // FIXED: updateStreamingMessage handles all streaming updates
    updateStreamingMessage: (state, action) => {
      const { streamingId, content, finalMessage, audioChunks, isComplete } =
        action.payload;

      console.info(action.payload);

      if (!streamingId) {
        console.info("No streaming Id");
        return;
      }

      // Initialize streaming data if it doesn't exist
      if (!state.streamingMessages[streamingId]) {
        state.streamingMessages[streamingId] = {
          content: action.payload.content,
          isComplete: action.payload.isComplete,
        };
      }

      const streamingData = state.streamingMessages[streamingId];

      // FIXED: Append content (don't replace)
      if (content !== undefined) {
        streamingData.content += content;
      }

      // FIXED: If message is complete, update the actual message in the array
      if (isComplete && finalMessage !== undefined) {
        const messageIndex = state.messages.findIndex(
          (msg) => msg.streamingId === streamingId
        );

        if (messageIndex !== -1) {
          // Update the message with final content and mark as not streaming
          state.messages[messageIndex] = {
            ...state.messages[messageIndex],
            message:
              typeof finalMessage === "string" ? finalMessage : finalMessage,
            isStreaming: false,
            audioChunks:
              audioChunks || state.messages[messageIndex].audioChunks || [],
          };
        }

        // Clean up streaming state
        delete state.streamingMessages[streamingId];
      } else {
        // Update streaming state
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

    // Voice-specific actions
    addTranscript: (state, action) => {
      const { messageIndex, transcript } = action.payload;
      if (state.messages[messageIndex]) {
        state.messages[messageIndex].transcript = transcript;
      }
    },

    addAudioChunks: (state, action) => {
      const { messageIndex, audioChunks } = action.payload;
      if (state.messages[messageIndex]) {
        state.messages[messageIndex].audioChunks = [
          ...state.messages[messageIndex].audioChunks,
          audioChunks || [],
        ];
      }
    },

    updateConnectionStatus: (state, action) => {
      state.isConnected = action.payload;
    },

    addErrorMessage: (state, action) => {
      state.messages.push({
        sender: "system",
        message: {
          response: `Error: ${action.payload.error}`,
          discussion_focus: "error",
        },
        timestamp: Date.now(),
        isError: true,
      });
    },

    clearExistingAudioChunks: (state, action) => {
      const { messageIndex } = action.payload;
      if (messageIndex) {
        const existingIndex = state.messages.findIndex(
          (msg) => msg.streamingId === messageIndex
        );

        if (existingIndex !== -1) {
          // Update existing message with new payload properties
          state.messages[existingIndex].audioChunks = [];
          return;
        } else {
          console.log("Not exists Index");
          return;
        }
      }
    },

    // FIXED: Update streaming transcript for user messages
    updateStreamingTranscript: (state, action) => {
      const { streamingId, transcript, isStreaming } = action.payload;

      if (streamingId) {
        const messageIndex = state.messages.findIndex(
          (msg) => msg.streamingId === streamingId
        );

        if (messageIndex !== -1) {
          // FIXED: Append transcript content for real-time display
          const currentTranscript =
            state.messages[messageIndex].transcript || "notfound";
          state.messages[messageIndex].transcript = transcript;
          state.messages[messageIndex].message = currentTranscript;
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
  addTranscript,
  addAudioChunks,
  updateConnectionStatus,
  addErrorMessage,
  updateStreamingTranscript,
  clearExistingAudioChunks,
} = chatHistorySlice.actions;

export default chatHistorySlice.reducer;
