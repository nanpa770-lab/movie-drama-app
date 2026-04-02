const App = {
  state: { tab:'movie', subTab:'now_playing', page:1, query:'', loading:false, totalPages:1 },

  init() {
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.state.tab = btn.dataset.tab;
        this.state.page = 1; this.state.query = '';
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.updateSubTabs(); this.load();
      });
    });

    document.getElementById('sub-tabs').addEventListener('click', (e) => {
      if (e.target.classList.contains('sub-btn')) {
        this.state.subTab = e.target.dataset.sub; this.state.page = 1;
        document.querySelectorAll('.sub-btn').forEach(b => b.classList.remove('active'));
        e.target.classList.add('active'); this.load();
      }
    });

    const si = document.getElementById('search-input');
    const sb = document.getElementById('search-btn');
    let st;
    si.addEventListener('input', () => { clearTimeout(st); st = setTimeout(() => { const q=si.value.trim(); if(q.length>=2){this.state.query=q;this.state.tab='search';this.state.page=1;this.load();}},400);});
    sb.addEventListener('click', () => { const q=si.value.trim(); if(q){this.state.query=q;this.state.tab='search';this.state.page=1;this.load();}});
    si.addEventListener('keypress', (e) => { if(e.key==='Enter') sb.click(); });

    document.getElementById('prev-btn').addEventListener('click', () => { if(this.state.page>1){this.state.page--;this.load();window.scrollTo({top:0,behavior:'smooth'});}});
    document.getElementById('next-btn').addEventListener('click', () => { if(this.state.page<this.state.totalPages){this.state.page++;this.load();window.scrollTo({top:0,behavior:'smooth'});}});

    if (!CONFIG.API_KEY || CONFIG.API_KEY === 'YOUR_API_KEY_HERE') {
      document.getElementById('content-grid').innerHTML = '<div class="error-state" style="grid-column:1/-1"><h3>⚠️ TMDB API 키 필요</h3></div>';
      return;
    }
    this.updateSubTabs(); this.load();
  },

  updateSubTabs() {
    const st = document.getElementById('sub-tabs');
    const subs = this.state.tab==='movie'
      ? [['now_playing','현재 상영'],['popular','인기'],['trending','트렌딩'],['top_rated','평점순']]
      : [['airing_today','오늘 방영'],['popular','인기'],['trending','트렌딩'],['top_rated','평점순']];
    this.state.subTab = subs[0][0];
    st.innerHTML = subs.map(([k,l],i) => `<button class="sub-btn ${i===0?'active':''}" data-sub="${k}">${l}</button>`).join('');
  },

  async fetchPage(page) {
    const {tab, subTab, query} = this.state;
    if (tab==='search') return API.search(query, page);
    if (tab==='movie') {
      switch(subTab) {
        case 'now_playing': return API.getNowPlaying(page);
        case 'popular': return API.getPopularMovies(page);
        case 'trending': return API.getTrendingMovies(page);
        case 'top_rated': return API.getTopRatedMovies(page);
      }
    } else {
      switch(subTab) {
        case 'airing_today': return API.getAiringToday(page);
        case 'popular': return API.getPopularTV(page);
        case 'trending': return API.getTrendingTV(page);
        case 'top_rated': return API.getTopRatedTV(page);
      }
    }
  },

  async load() {
    if (this.state.loading) return;
    this.state.loading = true;
    const grid = document.getElementById('content-grid');
    UI.showLoading(grid);

    try {
      // 2페이지 병합으로 40개 로드
      const p = (this.state.page - 1) * 2 + 1;
      const [d1, d2] = await Promise.all([this.fetchPage(p), this.fetchPage(p+1)]);

      let results = [...(d1?.results||[]), ...(d2?.results||[])];
      const totalPages = Math.ceil((d1?.total_pages||1) / 2);
      this.state.totalPages = totalPages;

      results.forEach(item => { if(!item.media_type) item.media_type = this.state.tab==='tv'?'tv':'movie'; });
      UI.renderCards(results, grid);

      document.getElementById('page-info').textContent = `${this.state.page} / ${totalPages}`;
      document.getElementById('prev-btn').disabled = this.state.page <= 1;
      document.getElementById('next-btn').disabled = this.state.page >= totalPages;
    } catch(err) {
      console.error('로드 에러:', err);
      UI.showError(grid, err.message);
    }
    this.state.loading = false;
  }
};

document.addEventListener('DOMContentLoaded', () => App.init());
