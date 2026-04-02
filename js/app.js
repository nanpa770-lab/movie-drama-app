// =============================================
// app.js - 메인 앱 로직
// =============================================

const App = {
    state: {
        currentTab: 'movie',
        currentSubTab: 'trending',
        currentPage: 1,
        totalPages: 1,
        searchQuery: '',
        isLoading: false,
    },

    init() {
        this.bindEvents();
        this.loadContent();
        console.log('🎬 Movie & Drama App 시작!');
    },

    bindEvents() {
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                this.state.currentTab = btn.dataset.tab;
                this.state.currentPage = 1;
                this.state.searchQuery = '';
                document.getElementById('search-input').value = '';
                UI.setActiveTab(btn.dataset.tab);
                this.loadContent();
            });
        });

        document.querySelectorAll('.sub-tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                this.state.currentSubTab = btn.dataset.subtab;
                this.state.currentPage = 1;
                UI.setActiveSubTab(btn.dataset.subtab);
                this.loadContent();
            });
        });

        const searchInput = document.getElementById('search-input');
        const searchBtn = document.getElementById('search-btn');
        if (searchBtn) searchBtn.addEventListener('click', () => this.handleSearch());
        if (searchInput) searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.handleSearch();
        });

        const prevBtn = document.getElementById('btn-prev');
        const nextBtn = document.getElementById('btn-next');
        if (prevBtn) prevBtn.addEventListener('click', () => {
            if (this.state.currentPage > 1) { this.state.currentPage--; this.loadContent(); }
        });
        if (nextBtn) nextBtn.addEventListener('click', () => {
            if (this.state.currentPage < this.state.totalPages) { this.state.currentPage++; this.loadContent(); }
        });
    },

    async loadContent() {
        if (this.state.isLoading) return;
        this.state.isLoading = true;
        UI.showLoading();
        window.scrollTo({ top: 0, behavior: 'smooth' });

        try {
            let data;
            const { currentTab, currentSubTab, currentPage, searchQuery } = this.state;

            if (searchQuery) {
                data = await API.searchMulti(searchQuery, currentPage);
            } else if (currentTab === 'movie') {
                switch (currentSubTab) {
                    case 'trending': data = await API.getTrendingMovies(); break;
                    case 'popular':  data = await API.getPopularMovies(currentPage); break;
                    case 'latest':   data = await API.getLatestMovies(currentPage); break;
                    case 'now':      data = await API.getNowPlayingMovies(currentPage); break;
                    default:         data = await API.getTrendingMovies();
                }
            } else {
                switch (currentSubTab) {
                    case 'trending': data = await API.getTrendingDramas(); break;
                    case 'popular':  data = await API.getPopularDramas(currentPage); break;
                    case 'latest':   data = await API.getLatestKDramas(currentPage); break;
                    case 'now':      data = await API.getOnAirDramas(currentPage); break;
                    default:         data = await API.getTrendingDramas();
                }
            }

            if (data && data.results && data.results.length > 0) {
                data.results.forEach(item => {
                    if (!item.media_type) {
                        item.media_type = currentTab === 'movie' ? 'movie' : 'tv';
                    }
                });
                UI.renderCards(data.results);
                this.state.totalPages = Math.min(data.total_pages || 1, 500);
                UI.updatePageInfo(this.state.currentPage, this.state.totalPages);
            } else {
                UI.showEmpty();
            }
        } catch (error) {
            console.error('로드 실패:', error);
            if (CONFIG.API_KEY === 'YOUR_API_KEY_HERE') {
                UI.showError('API 키를 설정해주세요! js/config.js 파일의 API_KEY를 수정하세요.');
            } else {
                UI.showError('데이터를 불러오지 못했습니다. 네트워크를 확인하세요.');
            }
        } finally {
            this.state.isLoading = false;
        }
    },

    handleSearch() {
        const input = document.getElementById('search-input');
        const query = input.value.trim();
        if (!query) return;
        this.state.searchQuery = query;
        this.state.currentPage = 1;
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        this.loadContent();
    },

    retryLoad() {
        this.loadContent();
    },
};

document.addEventListener('DOMContentLoaded', () => App.init());
