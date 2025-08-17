import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
const apiBaseUrl = "http://127.0.0.1:8000";

const baseQuery = fetchBaseQuery({
  baseUrl: apiBaseUrl,
});

export const apiSlice = createApi({
  baseQuery,
  tagTypes: ["chat", "architecture"],
  endpoints: (builder) => ({}),
});
