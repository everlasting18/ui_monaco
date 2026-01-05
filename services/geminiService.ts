import { GoogleGenAI } from "@google/genai";

// Helper to safely get the AI instance.
// We move initialization inside functions to prevent the app from crashing 
// on load if process.env is undefined or the key is missing in the browser.
const getAI = () => {
  // Accessing process.env.API_KEY safely. 
  // In a real build, process.env is replaced. In browser shim, we rely on window.process.
  // We use a try-catch to safely fallback to window.process if the global var fails.
  let apiKey = '';
  try {
    apiKey = process.env.API_KEY;
  } catch (e) {
    // Fallback if 'process' is not defined in the scope
    if (typeof window !== 'undefined' && (window as any).process) {
        apiKey = (window as any).process.env.API_KEY;
    }
  }

  if (!apiKey) {
    throw new Error("API Key is missing. Please check your configuration.");
  }
  return new GoogleGenAI({ apiKey: apiKey });
};

export const analyzeCodeHook = async (code: string, filename: string): Promise<string> => {
  try {
    const ai = getAI();
    const model = 'gemini-3-flash-preview';
    const prompt = `
      You are an expert Backend Engineer reviewing a JavaScript hook file named "${filename}".
      
      Code:
      \`\`\`javascript
      ${code}
      \`\`\`

      Please provide a brief analysis in Markdown format:
      1. What this code does (1 sentence).
      2. Potential bugs or security risks (if any).
      3. One suggestion for improvement.
      
      Keep it concise and professional.
    `;

    const response = await ai.models.generateContent({
      model: model,
      contents: prompt,
    });

    return response.text || "No response generated.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return `Error analyzing code: ${error instanceof Error ? error.message : 'Unknown error'}`;
  }
};

export const generateDocumentation = async (code: string): Promise<string> => {
    try {
        const ai = getAI();
        const response = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: `Generate a JSDoc comment block for the following code. Return ONLY the code block.\n\n${code}`
        });
        return response.text || "";
    } catch (error) {
        console.error("Gemini API Error:", error);
        return "";
    }
}