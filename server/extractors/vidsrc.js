import fetch from 'node-fetch';
import * as cheerio from 'cheerio';

const VIDSRC_DOMAINS = [
  'https://vidsrc.xyz',
  'https://vidsrc.in',
  'https://vidsrc.pm',
  'https://vidsrc.net'
];

export async function extractFromVidSrc(tmdbId, type = 'movie', season = 1, episode = 1) {
  const embedPath = type === 'movie'
    ? `/embed/movie/${tmdbId}`
    : `/embed/tv/${tmdbId}/${season}/${episode}`;

  const headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
  };

  // 모든 도메인에서 병렬로 시도
  const attempts = VIDSRC_DOMAINS.map(async (domain) => {
    const url = domain + embedPath;
    try {
      const resp = await fetch(url, {
        headers: { ...headers, Referer: domain + '/' },
        redirect: 'follow',
        timeout: 8000
      });
      const html = await resp.text();

      // m3u8 직접 검색
      const m3u8Match = html.match(/["'](https?:\/\/[^"']*\.m3u8[^"']*?)["']/i);
      if (m3u8Match) {
        return {
          streamUrl: m3u8Match[1],
          type: 'hls',
          server: domain,
          referer: url,
          subtitles: extractSubs(html)
        };
      }

      // iframe 추출 후 2단계 탐색
      const $ = cheerio.load(html);
      const iframeSrc = $('iframe').attr('src');
      if (iframeSrc) {
        const fullIframe = iframeSrc.startsWith('http') ? iframeSrc : domain + iframeSrc;
        const resp2 = await fetch(fullIframe, {
          headers: { ...headers, Referer: url },
          redirect: 'follow',
          timeout: 8000
        });
        const html2 = await resp2.text();

        const m3u8Match2 = html2.match(/["'](https?:\/\/[^"']*\.m3u8[^"']*?)["']/i);
        if (m3u8Match2) {
          return {
            streamUrl: m3u8Match2[1],
            type: 'hls',
            server: domain,
            referer: fullIframe,
            subtitles: extractSubs(html2)
          };
        }

        const fileMatch = html2.match(/file\s*:\s*["'](https?:\/\/[^"']+)["']/i);
        if (fileMatch) {
          return {
            streamUrl: fileMatch[1],
            type: fileMatch[1].includes('.m3u8') ? 'hls' : 'mp4',
            server: domain,
            referer: fullIframe,
            subtitles: extractSubs(html2)
          };
        }
      }

      throw new Error(`${domain}: 스트림 없음`);
    } catch (err) {
      throw err;
    }
  });

  // 가장 먼저 성공하는 것 사용
  try {
    return await Promise.any(attempts);
  } catch {
    throw new Error('VidSrc: 모든 도메인에서 추출 실패');
  }
}

function extractSubs(html) {
  const subs = [];
  const pattern = /["'](https?:\/\/[^"']*\.(vtt|srt)[^"']*?)["']/gi;
  let match;
  while ((match = pattern.exec(html)) !== null) {
    subs.push({ url: match[1], lang: 'unknown' });
  }
  return subs;
}
