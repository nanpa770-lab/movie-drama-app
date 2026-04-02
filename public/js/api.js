const API = {
  // TMDB 호출
  async tmdb(endpoint, params = {}) {
    const url = new URL(CONFIG.TMDB_BASE + endpoint);
    url.searchParams.set('api_key', CONFIG.API_KEY);
    url.searchParams.set('language', CONFIG.LANG);
    url.searchParams.set('region', CONFIG.REGION);
    Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));

    const resp = await fetch(url);
    if (!resp.ok) throw new Error(`TMDB 에러: ${resp.status}`);
    return resp.json();
  },

  // 영화 목록
  getNowPlaying: (page = 1) => API.tmdb('/movie/now_playing', { page }),
  getPopularMovies: (page = 1) => API.tmdb('/movie/popular', { page }),
  getTrendingMovies: (page = 1) => API.tmdb('/trending/movie/week', { page }),
  getTopRatedMovies: (page = 1) => API.tmdb('/movie/top_rated', { page }),

  // 드라마 목록
  getAiringToday: (page = 1) => API.tmdb('/tv/airing_today', { page }),
  getPopularTV: (page = 1) => API.tmdb('/tv/popular', { page }),
  getTrendingTV: (page = 1) => API.tmdb('/trending/tv/week', { page }),
  getTopRatedTV: (page = 1) => API.tmdb('/tv/top_rated', { page }),

  // 검색
  search: (query, page = 1) => API.tmdb('/search/multi', { query, page }),

  // 상세 (시즌 정보)
  getTVDetail: (id) => API.tmdb(`/tv/${id}`),
  getSeasonDetail: (id, season) => API.tmdb(`/tv/${id}/season/${season}`),

  // 스트림 추출 (백엔드)
  async getStream(tmdbId, type = 'movie', season = 1, episode = 1) {
    const url = `${CONFIG.SERVER_BASE}/api/stream?tmdb_id=${tmdbId}&type=${type}&season=${season}&episode=${episode}`;
    const resp = await fetch(url);
    return resp.json();
  },

  // 이미지 URL
  imgUrl(path, size = 'MD') {
    if (!path) return 'assets/no-image.png';
    return CONFIG.IMG_BASE + CONFIG.IMG_SIZE[size] + path;
  },

  // TMDB 상세 페이지
  tmdbLink(id, type = 'movie') {
    return `https://www.themoviedb.org/${type}/${id}`;
  }
};
