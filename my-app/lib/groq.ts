import Groq from 'groq-sdk';

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

const MAX_RETRIES = parseInt(process.env.QUEUE_RETRY_ATTEMPTS || '3');
const TIMEOUT_MS = parseInt(process.env.ANALYSIS_TIMEOUT_MS || '30000');

export async function analyzeImageWithGroq(
  base64Image: string,
  systemPrompt: string,
  retryCount = 0
): Promise<string> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

    const response = await groq.chat.completions.create(
      {
        model: 'meta-llama/llama-4-scout-17b-16e-instruct',
        messages: [
          {
            role: 'system',
            content: systemPrompt,
          },
          {
            role: 'user',
            content: [
              {
                type: 'image_url',
                image_url: {
                  url: `data:image/jpeg;base64,${base64Image}`,
                },
              },
            ],
          },
        ],
        temperature: 0.3,
        max_tokens: 1024,
        response_format: { type: 'json_object' },
      },
      {
        signal: controller.signal,
      }
    );

    clearTimeout(timeoutId);

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error('Empty response from Groq API');
    }

    return content;
  } catch (error) {
    if (retryCount < MAX_RETRIES) {
      console.log(`Retrying image analysis (attempt ${retryCount + 1}/${MAX_RETRIES})...`);
      await new Promise(resolve => setTimeout(resolve, 1000 * (retryCount + 1)));
      return analyzeImageWithGroq(base64Image, systemPrompt, retryCount + 1);
    }
    throw error;
  }
}

export async function generateSummaryWithGroq(
  prompt: string,
  model: 'openai/gpt-oss-120b' | 'llama-3.3-70b-versatile',
  retryCount = 0
): Promise<string> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

    const response = await groq.chat.completions.create(
      {
        model,
        messages: [
          {
            role: 'system',
            content: 'You are a hackathon progress evaluator. Respond only with valid JSON.',
          },
          {
            role: 'user',
            content: prompt,
          },
        ],
        temperature: 0.4,
        max_tokens: 2048,
        response_format: { type: 'json_object' },
      },
      {
        signal: controller.signal,
      }
    );

    clearTimeout(timeoutId);

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error('Empty response from Groq API');
    }

    return content;
  } catch (error) {
    if (retryCount < MAX_RETRIES) {
      console.log(`Retrying summary generation with ${model} (attempt ${retryCount + 1}/${MAX_RETRIES})...`);
      await new Promise(resolve => setTimeout(resolve, 1000 * (retryCount + 1)));
      return generateSummaryWithGroq(prompt, model, retryCount + 1);
    }
    throw error;
  }
}