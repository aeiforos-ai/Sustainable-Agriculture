
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { ChatMessage, VoiceId } from '../types';
import { textToSpeech } from '../services/geminiService';
import { decodeAudioData, createWavBlob } from '../utils/audio';
import { decode } from '../utils/audio';
import { PlayIcon, PauseIcon, SustainableAgricultureIcon, UserIcon, DownloadIcon, MusicNoteIcon, TrashIcon } from './icons';

interface ChatBubbleProps {
  message: ChatMessage;
  voice: VoiceId;
  speechRate: number;
  onDelete: (id: string) => void;
}

const ChatBubble: React.FC<ChatBubbleProps> = ({ message, voice, speechRate, onDelete }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [isDownloadingAudio, setIsDownloadingAudio] = useState(false);
  const [currentWordIndex, setCurrentWordIndex] = useState(-1);

  const audioContextRef = useRef<AudioContext | null>(null);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const audioBufferRef = useRef<AudioBuffer | null>(null);
  const animationFrameIdRef = useRef<number | null>(null);
  const playbackStartTimeRef = useRef(0);
  const pauseOffsetRef = useRef(0);

  const audioDataRef = useRef<string | null>(null);
  const prefetchPromiseRef = useRef<Promise<void> | null>(null);

  const words = message.text.split(/\s+/);

  const cleanup = useCallback(() => {
    if (audioSourceRef.current) {
      audioSourceRef.current.onended = null;
      try {
        audioSourceRef.current.stop();
      } catch (e) {
        // Ignore errors from stopping already-stopped sources
      }
      audioSourceRef.current = null;
    }
    if (animationFrameIdRef.current) {
      cancelAnimationFrame(animationFrameIdRef.current);
      animationFrameIdRef.current = null;
    }
    setIsPlaying(false);
    setIsPaused(false);
    setCurrentWordIndex(-1);
    playbackStartTimeRef.current = 0;
    pauseOffsetRef.current = 0;
  }, []);

  useEffect(() => {
    return () => {
      cleanup();
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close();
      }
    };
  }, [cleanup]);

  useEffect(() => {
    audioDataRef.current = null;
    audioBufferRef.current = null;
    prefetchPromiseRef.current = null;
    cleanup();
  }, [voice, cleanup]);

  const ensureAudioData = useCallback(async () => {
    if (audioDataRef.current) return true;
    
    if (prefetchPromiseRef.current) {
      await prefetchPromiseRef.current;
    }

    if (!audioDataRef.current) {
      audioDataRef.current = await textToSpeech(message.text, voice);
    }
    
    return !!audioDataRef.current;
  }, [message.text, voice]);

  useEffect(() => {
    if (message.role === 'model' && !audioDataRef.current && !prefetchPromiseRef.current) {
      // FIX: The result of `ensureAudioData()` is a `Promise<boolean>`, but `prefetchPromiseRef` expects a `Promise<void>`.
      // The `.then(() => {})` is added to discard the boolean result and convert the promise type to `Promise<void>`.
      prefetchPromiseRef.current = ensureAudioData().then(() => {}).catch(error => {
        console.error("Failed to prefetch audio:", error);
      });
    }
  }, [message.role, ensureAudioData]);
  
  const animateHighlighting = useCallback(() => {
    if (!audioContextRef.current || !audioBufferRef.current || !isPlaying) return;
    
    const elapsedTime = (audioContextRef.current.currentTime - playbackStartTimeRef.current) * speechRate;
    const wordDuration = audioBufferRef.current.duration / words.length;
    const newWordIndex = Math.floor(elapsedTime / wordDuration);
    
    setCurrentWordIndex(newWordIndex);

    if (elapsedTime < audioBufferRef.current.duration) {
      animationFrameIdRef.current = requestAnimationFrame(animateHighlighting);
    } else {
        setCurrentWordIndex(words.length -1);
    }
  }, [words.length, isPlaying, speechRate]);

  const handlePlay = async () => {
    if (isLoadingAudio || isDownloadingAudio) return;

    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    }
    if (audioContextRef.current.state === 'suspended') {
        await audioContextRef.current.resume();
    }

    if (isPaused) {
        if (!audioBufferRef.current || !audioContextRef.current) return;
        
        audioSourceRef.current = audioContextRef.current.createBufferSource();
        audioSourceRef.current.buffer = audioBufferRef.current;
        audioSourceRef.current.playbackRate.value = speechRate;
        audioSourceRef.current.connect(audioContextRef.current.destination);

        playbackStartTimeRef.current = audioContextRef.current.currentTime - (pauseOffsetRef.current / speechRate);
        
        audioSourceRef.current.start(0, pauseOffsetRef.current);
        setIsPlaying(true);
        setIsPaused(false);
        
        audioSourceRef.current.onended = cleanup;
        
        requestAnimationFrame(animateHighlighting);
        return;
    }

    cleanup();
    
    if (!audioBufferRef.current) {
      setIsLoadingAudio(true);
      try {
        const hasAudio = await ensureAudioData();
        if (!hasAudio || !audioContextRef.current) return;
        
        const decodedData = decode(audioDataRef.current!);
        audioBufferRef.current = await decodeAudioData(decodedData, audioContextRef.current, 24000, 1);
      } catch (error) {
          console.error("Error preparing audio for playback:", error);
          return;
      } finally {
        setIsLoadingAudio(false);
      }
    }
    
    if (!audioBufferRef.current || !audioContextRef.current) return;

    audioSourceRef.current = audioContextRef.current.createBufferSource();
    audioSourceRef.current.buffer = audioBufferRef.current;
    audioSourceRef.current.playbackRate.value = speechRate;
    audioSourceRef.current.connect(audioContextRef.current.destination);
    
    playbackStartTimeRef.current = audioContextRef.current.currentTime;
    audioSourceRef.current.start(0);
    setIsPlaying(true);
    
    audioSourceRef.current.onended = cleanup;
    
    requestAnimationFrame(animateHighlighting);
  };
  
  const handlePause = () => {
    if (!isPlaying || !audioContextRef.current || !audioSourceRef.current) return;
    
    if (animationFrameIdRef.current) {
      cancelAnimationFrame(animationFrameIdRef.current);
      animationFrameIdRef.current = null;
    }

    pauseOffsetRef.current = (audioContextRef.current.currentTime - playbackStartTimeRef.current) * speechRate;

    audioSourceRef.current.onended = null;
    try {
      audioSourceRef.current.stop();
    } catch(e) {}
    audioSourceRef.current = null;

    setIsPlaying(false);
    setIsPaused(true);
  };
  
  const handleDownloadText = () => {
    const blob = new Blob([message.text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'agroecology-answer.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadAudio = async () => {
    if (isLoadingAudio || isDownloadingAudio) return;

    setIsDownloadingAudio(true);
    try {
        const hasAudio = await ensureAudioData();
        if (!hasAudio) {
            console.error("No audio data to download.");
            return;
        }

        const decodedData = decode(audioDataRef.current!);
        const wavBlob = createWavBlob(decodedData, 24000, 1, 16);

        const url = URL.createObjectURL(wavBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'agroecology-speech.wav';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

    } catch (error) {
        console.error("Error downloading audio:", error);
    } finally {
        setIsDownloadingAudio(false);
    }
  };

  const isModel = message.role === 'model';

  return (
    <div className={`group flex w-full items-center gap-2 my-2 ${isModel ? 'justify-start' : 'justify-end'}`}>
        
        {!isModel && (
             <button
                onClick={() => onDelete(message.id)}
                className="opacity-0 group-hover:opacity-100 text-gray-500 hover:text-white transition-opacity"
                aria-label="Delete message"
            >
                <TrashIcon className="w-4 h-4" />
            </button>
        )}

        <div className={`flex items-start gap-3`}>
            {isModel && <div className="flex-shrink-0 w-8 h-8 rounded-full bg-cyan-600 flex items-center justify-center"><SustainableAgricultureIcon className="w-5 h-5" /></div>}
            <div className={`max-w-xl p-4 rounded-2xl ${isModel ? 'bg-gray-800 rounded-tl-none' : 'bg-blue-600 rounded-br-none'}`}>
                <p className="text-white whitespace-pre-wrap">
                {words.map((word, index) => (
                    <span key={index} className={index === currentWordIndex ? 'bg-cyan-600 rounded' : ''}>
                    {word}{' '}
                    </span>
                ))}
                </p>
                {isModel && message.isGrounded && (
                <div className="mt-4">
                    <h4 className="text-xs font-semibold text-gray-400 mb-2">Sources:</h4>
                    <ul className="text-xs space-y-1">
                    {message.groundingSources?.map((source, i) => (
                        <li key={i} className="truncate">
                        <a href={source.uri} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:underline">
                            {i + 1}. {source.title}
                        </a>
                        </li>
                    ))}
                    </ul>
                </div>
                )}
                {isModel && (
                <div className="mt-2 flex items-center justify-end gap-2">
                    <button
                        onClick={handleDownloadText}
                        className="p-1.5 rounded-full text-gray-300 hover:bg-gray-700 transition-colors"
                        aria-label="Download text"
                        title="Download text (.txt)"
                    >
                        <DownloadIcon className="w-5 h-5" />
                    </button>
                    <button
                        onClick={handleDownloadAudio}
                        disabled={isLoadingAudio || isDownloadingAudio}
                        className="p-1.5 rounded-full text-gray-300 hover:bg-gray-700 disabled:opacity-50 transition-colors"
                        aria-label="Download audio"
                        title="Download audio (.wav)"
                    >
                        {isDownloadingAudio ? (
                            <div className="w-5 h-5 border-2 border-t-transparent border-white rounded-full animate-spin"></div>
                        ) : (
                            <MusicNoteIcon className="w-5 h-5" />
                        )}
                    </button>
                    <button
                    onClick={isPlaying ? handlePause : handlePlay}
                    disabled={isLoadingAudio || isDownloadingAudio}
                    className="p-1.5 rounded-full text-gray-300 hover:bg-gray-700 disabled:opacity-50 transition-colors"
                    aria-label={isPlaying ? "Pause audio" : "Play audio"}
                    >
                    {isLoadingAudio ? (
                        <div className="w-5 h-5 border-2 border-t-transparent border-white rounded-full animate-spin"></div>
                    ) : isPlaying ? (
                        <PauseIcon className="w-5 h-5" />
                    ) : (
                        <PlayIcon className="w-5 h-5" />
                    )}
                    </button>
                </div>
                )}
            </div>
            {!isModel && <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gray-600 flex items-center justify-center"><UserIcon className="w-5 h-5" /></div>}
        </div>

        {isModel && (
             <button
                onClick={() => onDelete(message.id)}
                className="opacity-0 group-hover:opacity-100 text-gray-500 hover:text-white transition-opacity"
                aria-label="Delete message"
            >
                <TrashIcon className="w-4 h-4" />
            </button>
        )}
    </div>
  );
};

export default ChatBubble;
