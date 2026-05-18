'use client';

import { useRef, useState, useCallback, useEffect } from 'react';
import { PatientData, patientToolDefinitions, executeTool, buildSystemPrompt } from './patientTools';

export type VoiceState = 'idle' | 'connecting' | 'listening' | 'thinking' | 'speaking' | 'error';

interface UseGeminiLiveOptions {
  patientData: PatientData | null;
  apiKey: string;
  onTranscript?: (text: string, isUser: boolean) => void;
  onStateChange?: (state: VoiceState) => void;
}

export function useGeminiLive({ patientData, apiKey, onTranscript, onStateChange }: UseGeminiLiveOptions) {
  const wsRef = useRef<WebSocket | null>(null);
  const playbackContextRef = useRef<AudioContext | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null); // mic capture context
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const workletNodeRef = useRef<AudioWorkletNode | null>(null);
  const scheduledUntilRef = useRef(0);      // Web Audio clock: when the last chunk ends
  const lastSourceRef = useRef<AudioBufferSourceNode | null>(null); // to detect end of all audio
  const sessionActiveRef = useRef(false);
  const modelTurnBufferRef = useRef<string>('');
  const isAgentSpeakingRef = useRef(false);

  const [voiceState, setVoiceState] = useState<VoiceState>('idle');
  const [isConnected, setIsConnected] = useState(false);
  const [activeTranscript, setActiveTranscript] = useState('');

  const updateState = useCallback((state: VoiceState) => {
    setVoiceState(state);
    onStateChange?.(state);
  }, [onStateChange]);

  // PCM16 to Float32 conversion
  function pcm16ToFloat32(buffer: ArrayBuffer): Float32Array {
    const int16 = new Int16Array(buffer);
    const float32 = new Float32Array(int16.length);
    for (let i = 0; i < int16.length; i++) {
      float32[i] = int16[i] / 32768.0;
    }
    return float32;
  }

  // Float32 to PCM16 conversion
  function float32ToPcm16(float32Array: Float32Array): ArrayBuffer {
    const buffer = new ArrayBuffer(float32Array.length * 2);
    const int16 = new Int16Array(buffer);
    for (let i = 0; i < float32Array.length; i++) {
      const s = Math.max(-1, Math.min(1, float32Array[i]));
      int16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
    }
    return buffer;
  }

  // Gapless scheduled audio playback — each chunk starts exactly when the previous ends.
  // Using source.start(scheduledUntil) avoids ALL inter-chunk gaps that cause clicks/screeching.
  const enqueueAudioChunk = useCallback((audioData: ArrayBuffer) => {
    const ctx = playbackContextRef.current;
    if (!ctx) return;

    isAgentSpeakingRef.current = true;

    const float32 = pcm16ToFloat32(audioData);
    const audioBuffer = ctx.createBuffer(1, float32.length, 24000);
    audioBuffer.getChannelData(0).set(float32);

    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(ctx.destination);

    // Schedule back-to-back: start at the end of the last chunk (or now+30ms for the first)
    const now = ctx.currentTime;
    const startAt = Math.max(now + 0.03, scheduledUntilRef.current);
    source.start(startAt);
    scheduledUntilRef.current = startAt + audioBuffer.duration;

    // Track the last source so we know when playback truly ends
    lastSourceRef.current = source;
    source.onended = () => {
      // Only go back to listening if this is still the last scheduled source
      if (lastSourceRef.current === source) {
        lastSourceRef.current = null;
        isAgentSpeakingRef.current = false;
        updateState('listening');
      }
    };

    updateState('speaking');
  }, [updateState]);

  const sendAudioChunk = useCallback((pcm16Data: ArrayBuffer) => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    if (isAgentSpeakingRef.current) return;

    const base64 = btoa(String.fromCharCode(...Array.from(new Uint8Array(pcm16Data))));
    wsRef.current.send(JSON.stringify({
      realtimeInput: {
        mediaChunks: [{
          mimeType: 'audio/pcm;rate=16000',
          data: base64
        }]
      }
    }));
  }, []);

  const handleFunctionCall = useCallback((toolCall: { name: string; args: Record<string, unknown>; id: string }) => {
    if (!patientData || !wsRef.current) return;
    
    const result = executeTool(toolCall.name, toolCall.args, patientData);
    
    wsRef.current.send(JSON.stringify({
      toolResponse: {
        functionResponses: [{
          id: toolCall.id,
          name: toolCall.name,
          response: { output: JSON.stringify(result) }
        }]
      }
    }));
  }, [patientData]);

  const connect = useCallback(async (historyContext?: string) => {
    if (!apiKey || !patientData) return;

    try {
      updateState('connecting');

      // Init playback AudioContext at 24kHz (for Gemini audio output)
      playbackContextRef.current = new AudioContext({ sampleRate: 24000 });

      // Build WebSocket URL for Gemini Live
      const model = 'models/gemini-2.5-flash-native-audio-latest';
      const wsUrl = `wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent?key=${apiKey}`;
      
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = async () => {
        // Send setup message
        let systemPrompt = buildSystemPrompt(patientData);
        
        if (historyContext) {
          systemPrompt += "\n\n--- PREVIOUS CONVERSATION HISTORY ---\n";
          systemPrompt += historyContext;
          systemPrompt += "\n-----------------------------------\n";
          systemPrompt += "Use the above history for context if the patient refers to things discussed previously.";
        }
        
        ws.send(JSON.stringify({
          setup: {
            model,
            generation_config: {
              response_modalities: ['AUDIO'],
              speech_config: {
                voice_config: {
                  prebuilt_voice_config: { voice_name: 'Kore' }
                }
              }
            },
            input_audio_transcription: {},
            output_audio_transcription: {},
            system_instruction: {
              parts: [{ text: systemPrompt }]
            },
            tools: [{
              function_declarations: patientToolDefinitions
            }]
          }
        }));
      };

      ws.onmessage = async (event) => {
        const text = event.data instanceof Blob ? await event.data.text() : event.data;
        
        let data: Record<string, unknown>;
        try {
          data = JSON.parse(text);
        } catch {
          return;
        }

        // Setup complete
        if (data.setupComplete || data.setup_complete) {
          setIsConnected(true);
          sessionActiveRef.current = true;
          updateState('listening');
          
          // Start mic capture
          await startMicrophone();
          return;
        }

        // Server content (audio/text response)
        const serverContent = (data.serverContent || data.server_content) as Record<string, unknown> | undefined;
        if (serverContent) {
          const interrupted = serverContent.interrupted as boolean | undefined;
          if (interrupted) {
            if (!isAgentSpeakingRef.current) {
              // Barge-in: stop any future scheduled audio immediately
              if (lastSourceRef.current) {
                try { lastSourceRef.current.stop(); } catch { /* already stopped */ }
                lastSourceRef.current = null;
              }
              scheduledUntilRef.current = 0;
              updateState('listening');
            }
            return;
          }

          const modelTurn = (serverContent.modelTurn || serverContent.model_turn) as Record<string, unknown> | undefined;
          if (modelTurn) {
            isAgentSpeakingRef.current = true;
            updateState('thinking');
            const parts = modelTurn.parts as Array<Record<string, unknown>> | undefined;
            if (parts) {
              for (const part of parts) {
                // Audio response — schedule gaplessly
                if (part.inlineData) {
                  const inlineData = part.inlineData as Record<string, unknown>;
                  if ((inlineData.mimeType as string)?.includes('audio/pcm')) {
                    const audioBytes = Uint8Array.from(atob(inlineData.data as string), c => c.charCodeAt(0));
                    enqueueAudioChunk(audioBytes.buffer);
                  }
                }
              }
            }
          }

          // Output audio transcription (text of what the model is speaking)
          const outputTranscription = (serverContent.outputTranscription || serverContent.output_audio_transcription || serverContent.output_transcription) as Record<string, unknown> | undefined;
          if (outputTranscription?.text) {
            modelTurnBufferRef.current += (outputTranscription.text as string);
            setActiveTranscript(modelTurnBufferRef.current);
          }

          const turnComplete = (serverContent.turnComplete || serverContent.turn_complete) as boolean | undefined;
          if (turnComplete) {
            if (modelTurnBufferRef.current.trim()) {
              onTranscript?.(modelTurnBufferRef.current.trim(), false);
              modelTurnBufferRef.current = '';
              setActiveTranscript('');
            }
            // Playback end is handled by onended on the last scheduled source
          }
        }

        // Tool calls
        const toolCall = (data.toolCall || data.tool_call) as Record<string, unknown> | undefined;
        if (toolCall) {
          const functionCalls = (toolCall.functionCalls || toolCall.function_calls) as Array<Record<string, unknown>> | undefined;
          if (functionCalls) {
            for (const fc of functionCalls) {
              handleFunctionCall({
                name: fc.name as string,
                args: (fc.args as Record<string, unknown>) || {},
                id: fc.id as string
              });
            }
          }
        }

        // Input transcription (what user said)
        const inputTranscription = (data.inputTranscription || data.input_audio_transcription || data.input_transcription) as Record<string, unknown> | undefined;
        const inputTranscriptionText = (inputTranscription && ((inputTranscription as any).transcript || (inputTranscription as any).text)) as string | undefined;
        if (inputTranscriptionText) {
          if (!isAgentSpeakingRef.current) {
            onTranscript?.(inputTranscriptionText, true);
          }
        }
      };

      ws.onerror = (event) => {
        console.error('[GeminiLive] WebSocket error:', event);
        updateState('error');
        setIsConnected(false);
      };

      ws.onclose = () => {
        setIsConnected(false);
        sessionActiveRef.current = false;
        isAgentSpeakingRef.current = false;
        if (voiceState !== 'idle') {
          updateState('idle');
        }
      };

    } catch {
      updateState('error');
    }
  }, [apiKey, patientData, updateState, enqueueAudioChunk, handleFunctionCall, onTranscript, voiceState]);

  const startMicrophone = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: { sampleRate: 16000, channelCount: 1, echoCancellation: true, noiseSuppression: true }
      });
      mediaStreamRef.current = stream;

      // Use AudioWorklet for low-latency mic capture at 16kHz
      const ac = new AudioContext({ sampleRate: 16000 });
      audioContextRef.current = ac; // store so disconnect() can close it
      
      // Inline worklet processor
      const workletCode = `
        class PCMProcessor extends AudioWorkletProcessor {
          process(inputs) {
            const input = inputs[0];
            if (input && input[0]) {
              this.port.postMessage(input[0]);
            }
            return true;
          }
        }
        registerProcessor('pcm-processor', PCMProcessor);
      `;
      const blob = new Blob([workletCode], { type: 'application/javascript' });
      const workletUrl = URL.createObjectURL(blob);
      
      await ac.audioWorklet.addModule(workletUrl);
      URL.revokeObjectURL(workletUrl);

      const source = ac.createMediaStreamSource(stream);
      const workletNode = new AudioWorkletNode(ac, 'pcm-processor');
      
      workletNode.port.onmessage = (e: MessageEvent<Float32Array>) => {
        if (wsRef.current?.readyState === WebSocket.OPEN) {
          const pcm16 = float32ToPcm16(e.data);
          sendAudioChunk(pcm16);
        }
      };
      
      source.connect(workletNode);
      workletNodeRef.current = workletNode;
    } catch (err) {
      console.error('[GeminiLive] Microphone access denied:', err);
      updateState('error');
    }
  };

  const disconnect = useCallback(() => {
    // Stop mic worklet
    if (workletNodeRef.current) {
      workletNodeRef.current.disconnect();
      workletNodeRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(t => t.stop());
      mediaStreamRef.current = null;
    }
    // Close mic capture context (16kHz)
    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
    // Close playback context (24kHz)
    if (playbackContextRef.current) {
      playbackContextRef.current.close();
      playbackContextRef.current = null;
    }
    // Close WS
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    // Reset the schedule clock
    scheduledUntilRef.current = 0;
    lastSourceRef.current = null;
    sessionActiveRef.current = false;
    isAgentSpeakingRef.current = false;
    setIsConnected(false);
    setActiveTranscript('');
    updateState('idle');
  }, [updateState]);

  const sendTextMessage = useCallback((text: string) => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    onTranscript?.(text, true);
    wsRef.current.send(JSON.stringify({
      clientContent: {
        turns: [{
          role: 'user',
          parts: [{ text }]
        }],
        turnComplete: true
      }
    }));
    updateState('thinking');
  }, [onTranscript, updateState]);

  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);

  return { voiceState, isConnected, activeTranscript, connect, disconnect, sendTextMessage };
}
