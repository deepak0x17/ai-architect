import { apiSlice } from "./apiSlice";

export const architectureApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    generateArchitecture: builder.mutation({
      query: ({ chat_analysis_res, user_request, prev_res_id }) => ({
        url: `/architecture/generate`,
        method: "POST",
        body: { chat_analysis_res, user_request, prev_res_id },
      }),
      invalidatesTags: ["architecture"],
    }),
  }),
});

export const { useGenerateArchitectureMutation } = architectureApiSlice;
