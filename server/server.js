import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { extractFromAutoEmbed } from './extractors/autoembed.js';
import { extractFromSuperEmbed } from './extractors/superembed.js';
import { extractFromVidSrc } from './extractors/vidsrc.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 8080;

// 정적 파일 서빙
app.use(express.static(path.join(__dirname, '..', 'public')));
app.use(cors());
app.use(express.json());

// 캐시 (메모리) - 속도 향상
const streamCache = new Map();
const CACHE_TTL = 30 * 60 * 1000; // 30분

function getCacheKey(tmdbId, type, season, episode) {
  return `${type}-${tmdbId}-${season || 0}-${episode || 0}`;
}

// 스트림 추출 API
app.get('/api/stream', async (req, res) => {
  const { tmdb_id, type = 'movie', season = 1, episode = 1 } = req.query;

  if (!tmdb_id) {
    return res.status(400).json({ success: false, error: 'tmdb_id 필수' });
  }

  const cacheKey = getCacheKey(tmdb_id, type, season, episode);

  // 캐시 확인
  if (streamCache.has(cacheKey)) {
    const cached = streamCache.get(cacheKey);
    if (Date.now() - cached.timestamp < CACHE_TTL) {
      console.log(`📦 캐시 히트: ${cacheKey}`);
      return res.json({ success: true, ...cached.data, cached: true });
    }
    streamCache.delete(cacheKey);
  }

  console.log(`🔍 스트림 추출 시작: ${type} ${tmdb_id} S${season}E${episode}`);

  // 소스별 병렬 추출 (가장 빠른 것 사용)
  const extractors = [
    { name: 'AutoEmbed', fn: extractFromAutoEmbed },
    { name: 'SuperEmbed', fn: extractFromSuperEmbed },
    { name: 'VidSrc', fn: extractFromVidSrc }
  ];

  const results = await Promise.allSettled(
    extractors.map(async (ext) => {
      const startTime = Date.now();
      try {
        const result = await ext.fn(tmdb_id, type, season, episode);
        const elapsed = Date.now() - startTime;
        console.log(`  ✅ ${ext.name}: ${elapsed}ms`);
        return { source: ext.name, ...result, elapsed };
      } catch (err) {
        const elapsed = Date.now() - startTime;
        console.log(`  ❌ ${ext.name}: ${elapsed}ms - ${err.message}`);
        throw err;
      }
    })
  );

  // 성공한 결과 수집
  const successful = results
    .filter(r => r.status === 'fulfilled' && r.value.streamUrl)
    .map(r => r.value)
    .sort((a, b) => a.elapsed - b.elapsed); // 빠른 순 정렬

  if (successful.length === 0) {
    // 폴백: 임베드 URL 제공
    const embedUrl = `https://player.autoembed.cc/embed/${type}/${tmdb_id}${type === 'tv' ? `/${season}/${episode}` : ''}`;
    return res.json({
      success: true,
      mode: 'embed',
      embedUrl,
      sources: [],
      message: '직접 스트림 추출 실패 — 임베드 모드로 전환'
    });
  }

  const data = {
    mode: 'hls',
    primary: successful[0],
    sources: successful,
    totalSources: successful.length
  };

  // 캐시 저장
  streamCache.set(cacheKey, { data, timestamp: Date.now() });

  res.json({ success: true, ...data });
});

// m3u8 프록시 (CORS 우회)
app.get('/api/proxy/m3u8', async (req, res) => {
  const { url, referer } = req.query;
  if (!url) return res.status(400).send('url 필수');

  try {
    const fetch = (await import('node-fetch')).default;
    const headers = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      'Accept': '*/*',
      'Origin': referer || 'https://player.autoembed.cc',
      'Referer': referer || 'https://player.autoembed.cc/'
    };

    const response = await fetch(url, { headers, redirect: 'follow' });
    let body = await response.text();

    // m3u8 내부 상대 URL을 절대 URL로 변환
    const baseUrl = url.substring(0, url.lastIndexOf('/') + 1);
    body = body.replace(/^(?!#)([\w\-\.\/]+\.ts.*)$/gm, (match) => {
      if (match.startsWith('http')) return match;
      return baseUrl + match;
    });
    body = body.replace(/^(?!#)([\w\-\.\/]+\.m3u8.*)$/gm, (match) => {
      if (match.startsWith('http')) return match;
      const absoluteUrl = baseUrl + match;
      return `/api/proxy/m3u8?url=${encodeURIComponent(absoluteUrl)}&referer=${encodeURIComponent(referer || '')}`;
    });

    res.setHeader('Content-Type', 'application/vnd.apple.mpegurl');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.send(body);
  } catch (err) {
    console.error('프록시 에러:', err.message);
    res.status(500).send('프록시 실패');
  }
});

// ts 세그먼트 프록시
app.get('/api/proxy/ts', async (req, res) => {
  const { url, referer } = req.query;
  if (!url) return res.status(400).send('url 필수');

  try {
    const fetch = (await import('node-fetch')).default;
    const headers = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      'Referer': referer || 'https://player.autoembed.cc/'
    };

    const response = await fetch(url, { headers, redirect: 'follow' });
    const buffer = await response.arrayBuffer();

    res.setHeader('Content-Type', 'video/mp2t');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.send(Buffer.from(buffer));
  } catch (err) {
    res.status(500).send('세그먼트 프록시 실패');
  }
});

// SPA 폴백
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`
  ╔══════════════════════════════════════╗
  ║  🎬 MovieDrama Collector v3.0       ║
  ║  서버: http://localhost:${PORT}        ║
  ║  광고: 0% | 자체 HLS 플레이어       ║
  ╚══════════════════════════════════════╝
  `);
});
