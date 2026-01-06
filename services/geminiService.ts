import { GoogleGenAI } from "@google/genai";

// Helper to safely get the AI instance.
// We move initialization inside functions to prevent the app from crashing 
// on load if process.env is undefined or the key is missing in the browser.
const getAI = () => {
  // Accessing process.env.GEMINI_API_KEY safely. 
  // In a real build, process.env is replaced. In browser shim, we rely on window.process.
  // We use a try-catch to safely fallback to window.process if the global var fails.
  let apiKey = '';
  try {
    apiKey = process.env.GEMINI_API_KEY;
  } catch (e) {
    // Fallback if 'process' is not defined in the scope
    if (typeof window !== 'undefined' && (window as any).process) {
        apiKey = (window as any).process.env.GEMINI_API_KEY;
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
    const model = 'gemini-2.5-flash-lite';
 const prompt = `
  You are a Senior PocketBase Backend Expert. Review this Server-Side Hook/Route: "${filename}".
  Reference: https://pocketbase.io/docs/js-routing/

  Context: This code runs in the embedded JS VM (goja) inside PocketBase.
  Code:
  \`\`\`javascript
  ${code}
  \`\`\`

  Analyze based on PocketBase JSVM specifics:
  1. **Middleware & Auth**: Is it using '$apis.requireAuth()' or '$apis.requireAdminAuth()' correctly? Check 'e.auth' or 'e.requestInfo().auth' for guest handling.
  2. **SDK vs JSVM**: Ensure it's not confusing Client SDK syntax (pb.collection) with Server-side syntax ($app.dao().findRecordById...).
  3. **Data Access**: Check for proper use of 'e.bindBody()' for input and 'e.json()' for output. Is 'e.next()' called in hooks?
  4. **Performance**: Are DB queries using '$app.dao()' efficiently? Identify any potential race conditions or unhandled exceptions that could crash the hook.

  Response format:
  - **Summary**: (One concise sentence).
  - **Security & Logic Risks**: (List PocketBase-specific vulnerabilities or SDK misuses).
  - **Optimization**: (One suggestion to improve performance or stability).
`;

    const response = await ai.models.generateContent({
      model: model,
      contents: prompt,
    });

    return response.text || "No response generated.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return `Error: ${error instanceof Error ? error.message : 'Unknown'}`;
  }
};

export const generateDocumentation = async (code: string): Promise<string> => {
    try {
        const ai = getAI();
    const prompt = `
  Act as a Technical Lead. Generate a JSDoc block for this PocketBase Route/Hook.
  
  Instructions:
  - Identify the **HTTP Method** and **Path** (from routerAdd).
  - List **Path Parameters** (e.g., {id}) and **Body Fields** expected in 'e.bindBody()'.
  - Document the **Auth Requirement** (Guest, User, or Admin).
  - Specify the **Response Type** (JSON structure returned via e.json).
  - Return ONLY the JSDoc comment block.

  Code:
  ${code}
`;
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-lite',
            contents: prompt
        });
        return response.text || "";
    } catch (error) {
        console.error("Gemini API Error:", error);
        return "";
    }
}