/**
 * Groq Service - AI inference using Groq API directly from browser
 * Handles summarization, chat, and analysis
 * Works with OR without transcript (uses metadata for music videos etc.)
 */

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const DEFAULT_MODEL = 'llama-3.3-70b-versatile';

export interface SummaryResult {
  summary: string;
  keyPoints: string[];
  topics: string[];
  sentiment: string;
}

/**
 * Make a request to Groq API
 */
async function groqRequest(
  apiKey: string,
  messages: Array<{ role: string; content: string }>,
  model: string = DEFAULT_MODEL,
  temperature: number = 0.7,
  maxTokens: number = 4096,
  stream: boolean = false
): Promise<any> {
  const response = await fetch(GROQ_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature,
      max_tokens: maxTokens,
      stream,
    }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error?.message || `API request failed with status ${response.status}`);
  }

  return response;
}

/**
 * Generate a single response from Groq
 */
export async function generateResponse(
  apiKey: string,
  prompt: string,
  systemPrompt?: string,
  model?: string,
  temperature: number = 0.7
): Promise<string> {
  const messages: Array<{ role: string; content: string }> = [];

  if (systemPrompt) {
    messages.push({ role: 'system', content: systemPrompt });
  }
  messages.push({ role: 'user', content: prompt });

  const response = await groqRequest(apiKey, messages, model, temperature);
  const data = await response.json();
  return data.choices[0].message.content;
}

/**
 * Stream a response from Groq
 */
export async function streamResponse(
  apiKey: string,
  messages: Array<{ role: string; content: string }>,
  onChunk: (chunk: string) => void,
  onComplete: () => void,
  onError: (error: string) => void,
  model?: string,
  temperature: number = 0.7
): Promise<void> {
  try {
    const response = await groqRequest(apiKey, messages, model, temperature, 4096, true);

    const reader = response.body?.getReader();
    if (!reader) throw new Error('No reader available');

    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.slice(6).trim();
          if (data === '[DONE]') {
            onComplete();
            return;
          }
          try {
            const parsed = JSON.parse(data);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) {
              onChunk(content);
            }
          } catch {
            // Skip invalid JSON
          }
        }
      }
    }
    onComplete();
  } catch (error: any) {
    onError(error.message || 'Stream failed');
  }
}

/**
 * Summarize a YouTube video
 * Works with transcript OR just metadata (title, channel, description)
 */
