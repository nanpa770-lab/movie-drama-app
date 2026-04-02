const CONFIG = {
    // ▼▼▼ 본인의 TMDB API 키 ▼▼▼
    API_KEY: 'c35770c14ca66b71a00de671ed6c3d4e',

    BASE_URL: 'https://api.themoviedb.org/3',
    IMG_BASE: 'https://image.tmdb.org/t/p/',
    IMG_SIZE: {
        POSTER_SMALL: 'w185',
        POSTER_MEDIUM: 'w342',
        POSTER_LARGE: 'w500',
        BACKDROP: 'w1280',
    },
    LANGUAGE: 'ko-KR',
    REGION: 'KR',

    // ★ 소스 우선순위: 빠른 순서, 광고 적은 순서
    EMBED_SOURCES: [
        {
            name: 'VidLink',
            icon: '⚡',
            movieUrl: 'https://vidlink.pro/movie/{id}?primaryColor=e74c3c&secondaryColor=3498db&autoplay=true&title=true',
            tvUrl: 'https://vidlink.pro/tv/{id}/{season}/{episode}?primaryColor=e74c3c&secondaryColor=3498db&autoplay=true&title=true',
        },
        {
            name: 'VidSrc.cc',
            icon: '🎬',
            movieUrl: 'https://vidsrc.cc/v2/embed/movie/{id}',
            tvUrl: 'https://vidsrc.cc/v2/embed/tv/{id}/{season}/{episode}',
        },
        {
            name: 'Embed.su',
            icon: '📺',
            movieUrl: 'https://embed.su/embed/movie/{id}',
            tvUrl: 'https://embed.su/embed/tv/{id}/{season}/{episode}',
        },
        {
            name: 'VidSrc.icu',
            icon: '🔵',
            movieUrl: 'https://vidsrc.icu/embed/movie/{id}',
            tvUrl: 'https://vidsrc.icu/embed/tv/{id}/{season}/{episode}',
        },
        {
            name: 'NontonGo',
            icon: '🟢',
            movieUrl: 'https://www.nontongo.win/embed/movie/{id}',
            tvUrl: 'https://www.nontongo.win/embed/tv/{id}/{season}/{episode}',
        },
    ],
};
