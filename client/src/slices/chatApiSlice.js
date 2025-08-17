import { apiSlice } from "./apiSlice";

export const chatApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    sendMessage: builder.mutation({
      query: ({ message, prevChatId }) => ({
        url: "/chat/send",
        method: "POST",
        body: { user_message: message, prev_res_id: prevChatId },
      }),
      invalidatesTags: ["chat"],
    }),
  }),
});
export const { useSendMessageMutation } = chatApiSlice;
