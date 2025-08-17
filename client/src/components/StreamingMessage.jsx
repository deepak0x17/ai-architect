import React, { useState, useEffect, useRef } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import { Volume2, VolumeX, CheckCircle, Square } from "lucide-react";

const StreamingMessage = ({
  sender,
  message,
  streamingContent = "",
  isStreaming = false,
  audioChunks = [],
  isPlayingAudio = false,
  isStreamingAudio = false,
  onPlayAudio,
  onStopAudio,
  transcript = "",
}) => {
  const messagesEndRef = useRef(null);

  // Auto-scroll to bottom during streaming
  useEffect(() => {
    if (isStreaming) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [streamingContent, isStreaming]);

  const renderUserMessage = () => {
    // For user messages, show the final message or streaming transcript
    const displayContent = isStreaming
      ? transcript || "Speaking..." // Show real-time transcript while streaming
      : typeof message === "string"
      ? message
      : message?.text || transcript || "";

    return (
      <div className="flex justify-end px-4 mt-4">
        <div className="bg-gradient-to-br from-slate-700 to-slate-800 dark:from-slate-600 dark:to-slate-700 text-white p-4 rounded-2xl max-w-[75%] text-right relative shadow-lg border border-slate-600/20">
          {/* Streaming indicator for user messages */}
          {isStreaming && (
            <div className="absolute -top-1 -left-1 w-3 h-3 bg-emerald-400 rounded-full animate-pulse shadow-lg" />
          )}

          <div className="text-sm leading-relaxed font-medium">
            {displayContent}
          </div>

          {/* Cursor for streaming user input */}
          {isStreaming && (
            <span className="inline-block w-0.5 h-4 bg-white animate-pulse ml-1" />
          )}
        </div>
      </div>
    );
  };

  const renderBotMessage = () => {
    const messageContent =
      typeof message === "object" ? message : { response: message };

    // Show streaming content while streaming, final message when complete
    const contentToShow = isStreaming
      ? streamingContent
      : messageContent.response || messageContent || "";

    return (
      <div className="max-w-[85%]">
        <div className="flex flex-col justify-start ml-4 mt-3">
          {/* Main Response */}
          <div className="bg-gradient-to-br from-white to-slate-50 dark:from-slate-800 dark:to-slate-900 text-slate-800 dark:text-slate-200 p-5 rounded-2xl relative shadow-lg border border-slate-200/50 dark:border-slate-700/50 backdrop-blur-sm">
            {/* Streaming indicator only when actually streaming */}
            {isStreaming && (
              <div className="absolute -top-1 -right-1 w-3 h-3 bg-gradient-to-r from-blue-400 to-purple-500 rounded-full animate-pulse shadow-lg" />
            )}

            <div className="prose prose-slate dark:prose-invert max-w-none text-sm leading-relaxed">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                rehypePlugins={[rehypeHighlight]}
              >
                {contentToShow || ""}
              </ReactMarkdown>
            </div>

            {/* Cursor for streaming only when actually streaming */}
            {isStreaming && streamingContent && (
              <span className="inline-block w-0.5 h-4 bg-slate-600 dark:bg-slate-300 animate-pulse ml-1" />
            )}
          </div>

          {/* Minimal Audio Controls */}
          {!isStreaming && audioChunks && audioChunks.length > 0 && (
            <div className="mt-2 flex items-center space-x-2">
              <button
                onClick={() => {
                  if (isPlayingAudio) {
                    onStopAudio();
                  } else {
                    onPlayAudio(audioChunks);
                  }
                }}
                className="flex items-center space-x-2 px-3 py-1.5 bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 rounded-full transition-colors text-sm shadow-sm"
              >
                {isPlayingAudio ? (
                  <>
                    <VolumeX className="w-3.5 h-3.5 text-red-600 dark:text-red-400" />
                    <span className="text-red-700 dark:text-red-300 font-medium">
                      Stop
                    </span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
                    <span className="text-slate-700 dark:text-slate-200 font-medium">
                      Play
                    </span>
                  </>
                )}
              </button>

              {/* Simple audio indicator when playing */}
              {isPlayingAudio && (
                <div className="flex items-center space-x-1">
                  <div className="flex space-x-0.5">
                    <div className="w-1 h-3 bg-green-400 rounded-full animate-pulse"></div>
                    <div
                      className="w-1 h-4 bg-green-400 rounded-full animate-pulse"
                      style={{ animationDelay: "0.1s" }}
                    ></div>
                    <div
                      className="w-1 h-2 bg-green-400 rounded-full animate-pulse"
                      style={{ animationDelay: "0.2s" }}
                    ></div>
                    <div
                      className="w-1 h-5 bg-green-400 rounded-full animate-pulse"
                      style={{ animationDelay: "0.3s" }}
                    ></div>
                  </div>
                  <span className="text-xs text-green-600 dark:text-green-400 font-medium">
                    Playing
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Streaming audio indicator - Show when currently streaming audio */}
          {isStreaming && isStreamingAudio && (
            <div className="mt-2 flex items-center space-x-2 text-xs text-blue-600 dark:text-blue-400">
              <div className="flex space-x-0.5">
                <div className="w-1 h-2 bg-blue-400 rounded-full animate-pulse"></div>
                <div
                  className="w-1 h-3 bg-blue-400 rounded-full animate-pulse"
                  style={{ animationDelay: "0.1s" }}
                ></div>
                <div
                  className="w-1 h-2 bg-blue-400 rounded-full animate-pulse"
                  style={{ animationDelay: "0.2s" }}
                ></div>
                <div
                  className="w-1 h-4 bg-blue-400 rounded-full animate-pulse"
                  style={{ animationDelay: "0.3s" }}
                ></div>
              </div>
              <span className="font-medium">Streaming audio...</span>
            </div>
          )}

          {/* Final Architecture Notice - only for completed messages */}
          {!isStreaming && messageContent.final_architecture && (
            <div className="bg-gradient-to-r from-emerald-50 to-emerald-100 dark:from-emerald-900/20 dark:to-emerald-900/30 border border-emerald-200 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200 p-4 rounded-2xl mt-4 shadow-lg backdrop-blur-sm">
              <div className="flex items-center space-x-3">
                <CheckCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <div>
                  <span className="font-bold text-sm block">
                    Requirements Analysis Complete!
                  </span>
                  <p className="text-xs mt-1 text-emerald-700 dark:text-emerald-300">
                    You can now generate the architecture diagram.
                  </p>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>
    );
  };

  return sender === "user" ? renderUserMessage() : renderBotMessage();
};

export default StreamingMessage;
