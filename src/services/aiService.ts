import { GoogleGenAI } from "@google/genai";
import { Idea } from "../types";

export class AIService {
  private ai: GoogleGenAI;

  constructor() {
    this.ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY as string });
  }

  async generateIdea(inspiration: Idea[]): Promise<{ text: string, tags: string[] }> {
    // Limit inspiration to avoid token limits, pick a diverse sample if many
    const sampleSize = 10;
    const sample = inspiration
      .sort(() => 0.5 - Math.random())
      .slice(0, sampleSize)
      .map(i => i.text)
      .filter(t => t.trim().length > 0);

    const prompt = `You are a creative brainstorming assistant. 
    Based on the following ideas from a user's collection, generate ONE new, unique, and inspiring idea.
    
    Collection context:
    ${sample.map((text, idx) => `${idx + 1}. ${text}`).join('\n')}
    
    Requirements:
    - The new idea should be related in spirit or theme but distinct from the existing ones.
    - Keep it concise (1-3 sentences).
    - Suggest 2-4 short, relevant tags for this idea.
    - Return the result in JSON format with "text" and "tags" properties.`;

    const response = await this.ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json"
      }
    });

    try {
      const result = JSON.parse(response.text || "{}");
      return { 
        text: result.text || "Failed to generate an idea.",
        tags: Array.isArray(result.tags) ? result.tags.map((t: string) => t.toLowerCase()) : []
      };
    } catch (e) {
      return { text: response.text || "Failed to generate an idea.", tags: [] };
    }
  }
}

export const aiService = new AIService();
