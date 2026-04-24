import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

export async function analyzeCartImage(imageBase64: string): Promise<{
  items: Array<{ name: string }>;
  confidence: number;
}> {
  const model = genAI.getGenerativeModel({ 
    model: "gemini-2.0-flash-lite",
    generationConfig: {
      responseMimeType: "application/json",
      temperature: 0.1,
    }
  });
  
  const imagePart = {
    inlineData: {
      data: imageBase64.replace(/^data:image\/\w+;base64,/, ''),
      mimeType: "image/jpeg"
    }
  };
  
  // Extremely concise prompt to save tokens, combined with JSON mode
  const prompt = `List grocery items in image. Output schema: {"items": [{"name": "string"}]}`;
  
  try {
    const result = await model.generateContent([imagePart, prompt]);
    const text = result.response.text();
    const parsed = JSON.parse(text);
    return { 
      items: Array.isArray(parsed.items) ? parsed.items : [], 
      confidence: 0.85 
    };
  } catch (error) {
    console.error("Gemini parsing error:", error);
    return { items: [], confidence: 0 };
  }
}