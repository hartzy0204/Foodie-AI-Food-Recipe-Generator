import { OpenAI } from "openai";

const client = new OpenAI({
  baseURL: "https://router.huggingface.co/v1",
  apiKey: process.env.EXPO_PUBLIC_HF_KEY,
});

// Define a proper interface for the recipe
export interface Recipe {
  title: string;
  ingredients: string[];
  steps: string[];
  cookTime: string;
  servings: string;
}

// Function to validate recipe structure
const isValidRecipe = (obj: any): obj is Recipe => {
  return (
    obj &&
    typeof obj.title === "string" &&
    Array.isArray(obj.ingredients) &&
    obj.ingredients.every((ing: any) => typeof ing === "string") &&
    Array.isArray(obj.steps) &&
    obj.steps.every((step: any) => typeof step === "string") &&
    typeof obj.cookTime === "string" &&
    typeof obj.servings === "string"
  );
};

// Function to clean and parse JSON from potentially malformed responses
const safeJsonParse = (text: string): any => {
  try {
    // First try to parse directly
    return JSON.parse(text);
  } catch (firstError) {
    try {
      // If that fails, try to extract JSON from text that might contain markdown or other formatting
      const jsonMatch = text.match(/(\{[\s\S]*\})/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[1]);
      }

      // Try to handle common JSON formatting issues
      const sanitized = text
        .replace(/[\u2018\u2019]/g, "'") // Replace curly quotes with straight quotes
        .replace(/[\u201C\u201D]/g, '"') // Replace curly double quotes with straight quotes
        .replace(/(\w)'(\w)/g, '$1"$2') // Fix single quotes used in JSON keys/values
        .replace(/(\{|\,)\s*(\w+)\s*:/g, '$1"$2":') // Add quotes around unquoted keys
        .replace(/:\s*'([^']+)'/g, ':"$1"'); // Replace single quotes with double quotes in values

      return JSON.parse(sanitized);
    } catch (secondError) {
      console.error("All JSON parsing attempts failed:", text);
      throw new Error("Invalid JSON format received from API");
    }
  }
};

export const getRecipe = async (
  ingredients: string
): Promise<Recipe | null> => {
  try {
    const response = await client.chat.completions.create({
      model: "openai/gpt-oss-20b:fireworks-ai",
      messages: [
        {
          role: "user",
          content: `You are a helpful chef. 
If the input is a dish name${ingredients}, give the full recipe for that dish. 
If the input is a list of ingredients or a single ingredient, suggest a common dish that can be made from them.
Prioritize simple and quick recipes that can be made with common ingredients.
Proiritize Filipino dishes. 
Always respond in strict JSON format like this:

{
  "title": "Recipe Title",
  "ingredients": ["ingredient 1", "ingredient 2", "..."],
  "steps": ["Step 1", "Step 2", "..."],
  "cookTime": "XX minutes",
  "servings": "X"
}

If you cannot provide a recipe, return:
{
  "error": "Your error message here"
}`,
        },
      ],
      max_tokens: 1000,
    });

    const text = response.choices[0]?.message?.content?.trim() || "{}";

    // Parse the JSON response
    const parsed = safeJsonParse(text);

    // Check if it's an error response
    if (parsed.error) {
      console.error("API returned error:", parsed.error);
      return null;
    }

    // Validate the recipe structure
    if (!isValidRecipe(parsed)) {
      console.error("Invalid recipe structure:", parsed);
      return null;
    }

    return parsed;
  } catch (err) {
    console.error("Failed to fetch recipe:", err);
    throw err;
  }
};
