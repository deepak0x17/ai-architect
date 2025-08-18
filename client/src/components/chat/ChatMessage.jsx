// src/components/chat/ChatMessage.jsx
import React, { useEffect, useRef } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import { Volume2, VolumeX, CheckCircle, User, Bot, Mic } from "lucide-react";
import { Card } from "../ui/Card";
import { Badge } from "../ui/Badge";
import Button from "../ui/Button";

const ChatMessage = ({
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
  timestamp,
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
      <div className="flex justify-end mb-4 animate-slide-in-right">
        <div className="flex items-end space-x-3 max-w-[80%]">
          <div className="flex flex-col">
            {/* User message bubble */}
            <Card className="bg-gradient-to-br from-primary to-secondary text-white p-4 rounded-2xl rounded-br-md shadow-lg border-0 relative">
              {/* Streaming indicator for user messages */}
              {isStreaming && (
                <div className="absolute -top-1 -left-1 w-3 h-3 bg-accent rounded-full animate-pulse shadow-lg" />
              )}

              <div className="text-sm leading-relaxed font-medium">
                {displayContent}
              </div>

              {/* Cursor for streaming user input */}
              {isStreaming && (
                <span className="inline-block w-0.5 h-4 bg-white animate-pulse ml-1" />
              )}
            </Card>

            {/* Timestamp */}
            {timestamp && !isStreaming && (
              <div className="text-xs text-textMuted mt-1 text-right">
                {new Date(timestamp).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </div>
            )}
          </div>

          {/* User avatar */}
          <div className="flex-shrink-0 w-8 h-8 bg-gradient-to-br from-accent to-secondary rounded-full flex items-center justify-center shadow-md">
            <User className="w-4 h-4 text-white" />
          </div>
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
      <div className="flex justify-start mb-4 animate-slide-up">
        <div className="flex items-start space-x-3 max-w-[85%]">
          {/* Bot avatar */}
          <div className="flex-shrink-0 w-8 h-8 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center shadow-md">
            <Bot className="w-4 h-4 text-white" />
          </div>

          <div className="flex flex-col flex-1">
            {/* Main Response */}
            <Card className="bg-surface p-5 rounded-2xl rounded-bl-md shadow-lg hover:shadow-xl transition-all duration-300 relative border-border/50">
              {/* Streaming indicator only when actually streaming */}
              {isStreaming && (
                <div className="absolute -top-1 -right-1 w-3 h-3 bg-gradient-to-r from-accent to-secondary rounded-full animate-pulse shadow-lg" />
              )}

              <div className="prose-custom prose prose-sm max-w-none">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  rehypePlugins={[rehypeHighlight]}
                >
                  {typeof contentToShow === "string"
                    ? contentToShow
                    : JSON.stringify(contentToShow)}
                </ReactMarkdown>
              </div>

              {/* Cursor for streaming only when actually streaming */}
              {isStreaming && streamingContent && (
                <span className="inline-block w-0.5 h-4 bg-accent animate-pulse ml-1" />
              )}
            </Card>

            {/* Audio Controls */}
            {!isStreaming && audioChunks && audioChunks.length > 0 && (
              <div className="mt-3 flex items-center space-x-3">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    if (isPlayingAudio) {
                      onStopAudio();
                    } else {
                      onPlayAudio(audioChunks);
                    }
                  }}
                  icon={isPlayingAudio ? VolumeX : Volume2}
                  className="shadow-sm hover:shadow-md"
                >
                  {isPlayingAudio ? "Stop" : "Play"}
                </Button>

                {/* Audio visualizer when playing */}
                {isPlayingAudio && (
                  <div className="flex items-center space-x-1">
                    <div className="flex space-x-0.5">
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
                    <Badge variant="success" className="text-xs">
                      Playing
                    </Badge>
                  </div>
                )}
              </div>
            )}

            {/* Streaming audio indicator */}
            {isStreaming && isStreamingAudio && (
              <div className="mt-3 flex items-center space-x-3">
                <div className="flex items-center space-x-2">
                  <Mic className="w-4 h-4 text-accent animate-pulse" />
                  <div className="flex space-x-0.5">
                    {[...Array(4)].map((_, i) => (
                      <div
                        key={i}
                        className="w-1 h-3 bg-accent rounded-full animate-pulse"
                        style={{ animationDelay: `${i * 0.1}s` }}
                      />
                    ))}
                  </div>
                  <Badge variant="primary" className="text-xs">
                    Streaming audio...
                  </Badge>
                </div>
              </div>
            )}

            {/* Requirements Complete Notice */}
            {!isStreaming && messageContent.final_architecture && (
              <Card className="bg-gradient-to-r from-accent/10 to-secondary/10 border-accent/30 mt-4 p-4 hover:shadow-md transition-all duration-300">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-accent/20 rounded-full">
                    <CheckCircle className="w-5 h-5 text-accent" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-accent text-sm">
                      Requirements Analysis Complete!
                    </h4>
                    <p className="text-xs text-textMuted mt-1">
                      You can now generate the architecture diagram.
                    </p>
                  </div>
                </div>
              </Card>
            )}

            {/* Timestamp */}
            {timestamp && !isStreaming && (
              <div className="text-xs text-textMuted mt-2">
                {new Date(timestamp).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        </div>
      </div>
    );
  };

  return sender === "user" ? renderUserMessage() : renderBotMessage();
};

export default ChatMessage;
