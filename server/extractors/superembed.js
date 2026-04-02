import fetch from 'node-fetch';

const API_BASE = 'https://seapi.link';

export async function extractFromSuperEmbed(tmdbId, type = 'movie', season = 1, episode = 1) {
  let apiUrl;

  if (type === 'movie') {
    apiUrl = `${API_BASE}/?type=tmdb&id=${tmdbId}&max_results=3`;
  } else {
    apiUrl = `${API_BASE}/?type=tmdb&id=${tmdbId}&season=${season}&episode=${episode}&max_results=3`;
  }

  const headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    'Accept': 'application/json'
  };

  const resp = await fetch(apiUrl, { headers, timeout: 10000 });
  const data = await resp.json();

  if (!data || data.length === 0) {
    throw new Error('SuperEmbed: 결과 없음');
  }

  // 각 결과에서 실제 스트림 URL 추출 시도
  for (const item of data) {
    if (item.link) {
      try {
        const streamData = await resolveStreamUrl(item.link);
        if (streamData) {
          return {
            streamUrl: streamData.url,
            type: streamData.type,
            quality: item.quality || 'HD',
            server: item.server || 'unknown',
            referer: item.link,
            subtitles: []
          };
        }
      } catch (e) {
        continue;
      }
    }
  }

  // 직접 추출 실패 시 첫 번째 링크 반환
  if (data[0] && data[0].link) {
    return {
      streamUrl: data[0].link,
      type: 'embed',
      quality: data[0].quality || 'HD',
      referer: API_BASE,
      subtitles: []
    };
  }

  throw new Error('SuperEmbed: 스트림 추출 실패');
}

async function resolveStreamUrl(pageUrl) {
  try {
    const resp = await fetch(pageUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Referer': 'https://seapi.link/'
      },
      redirect: 'follow',
      timeout: 8000
    });
    const html = await resp.text();

    // m3u8 패턴
    const m3u8Match = html.match(/["'](https?:\/\/[^"']*\.m3u8[^"']*?)["']/i);
    if (m3u8Match) return { url: m3u8Match[1], type: 'hls' };

    // mp4 패턴
    const mp4Match = html.match(/["'](https?:\/\/[^"']*\.mp4[^"']*?)["']/i);
    if (mp4Match) return { url: mp4Match[1], type: 'mp4' };

    // file: 패턴
    const fileMatch = html.match(/file\s*:\s*["'](https?:\/\/[^"']+)["']/i);
    if (fileMatch) {
      const url = fileMatch[1];
      return { url, type: url.includes('.m3u8') ? 'hls' : 'mp4' };
    }

    return null;
  } catch {
    return null;
  }
}
