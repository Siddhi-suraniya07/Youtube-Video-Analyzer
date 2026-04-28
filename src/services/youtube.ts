/**
 * YouTube Service - Extract video info and transcript directly in browser
 * Uses YouTube's internal APIs and noembed for metadata
 * Handles music videos and videos without subtitles gracefully
 */

export interface VideoInfo {
  videoId: string;
  title: string;
  channel: string;
  thumbnailUrl: string;
  description: string;
  transcript: string;
  transcriptSegments: TranscriptSegment[];
  hasTranscript: boolean;
}

export interface TranscriptSegment {
  start: number;
  duration: number;
  text: string;
}

/**
 * Extract video ID from various YouTube URL formats
 */
export function extractVideoId(url: string): string | null {
  const patterns = [
    /(?:youtube\.com\/watch\?.*v=)([a-zA-Z0-9_-]{11})/,
    /(?:youtu\.be\/)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/v\/)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
    /^([a-zA-Z0-9_-]{11})$/,
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}

/**
 * Get video metadata using noembed (no API key needed)
 */
export async function getVideoMetadata(videoId: string): Promise<{ title: string; author: string; description: string }> {
  try {
    const response = await fetch(`https://noembed.com/embed?url=https://www.youtube.com/watch?v=${videoId}`);
    const data = await response.json();
    return {
      title: data.title || 'Unknown Title',
      author: data.author_name || 'Unknown Channel',
      description: data.description || '',
    };
  } catch {
    return { title: 'Unknown Title', author: 'Unknown Channel', description: '' };
  }
}

/**
 * Fetch the raw YouTube page HTML and extract player response
 */
async function fetchVideoPageData(videoId: string): Promise<any> {
  try {
    const response = await fetch(`https://www.youtube.com/watch?v=${videoId}`, {
      headers: {
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });
    const html = await response.text();

    // Try to extract ytInitialPlayerResponse
    const playerMatch = html.match(/var ytInitialPlayerResponse\s*=\s*(\{.+?\});\s*var\s/s);
    if (playerMatch) {
      try {
        return JSON.parse(playerMatch[1]);
      } catch { /* fall through */ }
    }

    // Alternative: look for captions in the page
    const captionsMatch = html.match(/"captions":\s*(\{.+?\}),\s*"videoDetails"/s);
    if (captionsMatch) {
      try {
        return { captions: JSON.parse(captionsMatch[1]) };
      } catch { /* fall through */ }
    }

    return null;
  } catch {
    return null;
  }
}

/**
 * Get video transcript using YouTube's internal timedtext API
 * Returns empty array if no captions available (common for music videos)
 */
export async function getVideoTranscript(videoId: string): Promise<TranscriptSegment[]> {
  try {
    const pageData = await fetchVideoPageData(videoId);
    if (!pageData) return [];

    // Find caption tracks
    const captionTracks =
      pageData?.captions?.playerCaptionsTracklistRenderer?.captionTracks ||
      pageData?.playerCaptionsTracklistRenderer?.captionTracks;

    if (!captionTracks || captionTracks.length === 0) {
      // No captions available (music videos, etc.)
      return [];
    }

    // Find best caption track: prefer English manual, then English auto, then any
    let track =
      captionTracks.find((t: any) => t.languageCode === 'en' && !t.kind) ||
      captionTracks.find((t: any) => t.languageCode === 'en') ||
      captionTracks.find((t: any) => t.languageCode?.startsWith('en')) ||
      captionTracks[0];

    if (!track?.baseUrl) return [];

    // Fetch caption data
    const captionUrl = track.baseUrl.includes('fmt=json3')
      ? track.baseUrl
      : track.baseUrl + '&fmt=json3';

    const captionResponse = await fetch(captionUrl);
    if (!captionResponse.ok) return [];

    const captionData = await captionResponse.json();

    // Parse segments
    const segments: TranscriptSegment[] = (captionData.events || [])
      .filter((e: any) => e.segs && e.segs.length > 0)
      .map((e: any) => ({
        start: (e.tStartMs || 0) / 1000,
        duration: (e.dDurationMs || 0) / 1000,
        text: e.segs.map((s: any) => s.utf8 || '').join('').trim(),
      }))
      .filter((s: TranscriptSegment) => s.text.length > 0);

    return segments;
  } catch (error) {
    console.error('Transcript extraction error:', error);
    return [];
  }
}

/**
 * Convert transcript segments to plain text
 */
export function segmentsToText(segments: TranscriptSegment[]): string {
  return segments.map((s) => s.text).join(' ');
}

/**
 * Process a YouTube video URL and return all info
 * Does NOT throw if transcript is missing - handles music videos gracefully
 */
export async function processYouTubeVideo(url: string): Promise<VideoInfo> {
  const videoId = extractVideoId(url);
  if (!videoId) {
    throw new Error('Invalid YouTube URL. Please provide a valid YouTube video link.');
  }

  // Get metadata and transcript in parallel
  const [metadata, segments] = await Promise.all([
    getVideoMetadata(videoId),
    getVideoTranscript(videoId),
  ]);

  const transcript = segmentsToText(segments);
  const hasTranscript = transcript.trim().length > 20; // At least some real content

  return {
    videoId,
    title: metadata.title,
    channel: metadata.author,
    thumbnailUrl: `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`,
    description: metadata.description,
    transcript: transcript || '',
    transcriptSegments: segments,
    hasTranscript,
  };
}
