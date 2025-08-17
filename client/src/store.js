import { configureStore } from "@reduxjs/toolkit";
import chatHistoryReducer from "./slices/chatHistorySlice";
import chatInputReducer from "./slices/chatInputSlice";
import { apiSlice } from "./slices/apiSlice";

const store = configureStore({
  reducer: {
    chatHistory: chatHistoryReducer,
    chatInput: chatInputReducer,
    [apiSlice.reducerPath]: apiSlice.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(apiSlice.middleware),
  devTools: true,
});

export default store;
