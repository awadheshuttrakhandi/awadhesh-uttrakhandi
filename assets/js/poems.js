/**
 * Public Website Poems & Stories Loader (Supabase Integration)
 * Preserves existing PD/CAT_MAP/EMOJI_MAP/LIKES_DATA, search, filter, featured, and modal.
 */
(function (global) {
  'use strict';

  const CATEGORY_EMOJI = {
    'प्रेम': '❤️',
    'पहाड़': '🏔️',
    'भक्ति': '🕉️',
    'देश': '🇮🇳',
    'यादें': '🕰️',
    'जीवन': '🌱'
  };

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function setGridState(state, message) {
    const pgrid = document.getElementById('pgrid');
    const emptyEl = document.getElementById('search-empty');
    let statusEl = document.getElementById('poems-status-banner');

    if (!statusEl && pgrid && pgrid.parentNode) {
      statusEl = document.createElement('div');
      statusEl.id = 'poems-status-banner';
      statusEl.style.cssText =
        'text-align:center;padding:18px 20px;margin:0 auto 18px;max-width:680px;' +
        'font-family:"Noto Serif Devanagari",serif;font-size:0.95rem;color:var(--gold,#d4a574);' +
        'border:1px solid rgba(212,165,116,0.22);border-radius:10px;background:rgba(10,15,28,0.55);display:none;';
      pgrid.parentNode.insertBefore(statusEl, pgrid);
    }

    if (!statusEl) return;

    if (state === 'loading') {
      statusEl.textContent = message || 'कविताएँ लोड हो रही हैं…';
      statusEl.style.display = 'block';
    } else if (state === 'error') {
      statusEl.textContent = message || 'कविताएँ लोड करने में समस्या आई। स्थानीय संग्रह दिखाया जा रहा है।';
      statusEl.style.display = 'block';
    } else if (state === 'empty') {
      statusEl.style.display = 'none';
      if (emptyEl) emptyEl.classList.add('show');
    } else {
      statusEl.style.display = 'none';
    }
  }

  function renderPoemCardsFromData(poemsMap, catMap, emojiMap, likesMap, defaultLikes) {
    const pgrid = document.getElementById('pgrid');
    if (!pgrid) return;

    pgrid.innerHTML = '';
    const ids = Object.keys(poemsMap);

    if (ids.length === 0) {
      setGridState('empty');
      return;
    }

    ids.forEach((id, i) => {
      const p = poemsMap[id];
      const cat = catMap[id] || p.category || 'जीवन';
      const emoji = emojiMap[id] || CATEGORY_EMOJI[cat] || '📜';
      const likes = likesMap[id] || defaultLikes;

      const card = document.createElement('div');
      card.className = 'poem-card';
      card.dataset.cat = cat;
      card.onclick = () => global.openMod(id);

      const tagsHtml = cat
        .split(' ')
        .map((t) => `<span class="ptag">${escapeHtml(t)}</span>`)
        .join('');

      const imgHtml = p.img
        ? `<img class="pc-img" src="${escapeHtml(p.img)}" alt="${escapeHtml(p.title)}" onerror="this.outerHTML='<div class=pc-ph>${emoji}</div>'">`
        : `<div class="pc-ph">${emoji}</div>`;

      const firstLine = (p.description && p.description.trim())
        ? p.description.trim()
        : (p.text || '').split('\n')[0];

      card.innerHTML = `
        <div class="pc-img-wrap">
          <div class="pc-num">${String(i + 1).padStart(2, '0')}</div>
          <div class="pc-tags">${tagsHtml}</div>
          ${imgHtml}
        </div>
        <div class="pc-body">
          <div class="pc-title">${escapeHtml(p.title)}</div>
          <div class="pc-exc">${escapeHtml(firstLine)}</div>
        </div>
        <div class="cl-row">
          <button class="cl" onclick="event.stopPropagation();cL('${escapeHtml(id)}')">♥ <span id="lc-${escapeHtml(id)}">${likes.lc}</span></button>
          <button class="cd" onclick="event.stopPropagation();cD('${escapeHtml(id)}')">✕ <span id="dc-${escapeHtml(id)}">${likes.dc}</span></button>
        </div>
        <div class="pc-foot">
          <span class="pc-meta">⏱ १ मिनट</span>
          <span class="pc-rd">पढ़ें →</span>
        </div>
      `;
      pgrid.appendChild(card);
    });

    // Re-apply active category/search filter if any
    const activeBtn = document.querySelector('.fb.active');
    if (activeBtn) {
      activeBtn.click();
    }
  }

  function updateFeaturedSection(featuredPoem, featuredId) {
    if (!featuredPoem) return;
    const section = document.getElementById('featured');
    if (!section) return;

    const eyebrow = section.querySelector('.feat-eyebrow');
    const nameEl = section.querySelector('.feat-name');
    const textEl = section.querySelector('.feat-text');
    const readBtn = section.querySelector('.feat-actions .btn-c');

    if (eyebrow) {
      eyebrow.textContent = `${featuredPoem.category || 'काव्य'} · Featured`;
    }
    if (nameEl) {
      nameEl.textContent = featuredPoem.title;
    }
    if (textEl) {
      const previewLines = (featuredPoem.text || '').split('\n').slice(0, 9).join('\n');
      textEl.textContent = previewLines;
    }
    if (readBtn) {
      readBtn.setAttribute('onclick', `openMod('${featuredId}')`);
    }
  }

  function renderStoriesSection(stories) {
    if (!Array.isArray(stories) || stories.length === 0) return;
    const section = document.getElementById('stories');
    if (!section) return;

    // Remove existing dynamic story cards while preserving section header
    section.querySelectorAll('.story-card').forEach((el) => el.remove());

    stories.forEach((story) => {
      const storyId = `story_${story.id}`;
      if (typeof PD !== 'undefined') {
        PD[storyId] = {
          tag: 'कहानी · Story',
          title: story.title,
          sm: 'https://storymirror.com/profile/mnr7gsj8/awadhesh-uttrakhandi',
          img: story.image_url || '',
          text: story.content
        };
      }

      const card = document.createElement('div');
      card.className = 'story-card';
      card.onclick = () => global.openMod(storyId);

      const imgHtml = story.image_url
        ? `<img class="st-img" src="${escapeHtml(story.image_url)}" alt="${escapeHtml(story.title)}" onerror="this.style.background='var(--bg-2)';this.outerHTML='<div class=pc-ph style=min-height:220px>📖</div>'">`
        : `<div class="pc-ph" style="min-height:220px">📖</div>`;

      const excerpt = (story.description && story.description.trim())
        ? story.description.trim()
        : (story.content || '').slice(0, 140) + '…';

      card.innerHTML = `
        ${imgHtml}
        <div class="st-info">
          <h3 class="st-title">${escapeHtml(story.title)}</h3>
          <div class="st-tags">
            <span class="ptag">कहानी</span>
            <span class="ptag">Story</span>
          </div>
          <p class="st-exc">${escapeHtml(excerpt)}</p>
          <a class="st-link" onclick="event.stopPropagation();openMod('${escapeHtml(storyId)}')">पूरी कहानी पढ़ें →</a>
        </div>
      `;
      section.appendChild(card);
    });
  }

  async function loadFromSupabase() {
    if (!global.SUPABASE_CONFIG || !global.SUPABASE_CONFIG.isConfigured()) {
      return;
    }

    const client = global.SUPABASE_CONFIG.getClient();
    if (!client) return;

    setGridState('loading');

    try {
      const [poemsRes, storiesRes] = await Promise.all([
        client
          .from('poems')
          .select('id, title, content, description, category, image_url, is_featured, status, created_at')
          .eq('status', 'published')
          .order('created_at', { ascending: false }),
        client
          .from('stories')
          .select('id, title, content, description, image_url, status, created_at')
          .eq('status', 'published')
          .order('created_at', { ascending: false })
      ]);

      if (poemsRes.error) throw poemsRes.error;

      const remotePoems = poemsRes.data || [];
      const pdRef = typeof PD !== 'undefined' ? PD : global.PD;
      const catRef = typeof CAT_MAP !== 'undefined' ? CAT_MAP : global.CAT_MAP;
      const emojiRef = typeof EMOJI_MAP !== 'undefined' ? EMOJI_MAP : global.EMOJI_MAP;
      const likesRef = typeof LIKES_DATA !== 'undefined' ? LIKES_DATA : (global.LIKES_DATA || {});
      const defLikesRef = typeof DEFAULT_LIKES !== 'undefined' ? DEFAULT_LIKES : (global.DEFAULT_LIKES || { lc: 24, dc: 3 });

      if (remotePoems.length > 0 && pdRef && catRef && emojiRef) {
        // Merge remote poems into PD (remote poems appear first)
        const mergedPD = {};
        let featuredEntry = null;

        remotePoems.forEach((row) => {
          const key = `sb_${row.id}`;
          const poemObj = {
            tag: `${row.category} · काव्य`,
            title: row.title,
            description: row.description || '',
            category: row.category,
            sm: 'https://storymirror.com/profile/mnr7gsj8/awadhesh-uttrakhandi',
            img: row.image_url || '',
            text: row.content
          };
          mergedPD[key] = poemObj;
          catRef[key] = row.category || 'जीवन';
          emojiRef[key] = CATEGORY_EMOJI[row.category] || '📜';

          if (row.is_featured && !featuredEntry) {
            featuredEntry = { id: key, poem: poemObj };
          }
        });

        // Keep existing static poems as well
        Object.keys(pdRef).forEach((k) => {
          if (!mergedPD[k]) mergedPD[k] = pdRef[k];
        });

        Object.keys(pdRef).forEach((k) => delete pdRef[k]);
        Object.assign(pdRef, mergedPD);

        renderPoemCardsFromData(
          pdRef,
          catRef,
          emojiRef,
          likesRef,
          defLikesRef
        );

        if (featuredEntry) {
          updateFeaturedSection(featuredEntry.poem, featuredEntry.id);
        }
      }

      if (!storiesRes.error && storiesRes.data && storiesRes.data.length > 0) {
        renderStoriesSection(storiesRes.data);
      }

      setGridState('ready');
    } catch (err) {
      console.error('Supabase load error:', err);
      setGridState('error');
    }
  }

  const ADMIN_EMAIL = 'awadheshuttrakhandi@gmail.com';

  function initTopRightAuth() {
    const authBtn = document.getElementById('nav-auth-btn');
    const shareBtn = document.getElementById('nav-share-btn');
    const logoutBtn = document.getElementById('nav-logout-btn');
    const modalOv = document.getElementById('auth-modal-ov');
    const closeBtn = document.getElementById('auth-modal-close');
    const form = document.getElementById('site-auth-form');
    const emailInp = document.getElementById('site-auth-email');
    const passInp = document.getElementById('site-auth-password');
    const msgEl = document.getElementById('site-auth-msg');
    const submitBtn = document.getElementById('site-auth-submit');
    const toggleBtn = document.getElementById('site-auth-toggle');
    const titleEl = document.getElementById('auth-modal-title');

    const shareOv = document.getElementById('share-modal-ov');
    const shareClose = document.getElementById('share-modal-close');
    const vpForm = document.getElementById('visitor-poem-form');
    const vpAuthor = document.getElementById('vp-author');
    const vpCategory = document.getElementById('vp-category');
    const vpTitle = document.getElementById('vp-title');
    const vpContent = document.getElementById('vp-content');
    const vpMsg = document.getElementById('vp-msg');
    const vpSubmit = document.getElementById('vp-submit');
    if (!authBtn || !modalOv || !form) return;

    let isSignUp = false;
    let currentUser = null;
    const client = global.SUPABASE_CONFIG && global.SUPABASE_CONFIG.getClient();

    function openAuthModal() {
      modalOv.style.display = 'flex';
      if (msgEl) msgEl.style.display = 'none';
    }
    function closeAuthModal() {
      modalOv.style.display = 'none';
    }
    function openShareModal() {
      if (!shareOv) return;
      if (vpMsg) vpMsg.style.display = 'none';
      if (vpAuthor && currentUser && !vpAuthor.value) {
        vpAuthor.value = (currentUser.email || '').split('@')[0];
      }
      shareOv.style.display = 'flex';
    }
    function closeShareModal() {
      if (shareOv) shareOv.style.display = 'none';
    }

    function updateNavForUser(user) {
      currentUser = user;
      if (!user) {
        authBtn.textContent = '✦ Sign In';
        authBtn.onclick = openAuthModal;
        if (shareBtn) shareBtn.style.display = 'none';
        if (logoutBtn) logoutBtn.style.display = 'none';
        return;
      }
      const isAdmin = (user.email || '').toLowerCase() === ADMIN_EMAIL.toLowerCase();
      if (isAdmin) {
        authBtn.textContent = '✦ Poetry Studio →';
        authBtn.onclick = () => {
          window.location.href = 'admin/';
        };
      } else {
        const shortName = (user.email || 'Member').split('@')[0];
        authBtn.textContent = `✦ ${shortName}`;
        authBtn.onclick = null;
      }
      if (shareBtn) {
        shareBtn.style.display = 'inline-flex';
        shareBtn.onclick = openShareModal;
      }
      if (logoutBtn) {
        logoutBtn.style.display = 'inline-flex';
      }
    }

    if (shareClose) shareClose.addEventListener('click', closeShareModal);
    if (shareOv) {
      shareOv.addEventListener('click', (e) => {
        if (e.target === shareOv) closeShareModal();
      });
    }

    if (vpForm) {
      vpForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!client || !currentUser) return;
        vpMsg.style.display = 'none';
        vpSubmit.disabled = true;
        vpSubmit.textContent = 'Sending…';

        const { error } = await client.from('poem_submissions').insert([
          {
            author_name: vpAuthor.value.trim(),
            author_email: currentUser.email,
            title: vpTitle.value.trim(),
            category: vpCategory.value,
            content: vpContent.value.trim(),
            status: 'pending'
          }
        ]);

        vpSubmit.disabled = false;
        vpSubmit.textContent = '✦ Send Poem to Awadhesh';

        if (error) {
          vpMsg.textContent = error.message;
          vpMsg.style.color = '#ffb4b4';
          vpMsg.style.display = 'block';
          return;
        }

        vpForm.reset();
        vpMsg.textContent = 'धन्यवाद! आपकी कविता सफलतापूर्वक भेज दी गई है।';
        vpMsg.style.color = '#6ec492';
        vpMsg.style.display = 'block';
      });
    }

    authBtn.onclick = openAuthModal;
    if (closeBtn) closeBtn.addEventListener('click', closeAuthModal);
    modalOv.addEventListener('click', (e) => {
      if (e.target === modalOv) closeAuthModal();
    });

    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        isSignUp = !isSignUp;
        titleEl.textContent = isSignUp ? 'Create Visitor Account' : 'Member & Studio Sign In';
        submitBtn.textContent = isSignUp ? 'Sign Up' : 'Sign In';
        toggleBtn.textContent = isSignUp ? 'Already have an account? Sign In' : 'New visitor? Create an account';
        if (msgEl) msgEl.style.display = 'none';
      });
    }

    if (logoutBtn && client) {
      logoutBtn.addEventListener('click', async () => {
        await client.auth.signOut();
        updateNavForUser(null);
      });
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!client) return;
      msgEl.style.display = 'none';
      submitBtn.disabled = true;
      submitBtn.textContent = isSignUp ? 'Creating…' : 'Signing in…';

      const email = emailInp.value.trim();
      const password = passInp.value;

      const res = isSignUp
        ? await client.auth.signUp({ email, password })
        : await client.auth.signInWithPassword({ email, password });

      submitBtn.disabled = false;
      submitBtn.textContent = isSignUp ? 'Sign Up' : 'Sign In';

      if (res.error) {
        msgEl.textContent = res.error.message;
        msgEl.style.color = '#ffb4b4';
        msgEl.style.display = 'block';
        return;
      }

      if (isSignUp && !res.data.session) {
        msgEl.textContent = 'Account created! Please check your email to confirm, then Sign In.';
        msgEl.style.color = '#6ec492';
        msgEl.style.display = 'block';
        return;
      }

      const user = res.data.user;
      updateNavForUser(user);
      closeAuthModal();

      if (user && (user.email || '').toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
        window.location.href = 'admin/';
      }
    });

    if (client) {
      client.auth.getSession().then(({ data }) => {
        updateNavForUser(data?.session?.user || null);
      });
      client.auth.onAuthStateChange((_event, session) => {
        updateNavForUser(session?.user || null);
      });
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    loadFromSupabase();
    initTopRightAuth();
  });
})(window);
