
import React, { useState, useRef, useEffect, useCallback } from 'react';
// FIX: Removed LiveSession as it's not exported. Added Modality and LiveServerMessage for correct API usage.
import { GoogleGenAI, Modality, LiveServerMessage } from "@google/genai";
import { ChatMessage, LanguageCode } from './types';
import { LANGUAGES, FAQ_QUESTIONS } from './constants';
import { getGroundedAnswer } from './services/geminiService';
import { encode } from './utils/audio';
import ChatBubble from './components/ChatBubble';
import FaqSection from './components/FaqSection';
import { SettingsIcon, ResetIcon } from './components/icons';
import SettingsModal from './components/SettingsModal';
import { useSettings } from './hooks/useSettings';
import ChatInput from './components/ChatInput';

const UI_STRINGS: Record<LanguageCode, Record<string, string>> = {
  el: {
    welcome: 'Κάντε μια ερώτηση σχετικά με την αγροοικολογία ή επιλέξτε ένα κοινό θέμα παρακάτω.',
    micDefault: 'Κάντε κλικ στο μικρόφωνο για να ξεκινήσετε',
    micNoMic: 'Δεν βρέθηκε μικρόφωνο. Συνδέστε ένα.',
    micConnecting: 'Σύνδεση...',
    micListening: 'Ακούγεται...',
    micPermissionDenied: 'Η άδεια για το μικρόφωνο απορρίφθηκε.',
    micAccessError: 'Δεν ήταν δυνατή η πρόσβαση στο μικρόφωνο.',
    connectionError: 'Σφάλμα σύνδεσης. Προσπαθήστε ξανά.',
    checkMicError: 'Δεν ήταν δυνατός ο έλεγχos για μικρόφωνο.',
    startError: 'Η εκκίνηση απέτυχε. Ελέγξτε τις άδειες.',
    apiKeyError: 'Σφάλμα: Το κλειδί API δεν έχει ρυθμιστεί.',
    thinking: 'Σκέφτομαι...',
    audioNotSupported: 'Οι λειτουργίες ήχου δεν υποστηρίζονται σε αυτόν τον περιηγητή.',
    placeholder: 'Πληκτρολογήστε την ερώτησή σας...',
    showFaqs: 'Δείτε εδώ όλες τις συχνές ερωτήσεις',
    hideFaqs: 'Απόκρυψη συχνών ερωτήσεων',
    clearChat: 'Εκκαθάριση συνομιλίας',
    clearChatConfirm: 'Είστε βέβαιοι ότι θέλετε να διαγράψετε το ιστορικό συνομιλίας;',
  },
  en: {
    welcome: 'Ask a question about agroecology or select a common topic below.',
    micDefault: 'Click the mic to start',
    micNoMic: 'No microphone found. Please connect one.',
    micConnecting: 'Connecting...',
    micListening: 'Listening...',
    micPermissionDenied: 'Microphone permission denied.',
    micAccessError: 'Could not access microphone.',
    connectionError: 'Connection error. Please try again.',
    checkMicError: 'Could not check for microphone.',
    startError: 'Failed to start. Check permissions.',
    apiKeyError: 'Error: API Key not configured.',
    thinking: 'Thinking...',
    audioNotSupported: 'Audio features not supported on this browser.',
    placeholder: 'Type your question...',
    showFaqs: 'See all frequently asked questions here',
    hideFaqs: 'Hide frequently asked questions',
    clearChat: 'Clear Chat',
    clearChatConfirm: 'Are you sure you want to delete the chat history?',
  },
  fr: {
    welcome: "Posez une question sur l'agroécologie ou sélectionnez un sujet commun ci-dessous.",
    micDefault: 'Cliquez sur le micro pour commencer',
    micNoMic: 'Aucun microphone trouvé. Veuillez en connecter un.',
    micConnecting: 'Connexion...',
    micListening: 'Écoute...',
    micPermissionDenied: 'Autorisation du microphone refusée.',
    micAccessError: "Impossible d'accéder au microphone.",
    connectionError: 'Erreur de connexion. Veuillez réessayer.',
    checkMicError: 'Impossible de vérifier le microphone.',
    startError: 'Échec du démarrage. Vérifiez les autorisations.',
    apiKeyError: "Erreur : Clé d'API non configurée.",
    thinking: 'Réflexion...',
    audioNotSupported: "Les fonctionnalités audio ne sont pas prises en charge sur ce navigateur.",
    placeholder: 'Tapez votre question...',
    showFaqs: 'Voir toutes les questions fréquemment posées ici',
    hideFaqs: 'Masquer les questions frequently posées',
    clearChat: 'Effacer la discussion',
    clearChatConfirm: 'Êtes-vous sûr de vouloir supprimer l\'historique de discussion ?',
  },
  de: {
    welcome: 'Stellen Sie eine Frage zur Agrarökologie oder wählen Sie unten ein gemeinsames Thema aus.',
    micDefault: 'Klicken Sie zum Starten auf das Mikrofon',
    micNoMic: 'Kein Mikrofon gefunden. Bitte schließen Sie eines an.',
    micConnecting: 'Verbinden...',
    micListening: 'Hören...',
    micPermissionDenied: 'Mikrofonberechtigung verweigert.',
    micAccessError: 'Zugriff auf Mikrofon nicht möglich.',
    connectionError: 'Verbindungsfehler. Bitte versuchen Sie es erneut.',
    checkMicError: 'Konnte nicht nach Mikrofon suchen.',
    startError: 'Start fehlgeschlagen. Berechtigungen prüfen.',
    apiKeyError: 'Fehler: API-Schlüssel nicht konfiguriert.',
    thinking: 'Nachdenken...',
    audioNotSupported: 'Audiofunktionen werden in diesem Browser nicht unterstützt.',
    placeholder: 'Geben Sie Ihre Frage ein...',
    showFaqs: 'Alle häufig gestellten Fragen hier ansehen',
    hideFaqs: 'Häufig gestellte Fragen ausblenden',
    clearChat: 'Chat löschen',
    clearChatConfirm: 'Möchten Sie den Chat-Verlauf wirklich löschen?',
  },
  es: {
    welcome: 'Haga una pregunta sobre agroecología o seleccione un tema común a continuación.',
    micDefault: 'Haga clic en el micrófono para comenzar',
    micNoMic: 'No se encontró micrófono. Conecte uno.',
    micConnecting: 'Conectando...',
    micListening: 'Escuchando...',
    micPermissionDenied: 'Permiso de micrófono denegado.',
    micAccessError: 'No se pudo acceder al micrófono.',
    connectionError: 'Error de conexión. Inténtalo de nuevo.',
    checkMicError: 'No se pudo buscar un micrófono.',
    startError: 'Error al iniciar. Verifique los permisos.',
    apiKeyError: 'Error: clave de API no configurada.',
    thinking: 'Pensando...',
    audioNotSupported: 'Las funciones de audio no son compatibles con este navegador.',
    placeholder: 'Escribe tu pregunta...',
    showFaqs: 'Ver todas las preguntas frecuentes aquí',
    hideFaqs: 'Ocultar preguntas frecuentes',
    clearChat: 'Limpiar chat',
    clearChatConfirm: '¿Estás seguro de que quieres eliminar el historial del chat?',
  },
  it: {
    welcome: "Fai una domanda sull'agroecologia o seleziona un argomento comune qui sotto.",
    micDefault: 'Fai clic sul microfono per iniziare',
    micNoMic: 'Nessun microfono trovato. Collegarne uno.',
    micConnecting: 'Connessione...',
    micListening: 'In ascolto...',
    micPermissionDenied: 'Autorizzazione microfono negata.',
    micAccessError: 'Impossibile accedere al microfono.',
    connectionError: 'Errore di connessione. Riprova.',
    checkMicError: 'Impossibile verificare la presenza del microfono.',
    startError: 'Avvio non riuscito. Controlla le autorizzazioni.',
    apiKeyError: 'Errore: chiave API non configurata.',
    thinking: 'Pensando...',
    audioNotSupported: 'Le funzionalità audio non sono supportate su questo browser.',
    placeholder: 'Scrivi la tua domanda...',
    showFaqs: 'Vedi tutte le domande frequenti qui',
    hideFaqs: 'Nascondi le domande frequenti',
    clearChat: 'Cancella chat',
    clearChatConfirm: 'Sei sicuro di voler eliminare la cronologia della chat?',
  },
};

