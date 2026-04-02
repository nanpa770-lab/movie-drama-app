const Player = {
  modal: null, currentInfo: null, currentSourceIndex: 0,

  SOURCES: [
    { name: '⚡ VidLink', fn: (id,type,s,e) => type==='movie' ? `https://vidlink.pro/movie/${id}?primaryColor=e74c3c&autoplay=true` : `https://vidlink.pro/tv/${id}/${s}/${e}?primaryColor=e74c3c&autoplay=true&nextbutton=true` },
    { name: '🎬 AutoEmbed', fn: (id,type,s,e) => type==='movie' ? `https://player.autoembed.cc/embed/movie/${id}` : `https://player.autoembed.cc/embed/tv/${id}/${s}/${e}` },
    { name: '📺 Embed.su', fn: (id,type,s,e) => type==='movie' ? `https://embed.su/embed/movie/${id}` : `https://embed.su/embed/tv/${id}/${s}/${e}` },
    { name: '🔵 VidSrc.cc', fn: (id,type,s,e) => type==='movie' ? `https://vidsrc.cc/v2/embed/movie/${id}` : `https://vidsrc.cc/v2/embed/tv/${id}/${s}/${e}` }
  ],

  open(tmdbId, type, title, posterPath) {
    this.currentInfo = { tmdbId, type, title, posterPath, season:1, episode:1 };
    this.currentSourceIndex = 0;
    this.createModal(title);
    this.loadSource(0);
    if (type === 'tv') this.loadSeasons(tmdbId);
  },

  createModal(title) {
    if (this.modal) this.close();
    this.modal = document.createElement('div');
    this.modal.id = 'player-modal';
    this.modal.innerHTML = `
      <div class="player-overlay" onclick="Player.close()"></div>
      <div class="player-container">
        <div class="player-header">
          <h3>${title}</h3>
          <div class="player-controls">
            <button onclick="Player.toggleFullscreen()">⛶</button>
            <button class="btn-close" onclick="Player.close()">✕</button>
          </div>
        </div>
        <div class="player-body">
          <div class="source-tabs" id="source-tabs">
            ${this.SOURCES.map((s,i) => `<button class="src-tab ${i===0?'active':''}" onclick="Player.loadSource(${i})">${s.name}</button>`).join('')}
          </div>
          <div id="player-content" class="player-content"></div>
          <div id="season-panel" class="season-panel" style="display:none"></div>
        </div>
      </div>
    `;
    document.body.appendChild(this.modal);
    document.body.style.overflow = 'hidden';
    this._escHandler = (e) => { if (e.key === 'Escape') this.close(); };
    document.addEventListener('keydown', this._escHandler);
  },

  loadSource(index) {
    this.currentSourceIndex = index;
    const { tmdbId, type, season, episode } = this.currentInfo;
    const url = this.SOURCES[index].fn(tmdbId, type, season, episode);
    const content = document.getElementById('player-content');

    document.querySelectorAll('.src-tab').forEach((btn,i) => btn.classList.toggle('active', i===index));

    // sandbox로 팝업+리다이렉트 완전 차단
    content.innerHTML = `<iframe src="${url}"
      sandbox="allow-scripts allow-same-origin allow-forms"
      allow="autoplay; fullscreen; encrypted-media"
      allowfullscreen
      style="width:100%;height:100%;border:none;background:#000;">
    </iframe>`;
  },

  async loadSeasons(tmdbId) {
    const panel = document.getElementById('season-panel');
    if (!panel) return;
    try {
      const detail = await API.getTVDetail(tmdbId);
      if (!detail.seasons) return;
      panel.style.display = 'block';
      const seasons = detail.seasons.filter(s => s.season_number > 0);
      panel.innerHTML = `<div class="season-selector"><label>시즌:</label>
        <select onchange="Player.loadEpisodes(${tmdbId}, this.value)">
          ${seasons.map(s => `<option value="${s.season_number}">시즌${s.season_number} (${s.episode_count}화)</option>`).join('')}
        </select></div><div id="episode-list" class="episode-list"></div>`;
      this.loadEpisodes(tmdbId, seasons[0].season_number);
    } catch(e) { console.error(e); }
  },

  async loadEpisodes(tmdbId, sn) {
    const list = document.getElementById('episode-list');
    if (!list) return;
    try {
      const season = await API.getSeasonDetail(tmdbId, sn);
      list.innerHTML = season.episodes.map(ep => `<button class="ep-btn" onclick="Player.playEpisode(${tmdbId},${sn},${ep.episode_number})">${ep.episode_number}화</button>`).join('');
    } catch { list.innerHTML = '<p style="color:#666">로드 실패</p>'; }
  },

  playEpisode(tmdbId, season, episode) {
    this.currentInfo.season = season;
    this.currentInfo.episode = episode;
    this.loadSource(this.currentSourceIndex);
  },

  toggleFullscreen() {
    const c = document.querySelector('.player-container');
    document.fullscreenElement ? document.exitFullscreen() : c?.requestFullscreen().catch(()=>{});
  },

  close() {
    if (this.modal) { this.modal.remove(); this.modal = null; }
    document.body.style.overflow = '';
    if (this._escHandler) document.removeEventListener('keydown', this._escHandler);
  }
};