export async function summarizeVideo(
  apiKey: string,
  transcript: string,
  title: string,
  summaryType: string = 'detailed',
  channel?: string,
  description?: string,
  hasTranscript: boolean = true
): Promise<SummaryResult> {
  const systemPrompt = `You are a helpful assistant that summarizes YouTube videos. You give clear, natural, human-readable summaries. Always respond with valid JSON only. Do NOT use markdown code blocks.`;

  let userPrompt: string;

  if (hasTranscript && transcript.length > 50) {
    // HAS TRANSCRIPT - use it for detailed analysis
    const truncatedTranscript = transcript.substring(0, 12000);

    if (summaryType === 'brief') {
      userPrompt = `Summarize this YouTube video in 2-3 simple sentences. Be natural and direct.

Title: ${title}
Channel: ${channel || 'Unknown'}
${description ? `Description: ${description.substring(0, 500)}` : ''}

Transcript:
${truncatedTranscript}

Respond with ONLY this JSON (no markdown, no code blocks):
{"summary": "Your short natural summary here", "key_points": ["point 1", "point 2", "point 3"], "topics": ["topic1"], "sentiment": "positive/neutral/negative"}`;
    } else if (summaryType === 'bullet_points') {
      userPrompt = `Extract key points from this video as a bullet list.

Title: ${title}
Channel: ${channel || 'Unknown'}

Transcript:
${truncatedTranscript}

Respond with ONLY this JSON:
{"summary": "One sentence overview", "key_points": ["point 1", "point 2", "point 3", "point 4", "point 5"], "topics": ["topic1"], "sentiment": "positive/neutral/negative"}`;
    } else {
      userPrompt = `Provide a detailed but readable summary of this video.

Title: ${title}
Channel: ${channel || 'Unknown'}
${description ? `Description: ${description.substring(0, 500)}` : ''}

Transcript:
${truncatedTranscript}

Include: what the video is about, key points, examples mentioned, and conclusions.

Respond with ONLY this JSON:
{"summary": "Your detailed summary here. Use \\n for paragraph breaks.", "key_points": ["key point 1", "key point 2", "key point 3", "key point 4", "key point 5"], "topics": ["topic1", "topic2"], "sentiment": "positive/neutral/negative"}`;
    }
  } else {
    // NO TRANSCRIPT (music videos, etc.) - use metadata only
    userPrompt = `This YouTube video does not have subtitles/transcript available. Based ONLY on the video title, channel name, and description, tell me what this video likely is.

Title: ${title}
Channel: ${channel || 'Unknown'}
${description ? `Description: ${description.substring(0, 1000)}` : 'Description: Not available'}

Give a short, natural summary of what this video is. For example, if it's a music video, say it's a music video by that artist. If it's a playlist, mention that. Be specific and use the actual title and artist name.

Respond with ONLY this JSON:
{"summary": "Your natural summary based on the title and channel", "key_points": ["point 1", "point 2", "point 3"], "topics": ["topic1"], "sentiment": "positive/neutral/negative"}`;
  }

  try {
    const response = await generateResponse(apiKey, userPrompt, systemPrompt, undefined, 0.3);

    // Parse JSON from response
    let jsonStr = response.trim();
    if (jsonStr.startsWith('```')) {
      jsonStr = jsonStr.replace(/^```(?:json)?\n?/, '').replace(/\n?```$/, '');
    }

    const result = JSON.parse(jsonStr);
    return {
      summary: result.summary || 'Could not generate summary',
      keyPoints: result.key_points || [],
      topics: result.topics || [],
      sentiment: result.sentiment || 'neutral',
    };
  } catch {
    // If JSON parsing fails, try a simpler approach
    try {
      const simplePrompt = hasTranscript
        ? `In 2-3 sentences, what is this video about?\n\nTitle: ${title}\nChannel: ${channel}\n\nTranscript excerpt: ${transcript.substring(0, 3000)}`
        : `Based on this YouTube video title and channel, what is this video? Be specific.\n\nTitle: ${title}\nChannel: ${channel}\n${description ? `Description: ${description.substring(0, 500)}` : ''}`;

      const response = await generateResponse(
        apiKey,
        simplePrompt,
        'You summarize YouTube videos. Reply with plain text only, 2-4 sentences.',
        undefined,
        0.3
      );
      return {
        summary: response,
        keyPoints: [],
        topics: [],
        sentiment: 'neutral',
      };
    } catch (finalError: any) {
      return {
        summary: `Could not generate summary: ${finalError.message}`,
        keyPoints: [],
        topics: [],
        sentiment: 'neutral',
      };
    }
  }
}

/**
 * Chat about a video using streaming
 */
export async function streamChat(
  apiKey: string,
  question: string,
  transcript: string,
  title: string,
  summary: string,
  channel: string | undefined,
  hasTranscript: boolean,
  chatHistory: Array<{ role: string; content: string }>,
  onChunk: (chunk: string) => void,
  onComplete: () => void,
  onError: (error: string) => void
): Promise<void> {
  let contextInfo: string;

  if (hasTranscript && transcript.length > 50) {
    contextInfo = `You have access to the full transcript of this YouTube video.

Video Title: ${title}
Channel: ${channel || 'Unknown'}

Summary: ${summary}

Transcript:
${transcript.substring(0, 8000)}`;
  } else {
    contextInfo = `This video does not have a transcript available. You can only answer based on the video metadata.

Video Title: ${title}
Channel: ${channel || 'Unknown'}

Summary: ${summary}

Note: Since there is no transcript, answer based on the title, channel, and your general knowledge about this content. Be honest if you don't have specific details from the video.`;
  }

  const systemPrompt = `You are a friendly AI assistant that helps users understand YouTube videos. Answer questions naturally and conversationally.

${contextInfo}

Be helpful, specific, and honest about what you know and don't know.`;

  const messages: Array<{ role: string; content: string }> = [
    { role: 'system', content: systemPrompt },
    ...chatHistory.slice(-10),
    { role: 'user', content: question },
  ];

  await streamResponse(apiKey, messages, onChunk, onComplete, onError);
}

/**
 * Test if the API key is valid
 */
export async function testApiKey(apiKey: string): Promise<boolean> {
  try {
    const response = await groqRequest(
      apiKey,
      [{ role: 'user', content: 'Say "ok" only.' }],
      undefined,
      0,
      10
    );
    return response.ok;
  } catch {
    return false;
  }
}
