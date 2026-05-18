// lib/geminiTextChat.ts
// For text-only interaction using Gemini REST API with function calling

import { PatientData, patientToolDefinitions, executeTool, buildSystemPrompt } from './patientTools';

interface GeminiMessage {
  role: 'user' | 'model';
  parts: Array<{ text?: string; functionCall?: Record<string, unknown>; functionResponse?: Record<string, unknown> }>;
}

export async function sendTextToGemini(
  userMessage: string,
  history: GeminiMessage[],
  patientData: PatientData,
  apiKey: string
): Promise<{ text: string; updatedHistory: GeminiMessage[] }> {
  const systemPrompt = buildSystemPrompt(patientData);
  
  const newHistory: GeminiMessage[] = [
    ...history,
    { role: 'user', parts: [{ text: userMessage }] }
  ];

  let currentHistory = [...newHistory];
  let finalText = '';
  let iterations = 0;
  const maxIterations = 5;

  while (iterations < maxIterations) {
    iterations++;
    
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: systemPrompt }] },
          contents: currentHistory,
          tools: [{ function_declarations: patientToolDefinitions }],
          generation_config: {
            temperature: 0.7,
            max_output_tokens: 1024
          }
        })
      }
    );

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`Gemini API error: ${err}`);
    }

    const data = await response.json();
    const candidate = data.candidates?.[0];
    if (!candidate) throw new Error('No response from Gemini');

    const parts = candidate.content?.parts || [];
    const modelMessage: GeminiMessage = { role: 'model', parts };
    currentHistory = [...currentHistory, modelMessage];

    // Check for function calls
    const functionCallParts = parts.filter((p: Record<string, unknown>) => p.functionCall);
    
    if (functionCallParts.length === 0) {
      // No more function calls — extract text
      finalText = parts
        .filter((p: Record<string, unknown>) => p.text)
        .map((p: Record<string, unknown>) => p.text)
        .join('');
      break;
    }

    // Execute function calls and add results
    const functionResponseParts = functionCallParts.map((part: Record<string, unknown>) => {
      const fc = part.functionCall as Record<string, unknown>;
      const result = executeTool(fc.name as string, (fc.args as Record<string, unknown>) || {}, patientData);
      return {
        functionResponse: {
          name: fc.name,
          response: { output: JSON.stringify(result) }
        }
      };
    });

    currentHistory = [...currentHistory, { role: 'user', parts: functionResponseParts }];
  }

  return { text: finalText, updatedHistory: currentHistory };
}
