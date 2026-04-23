import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

export async function analyzeReceipt(imageBase64: string): Promise<{
  items: Array<{ name: string; estimatedPrice?: number }>;
  confidence: number;
}> {
  const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash-lite" });
  
  const imagePart = {
    inlineData: {
      data: imageBase64.replace(/^data:image\/\w+;base64,/, ''),
      mimeType: "image/jpeg"
    }
  };
  
  const prompt = `You are a grocery receipt analyzer. Analyze this image and extract all grocery items visible. 
  For each item, provide:
  - name: The product name
  - estimatedPrice: The price if visible (in CAD)
  
  Return a JSON array of items found. Focus on recognizable grocery products.`;
  
  const result = await model.generateContent([imagePart, prompt]);
  const response = result.response;
  const text = response.text();
  
  // Parse the JSON response
  try {
    const items = JSON.parse(text.replace(/```json\n?|\n?```/g, ''));
    return { items, confidence: 0.85 };
  } catch {
    return { items: [], confidence: 0 };
  }
}