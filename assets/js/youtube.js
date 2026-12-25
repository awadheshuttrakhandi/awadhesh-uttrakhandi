/**
 * YouTube Channel Showcase (@Awadheshuttrakhandi)
 * Supports optional YouTube Data API v3 for live Subscribers, Views, Likes & Comments,
 * with curated fallback showcase cards so the page always looks complete.
 */
(function () {
  'use strict';

  const YT_CONFIG = {
    handle: '@Awadheshuttrakhandi',
    channelUrl: 'https://www.youtube.com/@Awadheshuttrakhandi',
    // Optional: Add your YouTube Data API v3 key & Channel ID for live real-time counts
    apiKey: '',
    channelId: '',
    fallbackProfile: {
      name: 'Awadhesh Uttrakhandi',
      handle: '@Awadheshuttrakhandi',
      description: 'हिमालय की गोद से कविताएँ, पहाड़ी लोक-भावना, भक्ति और जीवन से जुड़े काव्य पाठ।',
      avatar: 'https://iili.io/Bd7T7J2.png',
      subscribers: '1.2K+',
      videoCount: '24',
      totalViews: '45K+'
    },
    fallbackVideos: [
      {
        id: 'yt-1',
        videoId: '',
        type: 'कविता पाठ · Video',
        title: 'पहाड़ की पहाड़ियात — काव्य पाठ',
        description: 'उत्तराखंड के पहाड़ों, चीड़ के वनों और सादगी भरे जीवन पर आधारित मेरी प्रथम रचना।',
        thumbnail: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800&q=80',
        publishedAt: 'Recent Upload',
        views: '3.4K',
        likes: '354',
        comments: '42'
      },
      {
        id: 'yt-2',
        videoId: '',
        type: 'भक्ति · Video',
        title: 'महादेव — शिव स्तुति',
        description: 'महादेव शम्भु निराला है जग में — भक्ति काव्य की संगीतमय प्रस्तुति।',
        thumbnail: 'https://cdn.storymirror.com/cover/thumbnail/bd1abe78610114e45ab48d9b939a3212307c9004.jpeg',
        publishedAt: 'Recent Upload',
        views: '2.1K',
        likes: '189',
        comments: '27'
      },
      {
        id: 'yt-3',
        videoId: '',
        type: 'देशभक्ति · Video',
        title: 'संघर्ष की जीत — देशभक्ति काव्य',
        description: 'देशभक्ति की अमर गाथा, संघर्ष से जीत की ओर बढ़ते कदम।',
        thumbnail: 'https://cdn.storymirror.com/cover/original/62e9cd9ea4642f90d57de93280d67669.jpg',
        publishedAt: 'Recent Upload',
        views: '5.8K',
        likes: '634',
        comments: '71'
      },
      {
        id: 'yt-4',
        videoId: '',
        type: 'यादें · Post / Video',
        title: 'बुबु बाजार जाणी रो — कुमाऊँनी काव्य',
        description: 'कुमाऊँनी बोली और पहाड़ी संस्कृति की मीठी यादें।',
        thumbnail: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800&q=80',
        publishedAt: 'Recent Upload',
        views: '1.9K',
        likes: '215',
        comments: '31'
      }
    ]
  };

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatCompact(n) {
    const num = Number(n);
    if (Number.isNaN(num)) return String(n || '0');
    return new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(num);
  }

  function renderProfile(profile) {
    document.getElementById('yt-channel-name').textContent = profile.name;
    document.getElementById('yt-handle').textContent = profile.handle;
    document.getElementById('yt-desc').textContent = profile.description;
    document.getElementById('yt-avatar').src = profile.avatar;
    document.getElementById('yt-subs').textContent = profile.subscribers;
    document.getElementById('yt-videos-count').textContent = profile.videoCount;
    document.getElementById('yt-total-views').textContent = profile.totalViews;
  }

  function openVideoModal(video) {
    if (!video.videoId) {
      window.open(YT_CONFIG.channelUrl + '/videos', '_blank', 'noopener');
      return;
    }
    const ov = document.getElementById('yt-modal-ov');
    const title = document.getElementById('yt-modal-title');
    const frame = document.getElementById('yt-player-frame');
    title.textContent = video.title;
    frame.src = `https://www.youtube.com/embed/${encodeURIComponent(video.videoId)}?autoplay=1`;
    ov.classList.add('open');
  }

  function closeVideoModal() {
    const ov = document.getElementById('yt-modal-ov');
    const frame = document.getElementById('yt-player-frame');
    frame.src = '';
    ov.classList.remove('open');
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
            <img class="vc-thumb" src="${escapeHtml(v.thumbnail)}" alt="${escapeHtml(v.title)}" />
            <span class="vc-badge">${escapeHtml(v.type)}</span>
            <div class="vc-play"><div class="vc-play-circle">▶</div></div>
          </div>
          <div class="vc-body">
            <h3 class="vc-title">${escapeHtml(v.title)}</h3>
            <p class="vc-desc">${escapeHtml(v.description)}</p>
            <div class="vc-metrics">
              <span>👁 ${escapeHtml(v.views)} views</span>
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
      description: ch.snippet.description || YT_CONFIG.fallbackProfile.description,
      avatar: ch.snippet.thumbnails?.high?.url || YT_CONFIG.fallbackProfile.avatar,
      subscribers: formatCompact(ch.statistics.subscriberCount),
      videoCount: formatCompact(ch.statistics.videoCount),
      totalViews: formatCompact(ch.statistics.viewCount)
    };

    const searchUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&channelId=${encodeURIComponent(channelId)}&maxResults=12&order=date&type=video&key=${encodeURIComponent(apiKey)}`;
    const sRes = await fetch(searchUrl);
    const sJson = await sRes.json();
    const ids = (sJson.items || []).map((i) => i.id.videoId).filter(Boolean);

    let videos = YT_CONFIG.fallbackVideos;
    if (ids.length > 0) {
      const vUrl = `https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics&id=${ids.join(',')}&key=${encodeURIComponent(apiKey)}`;
      const vRes = await fetch(vUrl);
      const vJson = await vRes.json();
      videos = (vJson.items || []).map((item) => ({
        id: item.id,
        videoId: item.id,
        type: 'YouTube Video',
        title: item.snippet.title,
        description: item.snippet.description,
        thumbnail: item.snippet.thumbnails?.high?.url || item.snippet.thumbnails?.medium?.url,
        publishedAt: new Date(item.snippet.publishedAt).toLocaleDateString('hi-IN'),
        views: formatCompact(item.statistics.viewCount),
        likes: formatCompact(item.statistics.likeCount),
        comments: formatCompact(item.statistics.commentCount)
      }));
    }

    return { profile, videos };
  }

  document.addEventListener('DOMContentLoaded', async () => {
    let allVideos = YT_CONFIG.fallbackVideos;
    renderProfile(YT_CONFIG.fallbackProfile);
    renderVideos(allVideos);

    try {
      const live = await fetchLiveFromYouTubeAPI();
      if (live) {
        renderProfile(live.profile);
        allVideos = live.videos;
        renderVideos(allVideos);
      }
    } catch (err) {
      console.warn('YouTube live API skipped:', err);
    }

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
  });
})();
