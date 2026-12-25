/**
 * @Awadheshuttrakhandi — YouTube Channel Showcase
 * Loads real uploaded videos via YouTube RSS (and optional YouTube Data API v3 for live stats).
 */
(function () {
  'use strict';

  const YT_CONFIG = {
    handle: '@Awadheshuttrakhandi',
    channelUrl: 'https://www.youtube.com/@Awadheshuttrakhandi',
    channelId: 'UC7R8gAkxlZMIZ6nnqKXsvrw',
    // Optional: Paste your free YouTube Data API v3 key for live auto-updating Subscribers & Views
    apiKey: '',
    profile: {
      name: 'Awadhesh Uttrakhandi',
      handle: '@Awadheshuttrakhandi',
      description: 'हिमालय की गोद से कविताएँ, पहाड़ी लोक-भावना, भक्ति और जीवन से जुड़े काव्य पाठ।',
      avatar: 'https://iili.io/Bd7T7J2.png',
      subscribers: '76',
      videoCount: '46',
      totalViews: '12,441'
    }
  };

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatCompact(n) {
    const num = Number(n);
    if (Number.isNaN(num)) return String(n || '0');
    return new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(num);
  }

  function extractVideoId(item) {
    const sources = [item.link || '', item.guid || ''];
    for (const src of sources) {
      const m =
        src.match(/[?&]v=([a-zA-Z0-9_-]{11})/) ||
        src.match(/\/shorts\/([a-zA-Z0-9_-]{11})/) ||
        src.match(/yt:video:([a-zA-Z0-9_-]{11})/);
      if (m) return m[1];
    }
    return '';
  }

  function renderProfile(profile) {
    const set = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };
    set('yt-channel-name', profile.name);
    set('yt-handle', profile.handle);
    set('yt-desc', profile.description);
    set('yt-subs', profile.subscribers);
    set('yt-videos-count', profile.videoCount);
    set('yt-total-views', profile.totalViews);

    const avatar = document.getElementById('yt-avatar');
    if (avatar && profile.avatar) avatar.src = profile.avatar;
  }

  function openVideoModal(video) {
    if (!video.videoId) {
      window.open(video.link || YT_CONFIG.channelUrl + '/videos', '_blank', 'noopener');
      return;
    }
    const ov = document.getElementById('yt-modal-ov');
    const title = document.getElementById('yt-modal-title');
    const frame = document.getElementById('yt-player-frame');
    if (title) title.textContent = video.title;
    if (frame) frame.src = `https://www.youtube.com/embed/${encodeURIComponent(video.videoId)}?autoplay=1&rel=0`;
    if (ov) ov.classList.add('open');
  }

  function closeVideoModal() {
    const ov = document.getElementById('yt-modal-ov');
    const frame = document.getElementById('yt-player-frame');
    if (frame) frame.src = '';
    if (ov) ov.classList.remove('open');
  }

  function renderVideos(videos) {
    const grid = document.getElementById('yt-grid');
    if (!grid) return;

    if (!videos || videos.length === 0) {
      grid.innerHTML = '<p style="color:#a69d90;">कोई वीडियो नहीं मिला।</p>';
      return;
    }

    grid.innerHTML = videos
      .map(
        (v, idx) => `
        <article class="video-card" data-idx="${idx}">
          <div class="vc-thumb-wrap">
            <img
              class="vc-thumb"
              src="${escapeHtml(v.thumbnail)}"
              alt="${escapeHtml(v.title)}"
              loading="lazy"
              onerror="this.src='https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800&q=80'"
            />
            <span class="vc-badge">${escapeHtml(v.type)}</span>
            <div class="vc-play"><div class="vc-play-circle">▶</div></div>
          </div>
          <div class="vc-body">
            <h3 class="vc-title">${escapeHtml(v.title)}</h3>
            <p class="vc-desc">${escapeHtml(v.description || 'Awadhesh Uttrakhandi Official YouTube Upload')}</p>
            <div class="vc-metrics">
              <span>👁 ${escapeHtml(v.views)}</span>
              <span>♥ ${escapeHtml(v.likes)}</span>
              <span>💬 ${escapeHtml(v.comments)}</span>
            </div>
          </div>
          <div class="vc-foot">
            <span>${escapeHtml(v.publishedAt)}</span>
            <span class="vc-watch">देखें →</span>
          </div>
        </article>
      `
      )
      .join('');

    grid.querySelectorAll('.video-card').forEach((card) => {
      card.addEventListener('click', () => {
        const video = videos[Number(card.dataset.idx)];
        if (video) openVideoModal(video);
      });
    });
  }

  async function fetchLiveFromYouTubeAPI() {
    const { apiKey, channelId } = YT_CONFIG;
    if (!apiKey || !channelId) return null;

    const chUrl = `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&id=${encodeURIComponent(channelId)}&key=${encodeURIComponent(apiKey)}`;
    const chRes = await fetch(chUrl);
    if (!chRes.ok) return null;
    const chJson = await chRes.json();
    const ch = chJson.items && chJson.items[0];
    if (!ch) return null;

    const profile = {
      name: ch.snippet.title,
      handle: ch.snippet.customUrl || YT_CONFIG.handle,
      description: ch.snippet.description || YT_CONFIG.profile.description,
      avatar: ch.snippet.thumbnails?.high?.url || YT_CONFIG.profile.avatar,
      subscribers: formatCompact(ch.statistics.subscriberCount),
      videoCount: formatCompact(ch.statistics.videoCount),
      totalViews: formatCompact(ch.statistics.viewCount)
    };

    const searchUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&channelId=${encodeURIComponent(channelId)}&maxResults=15&order=date&type=video&key=${encodeURIComponent(apiKey)}`;
    const sRes = await fetch(searchUrl);
    const sJson = await sRes.json();
    const ids = (sJson.items || []).map((i) => i.id.videoId).filter(Boolean);

    let videos = [];
    if (ids.length > 0) {
      const vUrl = `https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics&id=${ids.join(',')}&key=${encodeURIComponent(apiKey)}`;
      const vRes = await fetch(vUrl);
      const vJson = await vRes.json();
      videos = (vJson.items || []).map((item) => ({
        id: item.id,
        videoId: item.id,
        link: `https://www.youtube.com/watch?v=${item.id}`,
        type: 'YouTube Video',
        title: item.snippet.title,
        description: item.snippet.description,
        thumbnail: item.snippet.thumbnails?.high?.url || `https://i.ytimg.com/vi/${item.id}/hqdefault.jpg`,
        publishedAt: new Date(item.snippet.publishedAt).toLocaleDateString('hi-IN'),
        views: `${formatCompact(item.statistics.viewCount)} views`,
        likes: formatCompact(item.statistics.likeCount),
        comments: formatCompact(item.statistics.commentCount)
      }));
    }

    return { profile, videos };
  }

  async function fetchLiveVideosViaRSS() {
    const rssUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(YT_CONFIG.channelId)}`;
    const bridgeUrl = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(rssUrl)}`;
    const res = await fetch(bridgeUrl);
    if (!res.ok) return null;
    const data = await res.json();
    if (data.status !== 'ok' || !Array.isArray(data.items) || data.items.length === 0) return null;

    return data.items.map((item) => {
      const videoId = extractVideoId(item);
      const isShort = (item.link || '').includes('/shorts/');
      return {
        id: videoId || item.guid,
        videoId,
        link: item.link,
        type: isShort ? 'YouTube Short' : 'YouTube Video',
        title: item.title,
        description: (item.description || '').replace(/<[^>]+>/g, '').slice(0, 140),
        thumbnail: videoId ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : item.thumbnail,
        publishedAt: item.pubDate ? new Date(item.pubDate).toLocaleDateString('hi-IN') : 'Recent',
        views: 'Watch on YT',
        likes: 'Like',
        comments: 'Comment'
      };
    });
  }

  document.addEventListener('DOMContentLoaded', async () => {
    renderProfile(YT_CONFIG.profile);
    const grid = document.getElementById('yt-grid');
    if (grid) {
      grid.innerHTML = '<p style="color:#a69d90;">वीडियो लोड हो रहे हैं…</p>';
    }

    let allVideos = [];
    try {
      const live = await fetchLiveFromYouTubeAPI();
      if (live) {
        renderProfile(live.profile);
        allVideos = live.videos;
      } else {
        const rssVideos = await fetchLiveVideosViaRSS();
        if (rssVideos && rssVideos.length > 0) {
          allVideos = rssVideos;
        }
      }
    } catch (err) {
      console.warn('YouTube live fetch error:', err);
    }

    renderVideos(allVideos);

    const searchInp = document.getElementById('yt-search');
    if (searchInp) {
      searchInp.addEventListener('input', () => {
        const q = searchInp.value.toLowerCase().trim();
        const filtered = allVideos.filter(
          (v) =>
            (v.title || '').toLowerCase().includes(q) ||
            (v.description || '').toLowerCase().includes(q)
        );
        renderVideos(filtered);
      });
    }

    document.getElementById('yt-modal-close')?.addEventListener('click', closeVideoModal);
    document.getElementById('yt-modal-ov')?.addEventListener('click', (e) => {
      if (e.target.id === 'yt-modal-ov') closeVideoModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeVideoModal();
    });
  });
})();
