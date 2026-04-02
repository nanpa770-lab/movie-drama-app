const UI = {

    // ★★★ 자체 플레이어 열기 (광고 차단 포함) ★★★
    openPlayer(id, type, title, season, episode) {
        season = season || 1;
        episode = episode || 1;
        const existing = document.getElementById('player-modal');
        if (existing) existing.remove();

        const embedUrl = API.getEmbedUrl(id, type, season, episode, 0);

        const modal = document.createElement('div');
        modal.id = 'player-modal';
        modal.innerHTML = `
            <div class="modal-overlay" onclick="UI.closePlayer()"></div>
            <div class="modal-container">
                <div class="modal-header">
                    <div class="modal-left">
                        <span class="modal-badge">▶ NOW PLAYING</span>
                        <h2 class="modal-title">${title}</h2>
                        ${type === 'tv' ? `<span class="modal-ep-info">S<span id="cur-season">${season}</span> E<span id="cur-episode">${episode}</span></span>` : ''}
                    </div>
                    <div class="modal-right">
                        <div class="source-btns">
                            ${CONFIG.EMBED_SOURCES.map((s, i) => `
                                <button class="src-btn ${i===0?'active':''}" 
                                    onclick="UI.switchSource(${i}, ${id}, '${type}')">
                                    ${s.icon} ${s.name}
                                </button>
                            `).join('')}
                        </div>
                        <button class="modal-close" onclick="UI.closePlayer()">✕</button>
                    </div>
                </div>
                <div class="modal-player">
                    <div class="ad-shield" id="ad-shield"></div>
                    <iframe id="video-frame" src="${embedUrl}" 
                        frameborder="0" allowfullscreen
                        allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
                        sandbox="allow-same-origin allow-scripts allow-popups allow-forms allow-popups-to-escape-sandbox allow-presentation"
                        referrerpolicy="no-referrer">
                    </iframe>
                    <div id="player-loading" class="player-loading">
                        <div class="spinner"></div>
                        <p>영상을 로딩 중... 잠시만 기다려주세요</p>
                        <p class="loading-tip">💡 로딩이 느리면 상단에서 다른 소스를 시도해보세요</p>
                    </div>
                </div>
                ${type === 'tv' ? `
                <div class="modal-episodes" id="episode-panel">
                    <div class="ep-controls">
                        <label>시즌: <select id="season-select" onchange="UI.loadEpisodes(${id}, '${title.replace(/'/g,"\\'")}')"></select></label>
                    </div>
                    <div id="episode-list" class="ep-list">로딩중...</div>
                </div>` : ''}
            </div>
        `;

        document.body.appendChild(modal);
        document.body.style.overflow = 'hidden';

        // iframe 로드 완료
        const iframe = document.getElementById('video-frame');
        iframe.addEventListener('load', () => {
            const l = document.getElementById('player-loading');
            if (l) l.style.display = 'none';
            // 3초 후 광고 실드 제거 (영상이 로드된 후)
            setTimeout(() => {
                const shield = document.getElementById('ad-shield');
                if (shield) shield.style.display = 'none';
            }, 3000);
        });

        // 5초 타임아웃 - 로딩 너무 오래되면 안내
        setTimeout(() => {
            const l = document.getElementById('player-loading');
            if (l && l.style.display !== 'none') {
                l.querySelector('.loading-tip').textContent = '⚠️ 로딩이 오래 걸립니다. 다른 소스(상단 버튼)를 시도해보세요!';
                l.querySelector('.loading-tip').style.color = '#f0883e';
            }
        }, 8000);

        // 드라마: 시즌/에피소드 로드
        if (type === 'tv') {
            this._currentTvId = id;
            this._currentTitle = title;
            this._currentSeason = season;
            this._currentEpisode = episode;
            this.loadSeasons(id, title);
        }

        document.addEventListener('keydown', UI._escHandler);
    },

    _escHandler(e) { if (e.key === 'Escape') UI.closePlayer(); },

    switchSource(index, id, type) {
        const s = this._currentSeason || 1;
        const e = this._currentEpisode || 1;
        const url = API.getEmbedUrl(id, type, s, e, index);
        const iframe = document.getElementById('video-frame');
        const loading = document.getElementById('player-loading');
        const shield = document.getElementById('ad-shield');
        if (loading) { loading.style.display = 'flex'; loading.querySelector('.loading-tip').textContent = '💡 소스 전환 중...'; loading.querySelector('.loading-tip').style.color = '#8b949e'; }
        if (shield) shield.style.display = 'block';
        if (iframe) iframe.src = url;
        document.querySelectorAll('.src-btn').forEach((b, i) => b.classList.toggle('active', i === index));
    },

    async loadSeasons(tvId, title) {
        try {
            const data = await API.getTVSeasons(tvId);
            const select = document.getElementById('season-select');
            if (!select || !data.seasons) return;
            select.innerHTML = data.seasons
                .filter(s => s.season_number > 0)
                .map(s => `<option value="${s.season_number}" ${s.season_number===1?'selected':''}>시즌${s.season_number} (${s.episode_count}화)</option>`)
                .join('');
            this.loadEpisodes(tvId, title);
        } catch(e) { console.error(e); }
    },

    async loadEpisodes(tvId, title) {
        const select = document.getElementById('season-select');
        const sn = select ? parseInt(select.value) : 1;
        const list = document.getElementById('episode-list');
        if (list) list.innerHTML = '<p style="color:#888">에피소드 로딩중...</p>';
        try {
            const data = await API.getTVSeasonDetail(tvId, sn);
            if (!data.episodes || !list) return;
            list.innerHTML = data.episodes.map(ep => `
                <button class="ep-btn ${ep.episode_number===1?'active':''}" 
                    onclick="UI.playEpisode(${tvId}, '${title.replace(/'/g,"\\'")}', ${sn}, ${ep.episode_number}, this)">
                    <span class="ep-num">${ep.episode_number}화</span>
                    <span class="ep-name">${ep.name||''}</span>
                </button>
            `).join('');
        } catch(e) { if(list) list.innerHTML='<p style="color:#f85149">에피소드 로드 실패</p>'; }
    },

    playEpisode(tvId, title, season, episode, btnEl) {
        this._currentSeason = season;
        this._currentEpisode = episode;
        const ai = [...document.querySelectorAll('.src-btn')].findIndex(b=>b.classList.contains('active'));
        const url = API.getEmbedUrl(tvId, 'tv', season, episode, ai>=0?ai:0);
        const iframe = document.getElementById('video-frame');
        const loading = document.getElementById('player-loading');
        const shield = document.getElementById('ad-shield');
        if (loading) { loading.style.display='flex'; }
        if (shield) shield.style.display='block';
        if (iframe) iframe.src = url;
        const cs=document.getElementById('cur-season'), ce=document.getElementById('cur-episode');
        if(cs) cs.textContent=season; if(ce) ce.textContent=episode;
        document.querySelectorAll('.ep-btn').forEach(b=>b.classList.remove('active'));
        if(btnEl) btnEl.classList.add('active');
    },

    closePlayer() {
        const modal = document.getElementById('player-modal');
        if (modal) {
            const iframe = document.getElementById('video-frame');
            if (iframe) iframe.src = 'about:blank';
            modal.remove();
            document.body.style.overflow = '';
            document.removeEventListener('keydown', UI._escHandler);
        }
    },

    createCard(item) {
        const isMovie = item.media_type==='movie'||item.title!==undefined;
        const title = (isMovie?item.title:item.name)||'제목 없음';
        const date = isMovie?item.release_date:item.first_air_date;
        const type = isMovie?'movie':'tv';
        const typeLabel = isMovie?'영화':'드라마';
        const rating = item.vote_average?item.vote_average.toFixed(1):'N/A';
        const posterUrl = API.getImageUrl(item.poster_path);
        const overview = item.overview?item.overview.substring(0,80)+(item.overview.length>80?'...':''):'줄거리 정보 없음';
        const safe = title.replace(/'/g,"\\'").replace(/"/g,'&quot;');

        return `
        <div class="card">
            <div class="card-poster" onclick="UI.openPlayer(${item.id},'${type}','${safe}')">
                ${posterUrl?`<img src="${posterUrl}" alt="${title}" loading="lazy">`:`<div class="no-poster">🎬</div>`}
                <div class="card-badge ${type}">${typeLabel}</div>
                <div class="card-rating">⭐ ${rating}</div>
                <div class="card-play-overlay"><div class="play-icon">▶</div><div class="play-text">바로 재생</div></div>
            </div>
            <div class="card-info">
                <h3 class="card-title">${title}</h3>
                <p class="card-date">📅 ${date||'날짜 미정'}</p>
                <p class="card-overview">${overview}</p>
                <button class="btn-play" onclick="UI.openPlayer(${item.id},'${type}','${safe}')">▶ 바로 재생</button>
            </div>
        </div>`;
    },

    renderCards(items, cid='content-grid', append=false) {
        const c=document.getElementById(cid); if(!c) return;
        const html=items.filter(i=>i.media_type!=='person').map(i=>this.createCard(i)).join('');
        if(append) c.insertAdjacentHTML('beforeend',html); else c.innerHTML=html;
    },
    showLoading(){const c=document.getElementById('content-grid');if(c) c.innerHTML=`<div class="loading"><div class="spinner"></div><p>로딩 중...</p></div>`;},
    showError(m){const c=document.getElementById('content-grid');if(c) c.innerHTML=`<div class="error-msg"><p>⚠️ ${m}</p><button onclick="App.retryLoad()" class="btn-retry">다시 시도</button></div>`;},
    showEmpty(m='결과가 없습니다.'){const c=document.getElementById('content-grid');if(c) c.innerHTML=`<div class="empty-msg"><p>📭 ${m}</p></div>`;},
    updatePageInfo(cur,tot){const i=document.getElementById('page-info');if(i) i.textContent=`${cur} / ${tot}`;const p=document.getElementById('btn-prev'),n=document.getElementById('btn-next');if(p) p.disabled=cur<=1;if(n) n.disabled=cur>=tot;},
    setActiveTab(id){document.querySelectorAll('.tab-btn').forEach(b=>b.classList.remove('active'));const t=document.querySelector(`[data-tab="${id}"]`);if(t) t.classList.add('active');},
    setActiveSubTab(id){document.querySelectorAll('.sub-tab-btn').forEach(b=>b.classList.remove('active'));const t=document.querySelector(`[data-subtab="${id}"]`);if(t) t.classList.add('active');},
};
