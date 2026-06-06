/** @fileoverview Voice recording and TTS playback hook using MediaRecorder API */
import { useState, useRef, useCallback } from 'react';
import { apiPost } from './useApi';

export function useVoice() {
  const [isRecording, setIsRecording] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcript, setTranscript] = useState('');
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const audioRef = useRef(null);

  /** Start recording mic audio */
  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      chunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = async () => {
          const base64 = reader.result.split(',')[1];
          try {
            const res = await apiPost('/voice/transcribe', {
              audioBase64: base64,
              language: 'hi-IN',
            });
            setTranscript(res.transcript || '');
          } catch {
            setTranscript('');
          }
        };
        reader.readAsDataURL(blob);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error('Mic access denied:', err);
    }
  }, []);

  /** Stop recording */
  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  }, [isRecording]);

  /** Speak text via Sarvam TTS */
  const speak = useCallback(async (text, language = 'hi', emotion = 'calm') => {
    if (!text) return;
    setIsSpeaking(true);
    try {
      const res = await apiPost('/voice/speak', { text, language, emotion });

      if (res.audioBase64) {
        // Play base64 WAV from Sarvam
        const audio = new Audio(`data:audio/wav;base64,${res.audioBase64}`);
        audioRef.current = audio;
        audio.onended = () => setIsSpeaking(false);
        audio.onerror = () => setIsSpeaking(false);
        await audio.play();
      } else if (res.fallbackUrl) {
        // Google TTS fallback
        const audio = new Audio(res.fallbackUrl);
        audioRef.current = audio;
        audio.onended = () => setIsSpeaking(false);
        audio.onerror = () => setIsSpeaking(false);
        await audio.play();
      } else {
        setIsSpeaking(false);
      }
    } catch {
      setIsSpeaking(false);
    }
  }, []);

  /** Stop any currently playing audio */
  const stopSpeaking = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setIsSpeaking(false);
  }, []);

  return {
    isRecording,
    isSpeaking,
    transcript,
    setTranscript,
    startRecording,
    stopRecording,
    speak,
    stopSpeaking,
  };
}
