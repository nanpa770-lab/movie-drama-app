const API = {
    async fetchData(endpoint, params = {}) {
        const url = new URL(`${CONFIG.BASE_URL}${endpoint}`);
        url.searchParams.append('api_key', CONFIG.API_KEY);
        url.searchParams.append('language', CONFIG.LANGUAGE);
        url.searchParams.append('region', CONFIG.REGION);
        Object.keys(params).forEach(key => url.searchParams.append(key, params[key]));
        try {
            const res = await fetch(url);
            if (!res.ok) throw new Error(`API Error: ${res.status}`);
            return await res.json();
        } catch (e) { console.error('API 실패:', e); throw e; }
    },

    // 영화
    async getNowPlayingMovies(page = 1) { return this.fetchData('/movie/now_playing', { page }); },
    async getPopularMovies(page = 1) { return this.fetchData('/movie/popular', { page }); },
    async getTrendingMovies(tw = 'week') { return this.fetchData(`/trending/movie/${tw}`); },
    async getLatestMovies(page = 1) {
        const today = new Date().toISOString().split('T')[0];
        const ago = new Date(Date.now() - 90*86400000).toISOString().split('T')[0];
        return this.fetchData('/discover/movie', { page, sort_by:'release_date.desc', 'release_date.lte':today, 'release_date.gte':ago, with_original_language:'ko' });
    },

    // 드라마
    async getOnAirDramas(page = 1) { return this.fetchData('/tv/on_the_air', { page }); },
    async getPopularDramas(page = 1) { return this.fetchData('/tv/popular', { page }); },
    async getTrendingDramas(tw = 'week') { return this.fetchData(`/trending/tv/${tw}`); },
    async getLatestKDramas(page = 1) {
        return this.fetchData('/discover/tv', { page, sort_by:'first_air_date.desc', with_origin_country:'KR', 'first_air_date.lte': new Date().toISOString().split('T')[0] });
    },

    // 검색
    async searchMulti(query, page = 1) { return this.fetchData('/search/multi', { query, page }); },

    // ★ TV 시즌 정보 (에피소드 목록)
    async getTVSeasons(tvId) { return this.fetchData(`/tv/${tvId}`); },
    async getTVSeasonDetail(tvId, seasonNum) { return this.fetchData(`/tv/${tvId}/season/${seasonNum}`); },

    // 유틸
    getImageUrl(path, size = CONFIG.IMG_SIZE.POSTER_MEDIUM) {
        if (!path) return null;
        return `${CONFIG.IMG_BASE}${size}${path}`;
    },

    // ★ 영상 임베드 URL 생성
    getEmbedUrl(id, type = 'movie', season = 1, episode = 1, sourceIndex = 0) {
        const source = CONFIG.EMBED_SOURCES[sourceIndex] || CONFIG.EMBED_SOURCES[0];
        if (type === 'movie') {
            return source.movieUrl.replace('{id}', id);
        } else {
            return source.tvUrl.replace('{id}', id).replace('{season}', season).replace('{episode}', episode);
        }
    },
};
