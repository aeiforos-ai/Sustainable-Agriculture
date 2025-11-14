
import React from 'react';
import { TtsSettings } from '../types';
import { TTS_VOICES } from '../constants';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: TtsSettings;
  onSettingsChange: (newSettings: Partial<TtsSettings>) => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, settings, onSettingsChange }) => {
  if (!isOpen) return null;

  const handleRateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onSettingsChange({ rate: parseFloat(e.target.value) });
  };

  const handleVoiceChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    onSettingsChange({ voice: e.target.value as TtsSettings['voice'] });
  };

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 transition-opacity"
      onClick={onClose}
    >
      <div 
        className="bg-gray-800 rounded-lg p-8 shadow-xl w-full max-w-md text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-cyan-400">Voice Settings</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white text-3xl leading-none">&times;</button>
        </div>
        
        <div className="space-y-6">
          <div>
            <label htmlFor="voice-select" className="block text-sm font-medium text-gray-300 mb-2">
              Voice
            </label>
            <select 
              id="voice-select"
              value={settings.voice}
              onChange={handleVoiceChange}
              className="w-full bg-gray-700 border border-gray-600 rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-cyan-500"
            >
              {TTS_VOICES.map(voice => (
                <option key={voice.id} value={voice.id}>{voice.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="rate-slider" className="block text-sm font-medium text-gray-300 mb-2">
              Speech Rate: <span className="font-semibold text-cyan-400">{settings.rate.toFixed(2)}x</span>
            </label>
            <input
              id="rate-slider"
              type="range"
              min="0.5"
              max="2.0"
              step="0.05"
              value={settings.rate}
              onChange={handleRateChange}
              className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-cyan-500"
            />
            <div className="flex justify-between text-xs text-gray-400 mt-1">
              <span>Slower</span>
              <span>Normal</span>
              <span>Faster</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;
