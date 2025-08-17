// frontend/src/hooks/useAudio.js

import { useState, useRef, useCallback, useEffect } from "react";

const useAudio = () => {
  const [isRecording, setIsRecording] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioLevel, setAudioLevel] = useState(0);
  const [error, setError] = useState(null);
  const [isStreamingAudio, setIsStreamingAudio] = useState(false);

  // Recording refs
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const streamRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const animationFrameRef = useRef(null);

  // Streaming audio refs
  const streamingAudioContextRef = useRef(null);
  const streamingGainNodeRef = useRef(null);
  const streamingSourceRef = useRef(null);
  const audioBufferQueueRef = useRef([]);
  const isPlayingStreamRef = useRef(false);
  const currentSessionRef = useRef(null);

  // Track all active audio sources for proper cleanup
  const activeAudioSourcesRef = useRef(new Set());
  const activeHTMLAudioRef = useRef(null);

  // Initialize streaming audio context
  useEffect(() => {
    try {
      streamingAudioContextRef.current = new (window.AudioContext ||
        window.webkitAudioContext)();
      streamingGainNodeRef.current =
        streamingAudioContextRef.current.createGain();
      streamingGainNodeRef.current.connect(
        streamingAudioContextRef.current.destination
      );
    } catch (err) {
      console.error("Error initializing streaming audio context:", err);
    }

    return () => {
      if (streamingAudioContextRef.current) {
        streamingAudioContextRef.current.close();
      }
    };
  }, []);

  // Start recording audio
  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 44100,
          channelCount: 1,
        },
      });

      streamRef.current = stream;

      // Set up audio visualization
      audioContextRef.current = new (window.AudioContext ||
        window.webkitAudioContext)();
      analyserRef.current = audioContextRef.current.createAnalyser();
      const source = audioContextRef.current.createMediaStreamSource(stream);
      source.connect(analyserRef.current);

      analyserRef.current.fftSize = 256;
      const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);

      const updateAudioLevel = () => {
        if (!analyserRef.current) return;

        analyserRef.current.getByteFrequencyData(dataArray);
        const average =
          dataArray.reduce((sum, value) => sum + value, 0) / dataArray.length;
        setAudioLevel((average / 255) * 100);

        if (isRecording) {
          animationFrameRef.current = requestAnimationFrame(updateAudioLevel);
        }
      };

      // Set up MediaRecorder with optimized settings
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: "audio/webm;codecs=opus",
        audioBitsPerSecond: 128000,
      });

      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.start(100);
      setIsRecording(true);
      setError(null);

      updateAudioLevel();
    } catch (err) {
      console.error("Error starting recording:", err);
      setError("Could not access microphone");
    }
  }, [isRecording]);

  // Stop recording and return audio data
  const stopRecording = useCallback(() => {
    return new Promise((resolve) => {
      if (mediaRecorderRef.current && isRecording) {
        mediaRecorderRef.current.onstop = async () => {
          const audioBlob = new Blob(audioChunksRef.current, {
            type: "audio/webm",
          });

          // Convert to base64
          const reader = new FileReader();
          reader.onloadend = () => {
            const base64Audio = reader.result.split(",")[1];
            resolve(base64Audio);
          };
          reader.readAsDataURL(audioBlob);

          // Cleanup
          if (streamRef.current) {
            streamRef.current.getTracks().forEach((track) => track.stop());
          }
          if (audioContextRef.current) {
            audioContextRef.current.close();
          }
          if (animationFrameRef.current) {
            cancelAnimationFrame(animationFrameRef.current);
          }

          setIsRecording(false);
          setAudioLevel(0);
        };

        mediaRecorderRef.current.stop();
      } else {
        resolve(null);
      }
    });
  }, [isRecording]);

  // Enhanced stop all audio function
  const stopAllAudio = useCallback(() => {
    console.log("Stopping all audio playback");

    // Stop streaming audio
    isPlayingStreamRef.current = false;
    currentSessionRef.current = null;
    audioBufferQueueRef.current = [];

    // Stop all active Web Audio API sources
    activeAudioSourcesRef.current.forEach((source) => {
      try {
        if (source && typeof source.stop === "function") {
          source.stop();
        }
      } catch (err) {
        console.warn("Error stopping audio source:", err);
      }
    });
    activeAudioSourcesRef.current.clear();

    // Stop streaming source if exists
    if (streamingSourceRef.current) {
      try {
        streamingSourceRef.current.stop();
      } catch (err) {
        console.warn("Error stopping streaming source:", err);
      }
      streamingSourceRef.current = null;
    }

    // Stop HTML Audio element if exists
    if (activeHTMLAudioRef.current) {
      try {
        activeHTMLAudioRef.current.pause();
        activeHTMLAudioRef.current.currentTime = 0;
        if (activeHTMLAudioRef.current.src) {
          URL.revokeObjectURL(activeHTMLAudioRef.current.src);
        }
      } catch (err) {
        console.warn("Error stopping HTML audio:", err);
      }
      activeHTMLAudioRef.current = null;
    }

    // Reset all audio-related state
    setIsStreamingAudio(false);
    setIsPlaying(false);
    setError(null);

    console.log("All audio stopped successfully");
  }, []);

  // Start streaming audio session
  const startStreamingAudio = useCallback(
    (sessionId) => {
      try {
        console.log("Starting streaming audio session:", sessionId);

        // Stop any existing audio first
        stopAllAudio();

        currentSessionRef.current = sessionId;
        audioBufferQueueRef.current = [];
        isPlayingStreamRef.current = true;
        setIsStreamingAudio(true);
        setIsPlaying(true);

        // Resume audio context if suspended
        if (streamingAudioContextRef.current?.state === "suspended") {
          streamingAudioContextRef.current.resume();
        }
      } catch (err) {
        console.error("Error starting streaming audio:", err);
        setError("Error starting audio playback");
      }
    },
    [stopAllAudio]
  );

  // Add audio chunk to streaming queue
  const MERGE_TARGET_DURATION = 1.5; // seconds of audio per merged chunk

  const addAudioChunk = useCallback(
    async (base64AudioChunk, chunkIndex, sessionId, isFirstChunk = false) => {
      try {
        if (currentSessionRef.current !== sessionId) return;
        if (!isPlayingStreamRef.current) return; // Check if we should still be playing

        const byteString = atob(base64AudioChunk);
        const uint8Array = new Uint8Array(byteString.length);
        for (let i = 0; i < byteString.length; i++) {
          uint8Array[i] = byteString.charCodeAt(i);
        }

        const audioBuffer =
          await streamingAudioContextRef.current.decodeAudioData(
            uint8Array.buffer
          );

        // Push to buffer queue
        audioBufferQueueRef.current.push(audioBuffer);

        // If we have enough total duration, merge and play
        let totalDuration = audioBufferQueueRef.current.reduce(
          (sum, buf) => sum + buf.duration,
          0
        );

        if (totalDuration >= MERGE_TARGET_DURATION) {
          // Merge all queued buffers into one
          const channels = Math.max(
            ...audioBufferQueueRef.current.map((buf) => buf.numberOfChannels)
          );
          const sampleRate = streamingAudioContextRef.current.sampleRate;
          const totalLength = audioBufferQueueRef.current.reduce(
            (sum, buf) => sum + buf.length,
            0
          );

          const mergedBuffer = streamingAudioContextRef.current.createBuffer(
            channels,
            totalLength,
            sampleRate
          );

          let offset = 0;
          for (const buf of audioBufferQueueRef.current) {
            for (let channel = 0; channel < channels; channel++) {
              mergedBuffer
                .getChannelData(channel)
                .set(buf.getChannelData(channel), offset);
            }
            offset += buf.length;
          }

          // Clear queue
          audioBufferQueueRef.current = [];

          // Only play if we're still supposed to be playing
          if (
            isPlayingStreamRef.current &&
            currentSessionRef.current === sessionId
          ) {
            const source =
              streamingAudioContextRef.current.createBufferSource();
            source.buffer = mergedBuffer;
            source.connect(streamingGainNodeRef.current);

            // Track this source for cleanup
            activeAudioSourcesRef.current.add(source);
            streamingSourceRef.current = source;

            source.onended = () => {
              activeAudioSourcesRef.current.delete(source);
              if (streamingSourceRef.current === source) {
                streamingSourceRef.current = null;
              }
            };

            source.start();
          }
        }
      } catch (err) {
        console.error("Error processing audio chunk:", err);
      }
    },
    []
  );

  // Complete streaming audio session
  const completeStreamingAudio = useCallback(
    (sessionId, allAudioChunks = []) => {
      console.log("Completing streaming audio session:", sessionId);

      if (currentSessionRef.current !== sessionId) {
        return;
      }

      // Mark session as complete
      setTimeout(() => {
        if (audioBufferQueueRef.current.length === 0) {
          setIsStreamingAudio(false);
          if (!isPlayingStreamRef.current) {
            setIsPlaying(false);
          }
        }
      }, 1000); // Give time for remaining chunks to play
    },
    []
  );

  // Play complete audio from multiple chunks (for replay functionality)
  const playAudio = useCallback(
    (audioChunks) => {
      try {
        // Stop any existing audio first
        if (isPlaying) stopAllAudio();
        const byteArrays = audioChunks.map((base64) => {
          const byteString = atob(base64);
          const arrayBuffer = new Uint8Array(byteString.length);
          for (let i = 0; i < byteString.length; i++) {
            arrayBuffer[i] = byteString.charCodeAt(i);
          }
          return arrayBuffer;
        });

        // Concatenate all arrays
        let totalLength = byteArrays.reduce((sum, arr) => sum + arr.length, 0);
        let mergedArray = new Uint8Array(totalLength);
        let offset = 0;
        byteArrays.forEach((arr) => {
          mergedArray.set(arr, offset);
          offset += arr.length;
        });

        // Create and play audio
        const audioBlob = new Blob([mergedArray], { type: "audio/wav" });
        const audioUrl = URL.createObjectURL(audioBlob);
        const audio = new Audio(audioUrl);

        // Track the HTML audio element
        activeHTMLAudioRef.current = audio;

        audio.onplay = () => setIsPlaying(true);
        audio.onended = () => {
          setIsPlaying(false);
          URL.revokeObjectURL(audioUrl);
          activeHTMLAudioRef.current = null;
        };
        audio.onpause = () => {
          setIsPlaying(false);
          activeHTMLAudioRef.current = null;
        };
        audio.onerror = (e) => {
          setIsPlaying(false);
          console.error("Audio playback error:", e);
          activeHTMLAudioRef.current = null;
        };

        audio.play().catch((err) => {
          console.error("Error playing audio:", err);
          setIsPlaying(false);
          activeHTMLAudioRef.current = null;
        });
      } catch (err) {
        console.error("Error playing audio:", err);
        setError("Error playing audio");
      }
    },
    [stopAllAudio, isPlaying]
  );

  // Stop streaming audio (legacy method name for compatibility)
  const stopStreamingAudio = useCallback(() => {
    stopAllAudio();
  }, [stopAllAudio]);

  // Stop all audio (main method)
  const stopAudio = useCallback(() => {
    stopAllAudio();
  }, [stopAllAudio]);

  return {
    isRecording,
    isPlaying,
    isStreamingAudio,
    audioLevel,
    error,
    startRecording,
    stopRecording,
    playAudio,
    stopAudio: stopAllAudio, // Use the enhanced stop function
    startStreamingAudio,
    addAudioChunk,
    completeStreamingAudio,
    stopStreamingAudio,
  };
};

export default useAudio;
