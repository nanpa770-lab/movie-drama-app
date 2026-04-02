const UI = {
  createCard(item) {
    const title = item.title || item.name || '제목 없음';
    const date = item.release_date || item.first_air_date || '';
    const rating = item.vote_average ? item.vote_average.toFixed(1) : 'N/A';
    const type = item.media_type || (item.first_air_date ? 'tv' : 'movie');
    const poster = API.imgUrl(item.poster_path, 'MD');

    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `
      <div class="card-poster" onclick="Player.open(${item.id}, '${type}', '${title.replace(/'/g, "\\'")}', '${item.poster_path || ''}')">
        <img src="${poster}" alt="${title}" loading="lazy"
          onerror="this.src='assets/no-image.png'">
        <div class="card-overlay">
          <div class="play-btn">▶</div>
          <span class="play-text">바로 재생</span>
        </div>
        <span class="card-type ${type}">${type === 'movie' ? '영화' : '드라마'}</span>
        <span class="card-rating">★ ${rating}</span>
      </div>
      <div class="card-info">
        <h4 class="card-title" title="${title}">${title}</h4>
        <p class="card-date">${date}</p>
      </div>
    `;
    return card;
  },

  renderCards(items, container) {
    container.innerHTML = '';
    if (!items || items.length === 0) {
      this.showEmpty(container);
      return;
    }
    const fragment = document.createDocumentFragment();
    items.forEach(item => {
      if (item.poster_path) {
        fragment.appendChild(this.createCard(item));
      }
    });
    container.appendChild(fragment);
  },

  showLoading(container) {
    container.innerHTML = `
      <div class="loading">
        <div class="spinner"></div>
        <p>콘텐츠 로드 중...</p>
      </div>
    `;
  },

  showError(container, msg = '오류가 발생했습니다.') {
    container.innerHTML = `
      <div class="error-state">
        <span>⚠️</span>
        <p>${msg}</p>
      </div>
    `;
  },

  showEmpty(container) {
    container.innerHTML = `
      <div class="empty-state">
        <span>🎬</span>
        <p>결과가 없습니다.</p>
      </div>
    `;
  }
};
