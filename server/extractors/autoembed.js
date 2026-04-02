import fetch from 'node-fetch';
import * as cheerio from 'cheerio';

const BASE = 'https://player.autoembed.cc';

export async function extractFromAutoEmbed(tmdbId, type = 'movie', season = 1, episode = 1) {
  const embedPath = type === 'movie'
    ? `/embed/movie/${tmdbId}`
    : `/embed/tv/${tmdbId}/${season}/${episode}`;

  const embedUrl = BASE + embedPath;

  const headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Referer': BASE + '/',
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
  };

  // 1단계: 임베드 페이지에서 실제 플레이어 URL 추출
  const resp = await fetch(embedUrl, { headers, redirect: 'follow', timeout: 10000 });
  const html = await resp.text();

  // m3u8 URL 직접 검색
  let m3u8Match = html.match(/["'](https?:\/\/[^"']*\.m3u8[^"']*?)["']/i);
  if (m3u8Match) {
    return {
      streamUrl: m3u8Match[1],
      type: 'hls',
      referer: embedUrl,
      subtitles: extractSubtitles(html)
    };
  }

  // iframe 소스 추출 후 재귀적 탐색
  const $ = cheerio.load(html);
  const iframeSrc = $('iframe').attr('src');

  if (iframeSrc) {
    const fullUrl = iframeSrc.startsWith('http') ? iframeSrc : BASE + iframeSrc;
    const resp2 = await fetch(fullUrl, {
      headers: { ...headers, Referer: embedUrl },
      redirect: 'follow',
      timeout: 10000
    });
    const html2 = await resp2.text();

    m3u8Match = html2.match(/["'](https?:\/\/[^"']*\.m3u8[^"']*?)["']/i);
    if (m3u8Match) {
      return {
        streamUrl: m3u8Match[1],
        type: 'hls',
        referer: fullUrl,
        subtitles: extractSubtitles(html2)
      };
    }

    // file: "..." 패턴
    const fileMatch = html2.match(/file\s*:\s*["'](https?:\/\/[^"']+)["']/i);
    if (fileMatch) {
      return {
        streamUrl: fileMatch[1],
        type: fileMatch[1].includes('.m3u8') ? 'hls' : 'mp4',
        referer: fullUrl,
        subtitles: extractSubtitles(html2)
      };
    }
  }

  throw new Error('AutoEmbed: 스트림 URL을 찾을 수 없음');
}

function extractSubtitles(html) {
  const subs = [];
  const subPattern = /["'](https?:\/\/[^"']*\.(vtt|srt)[^"']*?)["']/gi;
  let match;
  while ((match = subPattern.exec(html)) !== null) {
    subs.push({ url: match[1], lang: 'unknown' });
  }
  return subs;
}