type StatusCode = keyof (typeof UI_STRINGS)['en'];


const SuggestedQuestions: React.FC<{ questions: string[]; onQuestionClick: (q: string) => void }> = ({ questions, onQuestionClick }) => (
    <div className="flex flex-wrap justify-center gap-2 my-4 px-4">
        {questions.map((q, i) => (
            <button
                key={i}
                onClick={() => onQuestionClick(q)}
                className="px-3 py-1.5 bg-gray-700 rounded-full text-sm text-gray-200 hover:bg-gray-600 transition-colors"
            >
                {q}
            </button>
        ))}
    </div>
);


const App: React.FC = () => {
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [currentLanguage, setCurrentLanguage] = useState<LanguageCode>('el');
  const [isLoading, setIsLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [statusCode, setStatusCode] = useState<StatusCode>('micDefault');
  const [hasMicrophone, setHasMicrophone] = useState<boolean | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [showFaq, setShowFaq] = useState(false);
  const [ttsSettings, updateTtsSettings] = useSettings();
  
  // FIX: Replaced non-existent LiveSession type with `any` to resolve the type error.
  const sessionRef = useRef<any | null>(null);
  const inputAudioContextRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const chatContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const checkMic = async () => {
        try {
            if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) {
                console.warn("MediaDevices API not supported.");
                setHasMicrophone(false);
                setStatusCode("audioNotSupported");
                return;
            }
            const devices = await navigator.mediaDevices.enumerateDevices();
            const hasMic = devices.some(device => device.kind === 'audioinput');
            setHasMicrophone(hasMic);
            if (!hasMic) {
                setStatusCode('micNoMic');
            }
        } catch (error) {
            console.error('Error enumerating devices:', error);
            setHasMicrophone(false);
            setStatusCode('checkMicError');
        }
    };
    checkMic();
  }, []);

  useEffect(() => {
    if (chatContainerRef.current) {
        chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [chatHistory, isLoading]);

  const handleLanguageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newLang = e.target.value as LanguageCode;
    setCurrentLanguage(newLang);
     if (!isRecording) {
      setStatusCode(hasMicrophone ? 'micDefault' : 'micNoMic');
    }
  };
  
  const handleClearChat = () => {
    const confirmText = UI_STRINGS[currentLanguage].clearChatConfirm || UI_STRINGS.en.clearChatConfirm;
    if (window.confirm(confirmText)) {
      setChatHistory([]);
    }
  };

  const handleDeleteMessage = (id: string) => {
    setChatHistory(prev => prev.filter(msg => msg.id !== id));
  };
  
  const sendTextMessage = async (question: string) => {
    if (!question.trim()) return;
    const userMessage: ChatMessage = { id: Date.now().toString(), role: 'user', text: question };
    setChatHistory(prev => [...prev, userMessage]);
    setIsLoading(true);

    const fullPrompt = `${question}. Please answer in ${LANGUAGES.find(l => l.code === currentLanguage)?.name || 'English'}.`;
    const { text, sources, suggestedQuestions } = await getGroundedAnswer(fullPrompt);
    
    const modelMessage: ChatMessage = {
      id: (Date.now() + 1).toString(),
      role: 'model',
      text,
      isGrounded: true,
      groundingSources: sources,
      suggestedQuestions,
    };
    
    setChatHistory(prev => [...prev, modelMessage]);
    setIsLoading(false);
  };
  
  const handleFaqQuestionClick = (question: string) => {
    sendTextMessage(question);
    setShowFaq(false);
  };

  const stopLiveConversation = useCallback(() => {
    if (sessionRef.current) {
        sessionRef.current.close();
        sessionRef.current = null;
    }
    if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach(track => track.stop());
        mediaStreamRef.current = null;
    }
    if (scriptProcessorRef.current) {
        scriptProcessorRef.current.disconnect();
        scriptProcessorRef.current = null;
    }
    if (inputAudioContextRef.current && inputAudioContextRef.current.state !== 'closed') {
        inputAudioContextRef.current.close();
        inputAudioContextRef.current = null;
    }
    setIsRecording(false);
    setStatusCode(hasMicrophone ? 'micDefault' : 'micNoMic');
  }, [hasMicrophone]);

  const startLiveConversation = async () => {
    if (isRecording) {
      stopLiveConversation();
      return;
    }
    
    if (hasMicrophone === false) {
         setStatusCode('micNoMic');
         return;
    }

    if (!process.env.API_KEY) {
      setStatusCode("apiKeyError");
      return;
    }

    setStatusCode('micConnecting');
    setIsRecording(true);

    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        
        let currentInputTranscription = '';
        let currentModelResponse = '';
        const languageName = LANGUAGES.find(l => l.code === currentLanguage)?.name || 'English';

        const sessionPromise = ai.live.connect({
            model: 'gemini-2.5-flash-native-audio-preview-09-2025',
            callbacks: {
                onopen: async () => {
                    try {
                        setStatusCode('micListening');
                        inputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
                        mediaStreamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });
                        const source = inputAudioContextRef.current.createMediaStreamSource(mediaStreamRef.current);
                        scriptProcessorRef.current = inputAudioContextRef.current.createScriptProcessor(4096, 1, 1);
                        
                        scriptProcessorRef.current.onaudioprocess = (audioProcessingEvent) => {
                            const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
                            const l = inputData.length;
                            const int16 = new Int16Array(l);
                            for (let i = 0; i < l; i++) {
                                int16[i] = inputData[i] * 32768;
                            }
                            const pcmBlob = {
                                data: encode(new Uint8Array(int16.buffer)),
                                mimeType: 'audio/pcm;rate=16000',
                            };
                            sessionPromise.then((session) => {
                                session.sendRealtimeInput({ media: pcmBlob });
                            });
                        };
                        source.connect(scriptProcessorRef.current);
                        scriptProcessorRef.current.connect(inputAudioContextRef.current.destination);
                    } catch (err) {
                         console.error("Error accessing microphone:", err);
                         if (err instanceof Error && err.name === 'NotAllowedError') {
                             setStatusCode('micPermissionDenied');
                         } else {
                             setStatusCode('micAccessError');
                         }
                         stopLiveConversation();
                    }
                },
                // FIX: Added LiveServerMessage type for message parameter
                onmessage: (message: LiveServerMessage) => {
                    if (message.serverContent?.inputTranscription) {
                        currentInputTranscription += message.serverContent.inputTranscription.text;
                    }
                    // FIX: Changed to use outputTranscription to get the model's text response.
                    if (message.serverContent?.outputTranscription) {
                        currentModelResponse += message.serverContent.outputTranscription.text;
                    }
                    if (message.serverContent?.turnComplete) {
                        const trimmedInput = currentInputTranscription.trim();
                        const trimmedModelResponse = currentModelResponse.trim();

                        if (trimmedInput) {
                            const userMessage: ChatMessage = { id: Date.now().toString(), role: 'user', text: trimmedInput };
                            setChatHistory(prev => [...prev, userMessage]);
                        }
                        if (trimmedModelResponse) {
                            // FIX: Correctly split by newline character `\n` instead of `\\n`.
                            const parts = trimmedModelResponse.split('\n');
                            const answerParts: string[] = [];
                            const suggestions: string[] = [];
                            parts.forEach(part => {
                                if (part.trim().startsWith('?')) {
                                    suggestions.push(part.trim().substring(1).trim());
                                } else {
                                    answerParts.push(part);
                                }
                            });
                            // FIX: Correctly join by newline character `\n` instead of `\\n`.
                            const answer = answerParts.join('\n').trim();

                            const modelMessage: ChatMessage = { 
                                id: (Date.now() + 1).toString(), 
                                role: 'model', 
                                text: answer, 
                                isGrounded: false,
                                suggestedQuestions: suggestions.length > 0 ? suggestions : undefined,
                            };
                            setChatHistory(prev => [...prev, modelMessage]);
                        }
                        currentInputTranscription = '';
                        currentModelResponse = '';
                    }
                },
                onerror: (e) => {
                    console.error('Live conversation error:', e);
                    setStatusCode('connectionError');
                    stopLiveConversation();
                },
                onclose: () => {
                    stopLiveConversation();
                },
            },
            config: {
                // FIX: Changed responseModalities to AUDIO as required by the Live API.
                responseModalities: [Modality.AUDIO],
                systemInstruction: `You are a helpful assistant specializing in agroecology. Respond in ${languageName}. After your main answer, provide 3 short follow-up questions, each on a new line and starting with a single question mark '?'.`,
                inputAudioTranscription: {},
                // FIX: Enabled outputAudioTranscription to receive text from the model's speech.
                outputAudioTranscription: {},
            },
        });

        sessionRef.current = await sessionPromise;
    } catch (error) {
        console.error("Failed to start live conversation:", error);
        setStatusCode('startError');
        stopLiveConversation();
    }
  };

  useEffect(() => {
    return () => {
      stopLiveConversation();
    };
  }, [stopLiveConversation]);

  const lastMessage = chatHistory.length > 0 ? chatHistory[chatHistory.length - 1] : null;
  const statusText = UI_STRINGS[currentLanguage][statusCode] || UI_STRINGS['en'][statusCode];
  
  return (
    <div className="min-h-screen bg-gray-900 text-white flex flex-col font-sans">
      <header className="p-4 border-b border-gray-700">
        <div className="container mx-auto flex justify-between items-center">
          <h1 className="text-2xl font-bold text-cyan-400">Sustainable Agroecology Assistant</h1>
          <div className="flex items-center gap-4">
            <select 
              value={currentLanguage} 
              onChange={handleLanguageChange}
              className="bg-gray-800 border border-gray-600 rounded-md p-2 focus:outline-none focus:ring-2 focus:ring-cyan-500"
            >
              {LANGUAGES.map(lang => (
                <option key={lang.code} value={lang.code}>{lang.name}</option>
              ))}
            </select>
            <button
                onClick={() => setIsSettingsOpen(true)}
                className="text-gray-300 hover:text-white"
                aria-label="Open voice settings"
            >
                <SettingsIcon className="w-6 h-6" />
            </button>
            <button
                onClick={handleClearChat}
                className="text-gray-300 hover:text-white"
                aria-label={UI_STRINGS[currentLanguage].clearChat || UI_STRINGS.en.clearChat}
                title={UI_STRINGS[currentLanguage].clearChat || UI_STRINGS.en.clearChat}
            >
                <ResetIcon className="w-6 h-6" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-grow container mx-auto p-4 flex flex-col overflow-hidden">
        <div className="text-center">
            <button
              onClick={() => setShowFaq(prev => !prev)}
              className="mb-4 px-4 py-2 bg-cyan-600 text-white rounded-full text-sm font-semibold hover:bg-cyan-500 transition-colors shadow-md"
            >
              {showFaq 
                ? (UI_STRINGS[currentLanguage].hideFaqs || UI_STRINGS.en.hideFaqs) 
                : (UI_STRINGS[currentLanguage].showFaqs || UI_STRINGS.en.showFaqs)
              }
            </button>
            {showFaq && (
              <FaqSection 
                categories={FAQ_QUESTIONS[currentLanguage]} 
                onQuestionClick={handleFaqQuestionClick}
              />
            )}
        </div>
        <div id="chat-container" ref={chatContainerRef} className="flex-grow overflow-y-auto pr-2">
          {chatHistory.length === 0 && !isLoading && (
            <div className="text-center text-gray-400">
              <p className="text-lg mt-4 mb-4">{UI_STRINGS[currentLanguage].welcome}</p>
            </div>
          )}
          {chatHistory.map(msg => (
            <ChatBubble 
                key={msg.id} 
                message={msg}
                voice={ttsSettings.voice}
                speechRate={ttsSettings.rate}
                onDelete={handleDeleteMessage}
            />
          ))}
          {isLoading && <div className="text-center text-gray-400 my-4">{UI_STRINGS[currentLanguage].thinking}</div>}
        </div>
        
        <div className="mt-auto pt-4 flex-shrink-0">
            {lastMessage?.role === 'model' && lastMessage.suggestedQuestions && lastMessage.suggestedQuestions.length > 0 && !isLoading && (
                <SuggestedQuestions questions={lastMessage.suggestedQuestions} onQuestionClick={sendTextMessage} />
            )}
            
            <ChatInput
                onSendMessage={sendTextMessage}
                onStartRecording={startLiveConversation}
                isRecording={isRecording}
                isLoading={isLoading}
                statusText={statusText}
                hasMicrophone={hasMicrophone}
                placeholder={UI_STRINGS[currentLanguage].placeholder || UI_STRINGS.en.placeholder}
            />
        </div>
      </main>
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={ttsSettings}
        onSettingsChange={updateTtsSettings}
      />
    </div>
  );
};

export default App;
