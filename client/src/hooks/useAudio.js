// frontend/src/hooks/useAudio.js - PCM Real-time Streaming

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

  // PCM Streaming refs
  const streamingAudioContextRef = useRef(null);
  const streamingGainNodeRef = useRef(null);
  const currentSessionRef = useRef(null);

  // PCM Buffer management
  const pcmBufferRef = useRef([]); // Raw PCM chunks
  const playbackScheduleRef = useRef({ nextStartTime: 0, isPlaying: false });
  const bufferSizeRef = useRef(0); // Track total buffered samples

  // PCM Configuration
  const PCM_SAMPLE_RATE = 24000; // 24kHz
  const PCM_CHANNELS = 1; // Mono
  const PCM_BIT_DEPTH = 16; // 16-bit
  const MIN_BUFFER_SIZE = PCM_SAMPLE_RATE * 0.3; // 300ms of audio before starting
  const CHUNK_DURATION = 0.1; // 100ms chunks for smooth playback

  // Track active sources
  const activeAudioSourcesRef = useRef(new Set());
  const activeHTMLAudioRef = useRef(null);

  const audioQueueRef = useRef([]);
  const isPlayingRef = useRef(false);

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

  const playAudioSentence = useCallback((base64Wav) => {
    console.log("Inside use audio to play sentence");
    const byteArray = Uint8Array.from(atob(base64Wav), (c) => c.charCodeAt(0));
    const blob = new Blob([byteArray], { type: "audio/wav" });
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);

    audio.onended = () => {
      URL.revokeObjectURL(url);
      isPlayingRef.current = false;
      if (audioQueueRef.current.length > 0) {
        const next = audioQueueRef.current.shift();
        playAudioSentence(next);
      }
    };

    if (isPlayingRef.current) {
      audioQueueRef.current.push(base64Wav);
    } else {
      isPlayingRef.current = true;
      audio.play();
    }
  }, []);
  // Diagnostic PCM decoder
  const base64ToFloat32Array = useCallback((base64Data) => {
    try {
      const binaryString = atob(base64Data);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      const dv = new DataView(bytes.buffer);

      const interpretations = [];

      // Helper to analyze an array
      const analyze = (arr, label) => {
        let min = Infinity,
          max = -Infinity,
          sum = 0;
        for (let v of arr) {
          min = Math.min(min, v);
          max = Math.max(max, v);
          sum += v;
        }
        const mean = sum / arr.length;
        const rms = Math.sqrt(arr.reduce((s, v) => s + v * v, 0) / arr.length);
        interpretations.push({ label, min, max, mean, rms });
      };

      // 16-bit little endian
      const int16LE = new Float32Array(bytes.length / 2);
      for (let i = 0; i < int16LE.length; i++) {
        int16LE[i] = dv.getInt16(i * 2, true) / 32768;
      }
      analyze(int16LE, "int16 LE");

      for (let i = 0; i < int16LE.length; i++) {
        if (int16LE[i] > 0.95) int16LE[i] = 0.95;
        if (int16LE[i] < -0.95) int16LE[i] = -0.95;
      }

      const targetRms = 0.1; // ~ -20dBFS target loudness
      let sumSq = 0;
      for (let v of int16LE) sumSq += v * v;
      const rms = Math.sqrt(sumSq / int16LE.length);
      if (rms > 0.0001) {
        const gain = targetRms / rms;
        for (let i = 0; i < int16LE.length; i++) {
          int16LE[i] *= gain;
        }
      }

      // 16-bit big endian
      const int16BE = new Float32Array(bytes.length / 2);
      for (let i = 0; i < int16BE.length; i++) {
        int16BE[i] = dv.getInt16(i * 2, false) / 32768;
      }
      analyze(int16BE, "int16 BE");

      // 32-bit float little endian
      if (bytes.length % 4 === 0) {
        const float32LE = new Float32Array(bytes.length / 4);
        for (let i = 0; i < float32LE.length; i++) {
          float32LE[i] = dv.getFloat32(i * 4, true);
        }
        analyze(float32LE, "float32 LE");
      }

      // 32-bit float big endian
      if (bytes.length % 4 === 0) {
        const float32BE = new Float32Array(bytes.length / 4);
        for (let i = 0; i < float32BE.length; i++) {
          float32BE[i] = dv.getFloat32(i * 4, false);
        }
        analyze(float32BE, "float32 BE");
      }

      console.table(interpretations);

      // For now, keep using int16LE as default
      return int16LE;
    } catch (err) {
      console.error("❌ PCM decode error:", err);
      return null;
    }
  }, []);

  // Create and schedule audio buffer for playback
  const scheduleAudioBuffer = useCallback((samples, startTime) => {
    try {
      if (!streamingAudioContextRef.current || samples.length === 0) return;

      const currentTime = streamingAudioContextRef.current.currentTime;
      const actualDelay = startTime - currentTime;

      console.log("⏰ Scheduling audio buffer:", {
        sampleCount: samples.length,
        durationMs: ((samples.length / PCM_SAMPLE_RATE) * 1000).toFixed(1),
        currentTime: currentTime.toFixed(3),
        startTime: startTime.toFixed(3),
        delayMs: (actualDelay * 1000).toFixed(1),
        contextState: streamingAudioContextRef.current.state,
      });

      // Create audio buffer
      const audioBuffer = streamingAudioContextRef.current.createBuffer(
        PCM_CHANNELS,
        samples.length,
        PCM_SAMPLE_RATE
      );

      audioBuffer.getChannelData(0).set(samples);

      const source = streamingAudioContextRef.current.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(streamingGainNodeRef.current);

      activeAudioSourcesRef.current.add(source);

      source.onended = () => {
        console.log("🔚 Audio buffer finished playing");
        activeAudioSourcesRef.current.delete(source);
      };

      source.start(startTime);

      return audioBuffer.duration;
    } catch (error) {
      console.error("❌ Error scheduling audio buffer:", error);
      return 0;
    }
  }, []);
  // Process buffered PCM chunks
  const processAudioBuffer = useCallback(() => {
    if (!currentSessionRef.current || pcmBufferRef.current.length === 0) return;

    const schedule = playbackScheduleRef.current;
    const currentTime = streamingAudioContextRef.current.currentTime;

    // Collect everything in buffer for smoother scheduling
    const chunksToProcess = [];
    let totalSamples = 0;
    while (pcmBufferRef.current.length > 0) {
      const chunk = pcmBufferRef.current.shift();
      chunksToProcess.push(chunk);
      totalSamples += chunk.length;
      bufferSizeRef.current -= chunk.length;
    }

    if (chunksToProcess.length === 0) return;

    // Merge into single buffer
    const mergedSamples = new Float32Array(totalSamples);
    let offset = 0;
    for (const chunk of chunksToProcess) {
      mergedSamples.set(chunk, offset);
      offset += chunk.length;
    }

    // Decide start time
    let startTime;
    if (!schedule.isPlaying) {
      // First start → give jitter buffer room
      startTime = currentTime + 0.5; // 500ms warmup
      schedule.isPlaying = true;
    } else {
      // Chain strictly after last scheduled buffer
      startTime = schedule.nextStartTime;
      if (startTime < currentTime + 0.05) {
        // Catch up if drifted
        startTime = currentTime + 0.05;
      }
    }

    // Schedule the audio buffer
    const duration = scheduleAudioBuffer(mergedSamples, startTime);
    if (duration > 0) {
      schedule.nextStartTime = startTime + duration;
    }

    // Keep processing as long as there’s data
    if (pcmBufferRef.current.length > 0) {
      setTimeout(processAudioBuffer, 50);
    }
  }, [scheduleAudioBuffer]);

  // Start recording (unchanged)
  const startRecording = useCallback(async () => {
    console.log("🎤 START RECORDING");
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

      audioContextRef.current = new window.AudioContext();
      const source = audioContextRef.current.createMediaStreamSource(stream);
      analyserRef.current = audioContextRef.current.createAnalyser();
      source.connect(analyserRef.current);
      analyserRef.current.fftSize = 256;

      const dataArray = new Uint8Array(analyserRef.current.frequencyBinCount);

      const updateAudioLevel = () => {
        if (
          !analyserRef.current ||
          !mediaRecorderRef.current ||
          !mediaRecorderRef.current.state
        ) {
          console.log("Not updating audio level", {
            analyserReff: analyserRef.current,
            mediaRecorderd: mediaRecorderRef.current,
          });
          return;
        }

        analyserRef.current.getByteFrequencyData(dataArray);
        const average =
          dataArray.reduce((sum, value) => sum + value, 0) / dataArray.length;
        setAudioLevel((average / 255) * 100);
        console.log("Updating it", audioLevel);

        if (
          mediaRecorderRef.current &&
          mediaRecorderRef.current.state === "recording"
        ) {
          animationFrameRef.current = requestAnimationFrame(updateAudioLevel);
        }
      };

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

      mediaRecorder.onstart = () => {
        console.log("🔴 Recording started");
        setIsRecording(true);
        setError(null);
      };

      mediaRecorder.onstop = () => {
        console.log("⏹️ Recording stopped");
        setIsRecording(false);
        setAudioLevel(0);
      };

      mediaRecorder.onerror = (event) => {
        console.error("💥 Recording error:", event.error);
        setError("Recording error occurred");
        setIsRecording(false);
      };

      mediaRecorder.start(100);
      updateAudioLevel();
    } catch (err) {
      console.error("💥 START RECORDING ERROR:", err);
      setError("Could not access microphone");
      setIsRecording(false);
    }
  }, [isRecording]);

  // Stop recording (unchanged)
  const stopRecording = useCallback(() => {
    console.log("🛑 stopRecording CALLED");

    return new Promise((resolve) => {
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state === "recording"
      ) {
        mediaRecorderRef.current.onstop = async () => {
          try {
            const audioBlob = new Blob(audioChunksRef.current, {
              type: "audio/webm",
            });

            const reader = new FileReader();
            reader.onloadend = () => {
              const base64Audio = reader.result.split(",")[1];
              resolve(base64Audio);
            };
            reader.onerror = () => resolve(null);
            reader.readAsDataURL(audioBlob);
          } catch (error) {
            console.error("Error processing audio:", error);
            resolve(null);
          }

          // Cleanup
          if (streamRef.current) {
            streamRef.current.getTracks().forEach((track) => track.stop());
            streamRef.current = null;
          }
          if (
            audioContextRef.current &&
            audioContextRef.current.state !== "closed"
          ) {
            audioContextRef.current.close();
            audioContextRef.current = null;
          }
          if (animationFrameRef.current) {
            cancelAnimationFrame(animationFrameRef.current);
            animationFrameRef.current = null;
          }

          mediaRecorderRef.current = null;
          analyserRef.current = null;
          audioChunksRef.current = [];
          setIsRecording(false);
        };

        mediaRecorderRef.current.stop();
      } else {
        setIsRecording(false);
        resolve(null);
      }
    });
  }, []);

  // Stop all audio
  const stopAllAudio = useCallback(() => {
    console.log("🔇 Stopping all audio");

    currentSessionRef.current = null;

    // Clear PCM buffer
    pcmBufferRef.current = [];
    bufferSizeRef.current = 0;
    playbackScheduleRef.current = { nextStartTime: 0, isPlaying: false };

    // Stop all active sources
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

    // Stop HTML Audio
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

    setIsStreamingAudio(false);
    setIsPlaying(false);
    setError(null);
  }, []);

  // Start streaming audio session
  const startStreamingAudio = useCallback(
    (sessionId) => {
      try {
        console.log("🎵 Starting PCM streaming audio session:", {
          sessionId: sessionId.substring(0, 10),
          audioContextState: streamingAudioContextRef.current?.state,
          currentTime: streamingAudioContextRef.current?.currentTime,
        });

        stopAllAudio();

        // Check audio context state
        if (streamingAudioContextRef.current?.state === "suspended") {
          console.log("⏯️ Resuming suspended audio context");
          streamingAudioContextRef.current.resume();
        }

        currentSessionRef.current = sessionId;
        pcmBufferRef.current = [];
        bufferSizeRef.current = 0;
        playbackScheduleRef.current = { nextStartTime: 0, isPlaying: false };

        setIsStreamingAudio(true);
        setIsPlaying(true);
      } catch (err) {
        console.error("❌ Error starting streaming audio:", err);
        setError("Error starting audio playback");
      }
    },
    [stopAllAudio]
  );

  // Add PCM audio chunk
  const addAudioChunk = useCallback(
    (base64AudioChunk, chunkIndex, sessionId, isFirstChunk = false) => {
      try {
        console.log("📥 Processing audio chunk:", {
          chunkIndex,
          sessionId: sessionId.substring(0, 10),
          isFirstChunk,
          base64Length: base64AudioChunk.length,
          currentBufferSize: bufferSizeRef.current,
          totalChunksInBuffer: pcmBufferRef.current.length,
        });

        if (currentSessionRef.current !== sessionId) {
          console.log("❌ Session mismatch, ignoring chunk");
          return;
        }

        const samples = base64ToFloat32Array(base64AudioChunk);
        if (!samples) {
          console.warn("❌ Failed to convert audio chunk, skipping");
          return;
        }

        // Add to buffer
        pcmBufferRef.current.push(samples);
        bufferSizeRef.current += samples.length;

        console.log("📊 Buffer status:", {
          bufferSizeInSamples: bufferSizeRef.current,
          bufferDurationMs: (
            (bufferSizeRef.current / PCM_SAMPLE_RATE) *
            1000
          ).toFixed(1),
          chunksInBuffer: pcmBufferRef.current.length,
          minBufferNeeded: MIN_BUFFER_SIZE,
          shouldStartPlayback: bufferSizeRef.current >= MIN_BUFFER_SIZE,
        });

        // Start processing if we have enough buffer
        if (
          bufferSizeRef.current >= MIN_BUFFER_SIZE ||
          (!playbackScheduleRef.current.isPlaying &&
            pcmBufferRef.current.length >= 2)
        ) {
          console.log("🎵 Starting audio processing");
          processAudioBuffer();
        }
      } catch (err) {
        console.error("❌ Error processing audio chunk:", err);
      }
    },
    [base64ToFloat32Array, processAudioBuffer]
  );

  // Complete streaming audio
  const completeStreamingAudio = useCallback(
    (sessionId) => {
      console.log("🏁 Completing PCM streaming audio session:", sessionId);

      if (currentSessionRef.current !== sessionId) return;

      // Process any remaining chunks
      if (pcmBufferRef.current.length > 0) {
        processAudioBuffer();
      }

      // Set timeout to clean up after audio finishes
      setTimeout(() => {
        if (currentSessionRef.current === sessionId) {
          setIsStreamingAudio(false);
          if (activeAudioSourcesRef.current.size === 0) {
            setIsPlaying(false);
          }
        }
      }, 1000);
    },
    [processAudioBuffer]
  );

  // Play complete audio (for replay)
  const playAudio = useCallback(
    (audioChunks) => {
      try {
        if (isPlaying) stopAllAudio();

        // For replay, assume these are still base64 PCM chunks
        const allSamples = [];

        for (const base64Chunk of audioChunks) {
          const samples = base64ToFloat32Array(base64Chunk);
          if (samples) {
            allSamples.push(...samples);
          }
        }

        if (allSamples.length === 0) {
          console.warn("No valid audio data to play");
          return;
        }

        // Create single audio buffer and play
        const audioBuffer = streamingAudioContextRef.current.createBuffer(
          PCM_CHANNELS,
          allSamples.length,
          PCM_SAMPLE_RATE
        );

        audioBuffer.getChannelData(0).set(allSamples);

        const source = streamingAudioContextRef.current.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(streamingGainNodeRef.current);

        activeAudioSourcesRef.current.add(source);

        source.onended = () => {
          activeAudioSourcesRef.current.delete(source);
          setIsPlaying(false);
        };

        source.start();
        setIsPlaying(true);
      } catch (err) {
        console.error("Error playing complete audio:", err);
        setError("Error playing audio");
      }
    },
    [stopAllAudio, base64ToFloat32Array]
  );

  return {
    isRecording,
    isPlaying,
    isStreamingAudio,
    audioLevel,
    error,
    startRecording,
    stopRecording,
    playAudio,
    stopAudio: stopAllAudio,
    startStreamingAudio,
    addAudioChunk,
    completeStreamingAudio,
    stopStreamingAudio: stopAllAudio,
    playAudioSentence,
  };
};

export default useAudio;
