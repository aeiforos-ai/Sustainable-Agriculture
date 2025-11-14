


import { GoogleGenAI, GenerateContentResponse, Type, Modality } from "@google/genai";
import { GroundingSource, VoiceId } from '../types';

let ai: GoogleGenAI;

const getAi = () => {
    if (!ai) {
        if (!process.env.API_KEY) {
            throw new Error("API_KEY environment variable not set");
        }
        ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    }
    return ai;
};

export const getGroundedAnswer = async (prompt: string): Promise<{ text: string; sources: GroundingSource[]; suggestedQuestions: string[] }> => {
    try {
        const ai = getAi();

        // FIX: Removed responseSchema as it's not compatible with the googleSearch tool.
        const response: GenerateContentResponse = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            // FIX: Updated prompt to request a specific format for suggested questions for easier parsing.
            contents: `${prompt}. Also provide 3 short follow-up questions the user might ask, each on a new line and starting with a single question mark '?'.`,
            config: {
                tools: [{ googleSearch: {} }],
                // FIX: Removed responseMimeType and responseSchema as they are not compatible with the googleSearch tool.
            },
        });

        const rawChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
        const sources: GroundingSource[] = rawChunks
            .map((chunk: any) => ({
                uri: chunk.web?.uri || '',
                title: chunk.web?.title || 'Untitled',
            }))
            .filter(source => source.uri);
        
        const uniqueSources = Array.from(new Map(sources.map(item => [item.uri, item])).values());
        
        let text = "Sorry, I couldn't process that request.";
        let suggestedQuestions: string[] = [];
        
        // FIX: Replaced JSON parsing with text parsing, as the response is not guaranteed to be JSON when using googleSearch tool.
        if (response.text) {
            const lines = response.text.split('\n');
            const answerLines: string[] = [];
            const questionLines: string[] = [];

            lines.forEach(line => {
                if (line.trim().startsWith('?')) {
                    questionLines.push(line.trim().substring(1).trim());
                } else {
                    answerLines.push(line);
                }
            });
            
            const answer = answerLines.join('\n').trim();
            if (answer) {
                text = answer;
            } else if (questionLines.length > 0) {
                text = ''; // Let UI show only suggested questions
            } else {
                // Neither answer nor questions found, use the full text
                text = response.text;
            }

            suggestedQuestions = questionLines;
        }

        return { text, sources: uniqueSources, suggestedQuestions };
    } catch (error) {
        console.error("Error getting grounded answer:", error);
        return { text: "An error occurred while fetching information. Please try again.", sources: [], suggestedQuestions: [] };
    }
};

export const textToSpeech = async (text: string, voice: VoiceId): Promise<string | null> => {
    try {
        const ai = getAi();
        const response: GenerateContentResponse = await ai.models.generateContent({
            model: "gemini-2.5-flash-preview-tts",
            contents: [{ parts: [{ text }] }],
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                    voiceConfig: {
                      prebuiltVoiceConfig: { voiceName: voice },
                    },
                },
            },
        });

        return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data || null;
    } catch (error) {
        console.error("Error generating speech:", error);
        return null;
    }
};
