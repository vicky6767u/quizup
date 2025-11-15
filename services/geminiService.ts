

import { GoogleGenAI, Type } from "@google/genai";
import type { Question } from '../types';

if (!process.env.API_KEY) {
  console.warn("API_KEY environment variable not set. Gemini API calls will fail.");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

export const generateQuizQuestions = async (category: string, numberOfQuestions: number = 5): Promise<Question[] | null> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Generate ${numberOfQuestions} multiple-choice quiz questions about ${category}. Each question should have 4 options and one correct answer.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            questions: {
              type: Type.ARRAY,
              description: "An array of quiz questions.",
              items: {
                type: Type.OBJECT,
                properties: {
                  question: {
                    type: Type.STRING,
                    description: "The quiz question text."
                  },
                  options: {
                    type: Type.ARRAY,
                    description: "An array of 4 possible answers.",
                    items: {
                      type: Type.STRING
                    }
                  },
                  correctAnswer: {
                    type: Type.STRING,
                    description: "The correct answer from the options list."
                  }
                },
                required: ["question", "options", "correctAnswer"],
              }
            }
          },
          required: ["questions"],
        },
      },
    });

    // Fix: The response from the Gemini API might not be perfectly formed JSON.
    // It's safer to parse it inside a try-catch block and validate the structure.
    const jsonText = response.text?.trim();
    if (!jsonText) {
      console.error("Empty response received from Gemini API.");
      return null;
    }
    
    let parsed;
    try {
        parsed = JSON.parse(jsonText);
    } catch (parseError) {
        console.error("Failed to parse JSON from Gemini API:", parseError);
        console.error("Received text:", jsonText);
        return null;
    }
    
    // Validate the structure of the response
    if (parsed && Array.isArray(parsed.questions)) {
      return parsed.questions as Question[];
    } else {
      console.error("Invalid format received from Gemini API:", parsed);
      return null;
    }
  } catch (error) {
    console.error("Error generating quiz questions:", error);
    return null;
  }
};