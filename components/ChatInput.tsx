
import React, { useState, useRef, useEffect } from 'react';
import { MicrophoneIcon, StopIcon, SendIcon } from './icons';

interface ChatInputProps {
  onSendMessage: (message: string) => void;
  onStartRecording: () => void;
  isRecording: boolean;
  isLoading: boolean;
  statusText: string;
  hasMicrophone: boolean | null;
  placeholder: string;
}

const ChatInput: React.FC<ChatInputProps> = ({
  onSendMessage,
  onStartRecording,
  isRecording,
  isLoading,
  statusText,
  hasMicrophone,
  placeholder,
}) => {
  const [text, setText] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      const scrollHeight = textareaRef.current.scrollHeight;
      const maxHeight = 120; 
      textareaRef.current.style.height = `${Math.min(scrollHeight, maxHeight)}px`;
    }
  }, [text]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (text.trim() && !isLoading) {
      onSendMessage(text.trim());
      setText('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e as any);
    }
  };

  return (
    <div className="flex items-end gap-3">
      <form onSubmit={handleSubmit} className="flex-grow flex items-end gap-2 bg-gray-800 border border-gray-700 rounded-xl p-2">
        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={isLoading || isRecording}
          rows={1}
          className="flex-grow bg-transparent text-white placeholder-gray-400 p-2 resize-none focus:outline-none max-h-[120px] scrollbar-thin scrollbar-thumb-gray-600 scrollbar-track-gray-800"
          aria-label="Chat input"
        />
        <button
          type="submit"
          disabled={!text.trim() || isLoading || isRecording}
          className="p-2 rounded-full text-white bg-cyan-600 hover:bg-cyan-500 disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors"
          aria-label="Send message"
        >
          <SendIcon className="w-5 h-5" />
        </button>
      </form>
      <div className="flex flex-col items-center flex-shrink-0">
        <button
          onClick={onStartRecording}
          disabled={hasMicrophone === false || isLoading}
          className={`w-14 h-14 rounded-full flex items-center justify-center transition-all duration-300 ${isRecording ? 'bg-red-600 animate-pulse' : 'bg-cyan-600 hover:bg-cyan-500'} disabled:bg-gray-600 disabled:cursor-not-allowed`}
          aria-label={isRecording ? 'Stop recording' : 'Start recording'}
        >
          {isRecording ? <StopIcon className="w-7 h-7" /> : <MicrophoneIcon className="w-7 h-7" />}
        </button>
        <p className="text-xs text-gray-400 mt-1 whitespace-nowrap">{statusText}</p>
      </div>
    </div>
  );
};

export default ChatInput;
