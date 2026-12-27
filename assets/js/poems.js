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
        ? `<img class="pc-img" loading="lazy" decoding="async" src="${escapeHtml(p.img)}" alt="${escapeHtml(p.title)}" onerror="this.outerHTML='<div class=pc-ph>${emoji}</div>'">`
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
    const vpEmail = document.getElementById('vp-email');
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
      if (vpEmail && currentUser && !vpEmail.value) {
        vpEmail.value = currentUser.email || '';
      }
      shareOv.style.display = 'flex';
    }
    function closeShareModal() {
      if (shareOv) shareOv.style.display = 'none';
    }

    function updateNavForUser(user) {
      currentUser = user;
      if (shareBtn) {
        if (shareBtn.dataset.disabledByAdmin === '1') {
          shareBtn.style.display = 'none';
        } else {
          shareBtn.style.display = 'inline-flex';
          shareBtn.onclick = openShareModal;
        }
      }
      if (!user) {
        authBtn.textContent = '✦ Sign In';
        authBtn.onclick = openAuthModal;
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
      if (logoutBtn) {
        logoutBtn.style.display = 'inline-flex';
      }
    }

    if (shareBtn) {
      shareBtn.style.display = shareBtn.dataset.disabledByAdmin === '1' ? 'none' : 'inline-flex';
      shareBtn.onclick = openShareModal;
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
        if (!client) return;
        vpMsg.style.display = 'none';
        vpSubmit.disabled = true;
        vpSubmit.textContent = 'Sending…';

        const contact = (currentUser && currentUser.email) || (vpEmail && vpEmail.value.trim()) || 'Guest Visitor';
        const { error } = await client.from('poem_submissions').insert([
          {
            author_name: vpAuthor.value.trim(),
            author_email: contact,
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

  // ── PERSISTENT STATS, COMMENTS, AUDIO RECITATION, MOUNTAIN AMBIENCE & DIRECT SHARE ──
  const remoteStatsMap = {};

  async function loadPoemStats() {
    const client = global.SUPABASE_CONFIG && global.SUPABASE_CONFIG.getClient();
    if (!client) return;
    try {
      const { data, error } = await client.from('poem_stats').select('poem_key, views, likes, dislikes');
      if (error || !Array.isArray(data)) return;
      data.forEach((row) => {
        remoteStatsMap[row.poem_key] = row;
        const lcEl = document.getElementById(`lc-${row.poem_key}`);
        const dcEl = document.getElementById(`dc-${row.poem_key}`);
        if (lcEl && row.likes > 0) lcEl.textContent = row.likes;
        if (dcEl && row.dislikes > 0) dcEl.textContent = row.dislikes;
      });
    } catch (e) {
      console.warn('Stats load skipped:', e);
    }
  }

  async function incrementMetric(poemKey, field) {
    const client = global.SUPABASE_CONFIG && global.SUPABASE_CONFIG.getClient();
    if (!client || !poemKey) return null;
    try {
      const { data, error } = await client.rpc('increment_poem_metric', { p_key: poemKey, p_field: field });
      if (!error && data) {
        remoteStatsMap[poemKey] = data;
        return data;
      }
    } catch (e) {
      console.warn('Metric rpc skipped:', e);
    }
    return null;
  }

  async function loadModalComments(poemKey) {
    const listEl = document.getElementById('m-comments-list');
    if (!listEl) return;
    const client = global.SUPABASE_CONFIG && global.SUPABASE_CONFIG.getClient();
    if (!client) {
      listEl.innerHTML = '<div style="font-size:0.82rem;color:#a69d90;">Comments available when connected to Supabase.</div>';
      return;
    }
    listEl.innerHTML = '<div style="font-size:0.82rem;color:#a69d90;">Loading comments…</div>';
    const { data, error } = await client
      .from('poem_comments')
      .select('id, author_name, comment, created_at')
      .eq('poem_key', poemKey)
      .order('created_at', { ascending: false })
      .limit(30);

    if (error || !data || data.length === 0) {
      listEl.innerHTML = '<div style="font-size:0.82rem;color:#a69d90;">अभी कोई टिप्पणी नहीं है — पहली टिप्पणी आप लिखें!</div>';
      return;
    }

    listEl.innerHTML = data
      .map(
        (c) => `
        <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(212,165,116,0.14);border-radius:8px;padding:8px 12px;">
          <div style="display:flex;justify-content:space-between;font-size:0.75rem;color:#d4a574;margin-bottom:3px;">
            <strong>${escapeHtml(c.author_name)}</strong>
            <span style="color:#8a8275;">${new Date(c.created_at).toLocaleDateString('hi-IN')}</span>
          </div>
          <div style="font-size:0.86rem;color:#f5efe6;">${escapeHtml(c.comment)}</div>
        </div>
      `
      )
      .join('');
  }

  function initReaderEnhancements() {
    let activePoemKey = null;
    let isSpeaking = false;
    let speechTimer = null;
    let audioCtx = null;
    let ambienceNodes = null;

    const listenBtn = document.getElementById('m-listen-btn');
    const ambBtn = document.getElementById('m-ambience-btn');
    const fontDec = document.getElementById('m-font-dec');
    const fontInc = document.getElementById('m-font-inc');
    const waShare = document.getElementById('m-wa-share');
    const copyLink = document.getElementById('m-copy-link');
    const viewsBadge = document.getElementById('m-views-badge');
    const txtEl = document.getElementById('m-txt');
    const commentForm = document.getElementById('m-comment-form');
    const mcName = document.getElementById('mc-name');
    const mcText = document.getElementById('mc-text');

    function stopSpeech() {
      if (speechTimer) {
        clearTimeout(speechTimer);
        speechTimer = null;
      }
      if (global.speechSynthesis) global.speechSynthesis.cancel();
      isSpeaking = false;
      if (listenBtn) listenBtn.textContent = '🎙️ कविता सुनें';
    }

    function stopAmbience() {
      if (ambienceNodes) {
        try {
          ambienceNodes.oscs.forEach((o) => o.stop());
          ambienceNodes.ctx.close();
        } catch {}
        ambienceNodes = null;
      }
      if (ambBtn) ambBtn.textContent = '🏔️ पहाड़ी ध्वनि';
    }

    // Wrap openMod & closeMod to sync views, comments, and stop audio on close
    if (typeof global.openMod === 'function') {
      const origOpen = global.openMod;
      global.openMod = function (id) {
        origOpen(id);
        activePoemKey = id;
        stopSpeech();

        // Update URL hash/query cleanly without reload
        try {
          const url = new URL(window.location.href);
          url.searchParams.set('poem', id);
          window.history.replaceState({}, '', url.toString());
        } catch {}

        // Update real stats & increment view
        const st = remoteStatsMap[id];
        if (viewsBadge) viewsBadge.textContent = `👁 ${(st ? st.views : 0) + 1} views`;
        if (st) {
          const mLc = document.getElementById('m-lc');
          const mDc = document.getElementById('m-dc');
          if (mLc && st.likes > 0) mLc.textContent = st.likes;
          if (mDc && st.dislikes > 0) mDc.textContent = st.dislikes;
        }
        incrementMetric(id, 'views').then((updated) => {
          if (updated && viewsBadge && activePoemKey === id) {
            viewsBadge.textContent = `👁 ${updated.views} views`;
          }
        });
        loadModalComments(id);
      };
    }

    if (typeof global.closeMod === 'function') {
      const origClose = global.closeMod;
      global.closeMod = function () {
        stopSpeech();
        stopAmbience();
        origClose();
      };
    }

    // Hook likes to persist in Supabase
    if (typeof global.cL === 'function') {
      const origCL = global.cL;
      global.cL = function (id) {
        origCL(id);
        incrementMetric(id, 'likes').then((updated) => {
          if (updated) {
            const lcEl = document.getElementById(`lc-${id}`);
            const mLc = document.getElementById('m-lc');
            if (lcEl) lcEl.textContent = updated.likes;
            if (mLc && activePoemKey === id) mLc.textContent = updated.likes;
          }
        });
      };
    }
    if (typeof global.cD === 'function') {
      const origCD = global.cD;
      global.cD = function (id) {
        origCD(id);
        incrementMetric(id, 'dislikes').then((updated) => {
          if (updated) {
            const dcEl = document.getElementById(`dc-${id}`);
            const mDc = document.getElementById('m-dc');
            if (dcEl) dcEl.textContent = updated.dislikes;
            if (mDc && activePoemKey === id) mDc.textContent = updated.dislikes;
          }
        });
      };
    }

    // Emotion-Aware AI Hindi Voice Recitation (Reads & analyzes poem Rasa first, then adapts voice)
    function analyzePoemMood(tag, title, body) {
      const text = `${tag} ${title} ${body}`.toLowerCase();
      if (/देश|संघर्ष|लहू|वतन|शौर्य|भरत|जीत|वीर|patriotic/.test(text)) {
        return { label: 'वीर रस', rate: 0.96, pitch: 1.08, pauseMs: 420 };
      }
      if (/भक्ति|महादेव|शिव|राम|माँ|द्रोण|पुष्प|स्तुति|प्रार्थना/.test(text)) {
        return { label: 'भक्ति भाव', rate: 0.78, pitch: 0.88, pauseMs: 620 };
      }
      if (/दर्द|आँसू|धुँधला|अधूरी|याद|प्रतीक्षा|खलिश|हद|बिछड़|रात|अंधकार/.test(text)) {
        return { label: 'करुण भाव', rate: 0.79, pitch: 0.91, pauseMs: 650 };
      }
      if (/प्रेम|प्यार|गुलाब|आँखों|बहार|उमंग|लग जा गले|सुरमई|romance/.test(text)) {
        return { label: 'प्रेम भाव', rate: 0.85, pitch: 1.05, pauseMs: 520 };
      }
      if (/पहाड़|उत्तराखंड|हिमालय|चीड़|धरती|पेड़|प्रकृति|कुमाऊँ/.test(text)) {
        return { label: 'पहाड़ी सुर', rate: 0.84, pitch: 0.97, pauseMs: 550 };
      }
      return { label: 'काव्य भाव', rate: 0.85, pitch: 0.98, pauseMs: 520 };
    }

    function pickBestHindiVoice() {
      const voices = global.speechSynthesis ? global.speechSynthesis.getVoices() : [];
      return (
        voices.find((v) => /hi-IN/i.test(v.lang) && /google|swara|madhur|hemant|kalpana/i.test(v.name)) ||
        voices.find((v) => /hi-IN/i.test(v.lang)) ||
        voices.find((v) => /en-IN/i.test(v.lang)) ||
        null
      );
    }

    function stopAdaptiveSpeech() {
      stopSpeech();
    }

    if (listenBtn) {
      listenBtn.addEventListener('click', () => {
        if (!global.speechSynthesis) {
          alert('Your browser does not support voice recitation.');
          return;
        }
        if (isSpeaking) {
          stopAdaptiveSpeech();
          return;
        }

        const tag = document.getElementById('m-tag')?.textContent || '';
        const title = document.getElementById('m-title')?.textContent || '';
        const body = txtEl?.textContent || '';
        const mood = analyzePoemMood(tag, title, body);
        const voice = pickBestHindiVoice();

        // Split into title + non-empty lines/stanzas for expressive pacing
        const segments = [title, ...body.split('\n')].map((s) => s.trim()).filter(Boolean);
        let idx = 0;
        isSpeaking = true;
        listenBtn.textContent = `⏹ रोकें · ${mood.label}`;

        function speakNext() {
          if (!isSpeaking || idx >= segments.length) {
            stopAdaptiveSpeech();
            return;
          }
          const line = segments[idx++];
          const utter = new SpeechSynthesisUtterance(line);
          utter.lang = 'hi-IN';
          if (voice) utter.voice = voice;

          // Subtle line-level emotional modulation
          let pitch = mood.pitch;
          let rate = mood.rate;
          if (line.includes('?')) pitch += 0.08;
          else if (line.includes('!') || line.includes('॥')) {
            pitch += 0.05;
            rate += 0.04;
          } else if (idx === 1) {
            rate -= 0.04; // calm title introduction
          }

          utter.pitch = Math.max(0.75, Math.min(1.25, pitch));
          utter.rate = Math.max(0.7, Math.min(1.15, rate));
          utter.onend = () => {
            if (!isSpeaking) return;
            speechTimer = setTimeout(speakNext, mood.pauseMs);
          };
          utter.onerror = stopAdaptiveSpeech;
          global.speechSynthesis.speak(utter);
        }

        speakNext();
      });
    }

    // Soft Himalayan Ambient Drone (Web Audio API — zero broken external audio links)
    if (ambBtn) {
      ambBtn.addEventListener('click', () => {
        if (ambienceNodes) {
          stopAmbience();
          return;
        }
        try {
          const Ctx = global.AudioContext || global.webkitAudioContext;
          audioCtx = new Ctx();
          const master = audioCtx.createGain();
          master.gain.value = 0.04;
          master.connect(audioCtx.destination);
          const freqs = [146.83, 220.0, 293.66]; // D3, A3, D4 calm Himalayan tanpura chord
          const oscs = freqs.map((f) => {
            const osc = audioCtx.createOscillator();
            osc.type = 'sine';
            osc.frequency.value = f;
            osc.connect(master);
            osc.start();
            return osc;
          });
          ambienceNodes = { ctx: audioCtx, oscs };
          ambBtn.textContent = '🔇 ध्वनि बंद';
        } catch {}
      });
    }

    // Reader Font Size
    if (fontDec && txtEl) {
      fontDec.addEventListener('click', () => {
        const cur = parseFloat(getComputedStyle(txtEl).fontSize) || 18;
        txtEl.style.fontSize = `${Math.max(14, cur - 2)}px`;
      });
    }
    if (fontInc && txtEl) {
      fontInc.addEventListener('click', () => {
        const cur = parseFloat(getComputedStyle(txtEl).fontSize) || 18;
        txtEl.style.fontSize = `${Math.min(28, cur + 2)}px`;
      });
    }

    // WhatsApp & Direct Link Share
    function getShareUrl() {
      const url = new URL(window.location.href);
      if (activePoemKey) url.searchParams.set('poem', activePoemKey);
      return url.toString();
    }
    if (waShare) {
      waShare.addEventListener('click', () => {
        const title = document.getElementById('m-title')?.textContent || 'कविता';
        const lines = (txtEl?.textContent || '').split('\n').slice(0, 3).join('\n');
        const msg = `*${title}*\n${lines}\n\nपूरी कविता पढ़ें:\n${getShareUrl()}`;
        window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
      });
    }
    if (copyLink) {
      copyLink.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(getShareUrl());
          copyLink.textContent = '✓ Copied!';
          setTimeout(() => { copyLink.textContent = '🔗 Link'; }, 1800);
        } catch {}
      });
    }

    // Public Shareable Poem Card PNG Download
    const cardDlBtn = document.getElementById('m-card-dl');
    if (cardDlBtn) {
      cardDlBtn.addEventListener('click', () => {
        const title = document.getElementById('m-title')?.textContent || 'कविता';
        const tag = document.getElementById('m-tag')?.textContent || 'काव्य';
        const body = txtEl?.textContent || '';
        const canvas = document.createElement('canvas');
        canvas.width = 1080;
        canvas.height = 1350;
        const ctx = canvas.getContext('2d');

        const grad = ctx.createLinearGradient(0, 0, 1080, 1350);
        grad.addColorStop(0, '#05070c');
        grad.addColorStop(0.5, '#12151f');
        grad.addColorStop(1, '#05070c');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 1080, 1350);

        ctx.strokeStyle = '#d4a574';
        ctx.lineWidth = 3;
        ctx.strokeRect(48, 48, 984, 1254);

        ctx.textAlign = 'center';
        ctx.fillStyle = '#f4d399';
        ctx.font = '600 26px "Noto Serif Devanagari", serif';
        ctx.fillText(`✦  ${tag}  ✦`, 540, 145);

        ctx.font = '700 50px "Noto Serif Devanagari", serif';
        ctx.fillText(title, 540, 235);

        ctx.font = '400 32px "Noto Serif Devanagari", serif';
        ctx.fillStyle = '#f5efe6';
        const lines = body.split('\n').slice(0, 14);
        let y = 340;
        lines.forEach((l) => {
          ctx.fillText(l.trim().slice(0, 48), 540, y);
          y += 56;
        });

        ctx.fillStyle = '#d4a574';
        ctx.font = '600 28px "Noto Serif Devanagari", serif';
        ctx.fillText('— अवधेश उत्तराखंडी', 540, 1190);
        ctx.fillStyle = '#a69d90';
        ctx.font = '500 20px Inter, sans-serif';
        ctx.fillText('awadheshuttrakhandi.github.io/awadhesh-uttrakhandi/', 540, 1235);

        const link = document.createElement('a');
        link.download = `${title.replace(/[^\w\u0900-\u097F-]+/g, '-')}-card.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
      });
    }

    // Persistent Phone Favourites (localStorage for visitor's own bookmarks + 🔖 Saved Filter)
    const FAV_STORAGE_KEY = 'awadhesh_saved_poems';
    let savedList = [];
    try {
      const rawFav = localStorage.getItem(FAV_STORAGE_KEY);
      if (rawFav) savedList = JSON.parse(rawFav);
    } catch {}
    const savedSet = new Set(Array.isArray(savedList) ? savedList : []);
    function persistSaved() {
      try {
        localStorage.setItem(FAV_STORAGE_KEY, JSON.stringify([...savedSet]));
      } catch {}
    }

    const bmBtn = document.getElementById('m-bookmark-btn');
    function syncBookmarkBtn() {
      if (!bmBtn || !activePoemKey) return;
      bmBtn.textContent = savedSet.has(activePoemKey) ? '🔖 Saved ✓' : '🔖 Save';
    }
    if (bmBtn) {
      bmBtn.addEventListener('click', () => {
        if (!activePoemKey) return;
        if (savedSet.has(activePoemKey)) savedSet.delete(activePoemKey);
        else savedSet.add(activePoemKey);
        persistSaved();
        syncBookmarkBtn();
        const savedFilterBtn = document.querySelector('.fb[data-cat="__saved__"]');
        if (savedFilterBtn && savedFilterBtn.classList.contains('active')) {
          savedFilterBtn.click();
        }
      });
    }

    // Sticky Mobile Bottom Nav actions
    document.getElementById('mbn-search')?.addEventListener('click', () => {
      const inp = document.getElementById('searchInp');
      if (inp) {
        inp.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTimeout(() => inp.focus(), 300);
      }
    });
    document.getElementById('mbn-favs')?.addEventListener('click', () => {
      const savedBtn = document.querySelector('.fb[data-cat="__saved__"]');
      if (savedBtn) {
        savedBtn.click();
        document.getElementById('poems')?.scrollIntoView({ behavior: 'smooth' });
      }
    });
    if (typeof global.openMod === 'function') {
      const prevOpen = global.openMod;
      global.openMod = function (id) {
        prevOpen(id);
        activePoemKey = id;
        syncBookmarkBtn();
      };
    }

    // Saved Filter Hook
    document.querySelectorAll('.fb[data-cat="__saved__"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.fb').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const cards = document.querySelectorAll('.poem-card');
        let shown = 0;
        cards.forEach((c) => {
          const clickAttr = c.getAttribute('onclick') || '';
          const btnInner = c.querySelector('.cl')?.getAttribute('onclick') || '';
          const m = btnInner.match(/cL\('([^']+)'\)/) || clickAttr.match(/openMod\('([^']+)'\)/);
          const id = m ? m[1] : '';
          if (id && savedSet.has(id)) {
            c.classList.remove('hidden');
            shown++;
          } else {
            c.classList.add('hidden');
          }
        });
        const emptyEl = document.getElementById('search-empty');
        if (emptyEl) emptyEl.classList.toggle('show', shown === 0);
      });
    });

    // Reader Comfort Palette & Ambient Particle Effect
    const palToggle = document.getElementById('reader-palette-toggle');
    const palPanel = document.getElementById('reader-palette-panel');
    if (palToggle && palPanel) {
      palToggle.addEventListener('click', () => {
        palPanel.style.display = palPanel.style.display === 'none' ? 'block' : 'none';
      });
    }
    function applyReaderTheme(mode) {
      document.body.setAttribute('data-reader-theme', mode || 'dark');
      try { localStorage.setItem('awadhesh_reader_theme', mode || 'dark'); } catch {}
      if (mode === 'paper') {
        document.documentElement.style.setProperty('--bg', '#faf5eb');
        document.documentElement.style.setProperty('--bg-deep', '#f2e9d8');
        document.documentElement.style.setProperty('--bg-2', '#ffffff');
        document.documentElement.style.setProperty('--ink', '#1e1915');
        document.documentElement.style.setProperty('--ink-2', '#2c251f');
        document.documentElement.style.setProperty('--muted', '#63584c');
      } else if (mode === 'sepia') {
        document.documentElement.style.setProperty('--bg', '#ead8be');
        document.documentElement.style.setProperty('--bg-deep', '#dec8a8');
        document.documentElement.style.setProperty('--bg-2', '#f3e5cf');
        document.documentElement.style.setProperty('--ink', '#2c2115');
        document.documentElement.style.setProperty('--ink-2', '#3a2b1c');
        document.documentElement.style.setProperty('--muted', '#6b553f');
      } else {
        document.documentElement.style.setProperty('--bg', 'hsl(201, 100%, 13%)');
        document.documentElement.style.setProperty('--bg-deep', 'hsl(202, 80%, 8%)');
        document.documentElement.style.setProperty('--bg-2', 'hsl(200, 60%, 16%)');
        document.documentElement.style.setProperty('--ink', 'hsl(0, 0%, 100%)');
        document.documentElement.style.setProperty('--ink-2', 'hsl(40, 30%, 92%)');
        document.documentElement.style.setProperty('--muted', 'hsl(240, 4%, 66%)');
      }
    }
    try {
      const savedTheme = localStorage.getItem('awadhesh_reader_theme');
      if (savedTheme && savedTheme !== 'dark') applyReaderTheme(savedTheme);
    } catch {}
    document.querySelectorAll('.rp-theme-btn').forEach((btn) => {
      btn.addEventListener('click', () => applyReaderTheme(btn.dataset.rtheme));
    });

    // Ambient Canvas Effect (fireflies / snow / sparkles)
    let activeEffect = 'fireflies';
    const fxCanvas = document.getElementById('ambient-fx-canvas');
    const fxSel = document.getElementById('rp-ambient-select');
    if (fxSel) {
      fxSel.addEventListener('change', () => {
        activeEffect = fxSel.value;
      });
    }

    if (fxCanvas) {
      const fctx = fxCanvas.getContext('2d');
      const resize = () => {
        fxCanvas.width = window.innerWidth;
        fxCanvas.height = window.innerHeight;
      };
      resize();
      window.addEventListener('resize', resize);

      const particles = Array.from({ length: 34 }, () => ({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        r: 1.4 + Math.random() * 2.4,
        vx: (Math.random() - 0.5) * 0.45,
        vy: 0.25 + Math.random() * 0.6,
        alpha: 0.3 + Math.random() * 0.5
      }));

      function tickFx() {
        fctx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
        if (activeEffect !== 'none') {
          particles.forEach((p) => {
            if (activeEffect === 'snow') {
              p.y += p.vy;
              p.x += Math.sin(p.y * 0.015) * 0.4;
              if (p.y > fxCanvas.height) { p.y = -6; p.x = Math.random() * fxCanvas.width; }
              fctx.fillStyle = `rgba(255,255,255,${p.alpha})`;
            } else {
              p.x += p.vx;
              p.y -= p.vy * 0.55;
              if (p.y < -6) { p.y = fxCanvas.height + 6; p.x = Math.random() * fxCanvas.width; }
              if (p.x < 0 || p.x > fxCanvas.width) p.vx *= -1;
              fctx.fillStyle = activeEffect === 'sparkles'
                ? `rgba(244,211,153,${0.4 + Math.abs(Math.sin(Date.now() * 0.004 + p.x)) * 0.6})`
                : `rgba(212,165,116,${p.alpha})`;
            }
            fctx.beginPath();
            fctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            fctx.fill();
          });
        }
        requestAnimationFrame(tickFx);
      }
      tickFx();
    }

    // Load Live Site Settings & Poem of the Day Spotlight
    async function loadLiveSiteSettings() {
      const pdRef = typeof PD !== 'undefined' ? PD : global.PD;
      const client = global.SUPABASE_CONFIG && global.SUPABASE_CONFIG.getClient();
      let settings = null;
      if (client) {
        try {
          const { data } = await client.from('site_settings').select('*').eq('id', 'main').maybeSingle();
          settings = data;
        } catch {}
      }

      if (settings) {
        const annEl = document.getElementById('site-announcement-bar');
        if (annEl && settings.announcement) {
          annEl.textContent = settings.announcement;
          annEl.style.display = 'block';
        }
        if (settings.ambient_effect) {
          activeEffect = settings.ambient_effect;
          if (fxSel) fxSel.value = settings.ambient_effect;
        }
        if (settings.allow_submissions === false) {
          const sBtn = document.getElementById('nav-share-btn');
          if (sBtn) sBtn.dataset.disabledByAdmin = '1';
        }
        // Support UPI
        const upiText = document.getElementById('support-upi-text');
        const upiQr = document.getElementById('support-qr-img');
        if (upiText) {
          if (settings.support_upi) {
            upiText.textContent = `UPI ID: ${settings.support_upi}`;
            if (upiQr) {
              upiQr.src = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(`upi://pay?pa=${settings.support_upi}&pn=Awadhesh%20Uttrakhandi`)}`;
              upiQr.style.display = 'block';
            }
          } else {
            upiText.textContent = 'आशीर्वाद और कविताएँ साझा करना ही सबसे बड़ा सहयोग है ❤️';
          }
        }
        // Live Event Countdown Banner
        const evBar = document.getElementById('live-event-bar');
        if (evBar && settings.event_title) {
          const targetTime = settings.event_date ? new Date(settings.event_date).getTime() : 0;
          const diff = targetTime - Date.now();
          let timeStr = '';
          if (diff > 0) {
            const hrs = Math.floor(diff / 3600000);
            const mins = Math.floor((diff % 3600000) / 60000);
            timeStr = ` · ⏳ ${hrs}h ${mins}m left`;
          }
          evBar.textContent = `🎤 Upcoming Live: ${settings.event_title}${timeStr}`;
          evBar.style.display = 'block';
        }
      }

      // Populate Poem of the Day Spotlight
      if (pdRef) {
        const keys = Object.keys(pdRef);
        let podKey = settings && settings.poem_of_day && settings.poem_of_day !== 'auto' && pdRef[settings.poem_of_day]
          ? settings.poem_of_day
          : keys[new Date().getDate() % Math.max(1, keys.length)];
        const pod = pdRef[podKey];
        if (pod) {
          const podTitle = document.getElementById('pod-title');
          const podExc = document.getElementById('pod-excerpt');
          const podBtn = document.getElementById('pod-read-btn');
          if (podTitle) podTitle.textContent = pod.title;
          if (podExc) podExc.textContent = (pod.text || '').split('\n')[0];
          if (podBtn) podBtn.onclick = () => global.openMod(podKey);
        }
      }
    }
    global.__refreshSiteSettings = loadLiveSiteSettings;

    // Comment submission
    if (commentForm) {
      commentForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const client = global.SUPABASE_CONFIG && global.SUPABASE_CONFIG.getClient();
        if (!client || !activePoemKey) return;
        const author = mcName.value.trim();
        const emailInp = document.getElementById('mc-email');
        const author_email = emailInp ? emailInp.value.trim() : '';
        const text = mcText.value.trim();
        if (!author || !text) return;

        const { error } = await client.from('poem_comments').insert([
          { poem_key: activePoemKey, author_name: author, author_email, comment: text }
        ]);
        if (error) {
          alert(error.message);
          return;
        }
        mcText.value = '';
        await loadModalComments(activePoemKey);
      });
    }

    // Reading Progress Bar inside Modal
    const scrollBody = document.getElementById('m-scroll-body');
    const progBar = document.getElementById('m-progress-bar');
    if (scrollBody && progBar) {
      scrollBody.addEventListener('scroll', () => {
        const max = scrollBody.scrollHeight - scrollBody.clientHeight;
        const pct = max > 0 ? Math.round((scrollBody.scrollTop / max) * 100) : 0;
        progBar.style.width = `${pct}%`;
      });
    }

    // Emoji Reactions (poem_reactions)
    async function loadReactionsForPoem(poemKey) {
      const client = global.SUPABASE_CONFIG && global.SUPABASE_CONFIG.getClient();
      const setRx = (k, v) => {
        const el = document.getElementById(`rx-${k}`);
        if (el) el.textContent = v || 0;
      };
      ['wah', 'bhavuk', 'pahadi', 'naman'].forEach((k) => setRx(k, 0));
      if (!client || !poemKey) return;
      try {
        const { data } = await client.from('poem_reactions').select('*').eq('poem_key', poemKey).maybeSingle();
        if (data) {
          setRx('wah', data.wah);
          setRx('bhavuk', data.bhavuk);
          setRx('pahadi', data.pahadi);
          setRx('naman', data.naman);
        }
      } catch {}
    }

    document.querySelectorAll('#m-reactions-bar [data-react]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const client = global.SUPABASE_CONFIG && global.SUPABASE_CONFIG.getClient();
        if (!client || !activePoemKey) return;
        const type = btn.dataset.react;
        const { data } = await client.rpc('increment_poem_reaction', { p_key: activePoemKey, p_type: type });
        if (data) {
          const el = document.getElementById(`rx-${type}`);
          if (el) el.textContent = data[type] || 0;
        }
      });
    });

    // Next Poem Button inside Modal
    const nextBtn = document.getElementById('m-next-btn');
    if (nextBtn) {
      nextBtn.addEventListener('click', () => {
        const pdRef = typeof PD !== 'undefined' ? PD : global.PD;
        if (!pdRef) return;
        const keys = Object.keys(pdRef);
        const idx = keys.indexOf(activePoemKey);
        const nextKey = keys[(idx + 1) % keys.length];
        if (nextKey) global.openMod(nextKey);
      });
    }

    // QR Code Modal
    const qrBtn = document.getElementById('m-qr-btn');
    const qrOv = document.getElementById('qr-modal-ov');
    const qrClose = document.getElementById('qr-close');
    const qrImg = document.getElementById('qr-img');
    const qrTitle = document.getElementById('qr-poem-title');
    if (qrBtn && qrOv && qrImg) {
      qrBtn.addEventListener('click', () => {
        const title = document.getElementById('m-title')?.textContent || 'कविता';
        if (qrTitle) qrTitle.textContent = title;
        qrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(getShareUrl())}`;
        qrOv.style.display = 'flex';
      });
    }
    if (qrClose && qrOv) qrClose.addEventListener('click', () => { qrOv.style.display = 'none'; });
    if (qrOv) qrOv.addEventListener('click', (e) => { if (e.target === qrOv) qrOv.style.display = 'none'; });

    if (typeof global.openMod === 'function') {
      const prevOpen2 = global.openMod;
      global.openMod = function (id) {
        prevOpen2(id);
        activePoemKey = id;
        if (progBar) progBar.style.width = '0%';
        loadReactionsForPoem(id);
      };
    }

    // Reel / Swipe Poetry Reader Mode
    const reelBtn = document.getElementById('reel-mode-btn');
    const reelOv = document.getElementById('reel-modal-ov');
    const reelClose = document.getElementById('reel-close');
    const reelPrev = document.getElementById('reel-prev');
    const reelNext = document.getElementById('reel-next');
    let reelIdx = 0;

    function renderReelSlide() {
      const pdRef = typeof PD !== 'undefined' ? PD : global.PD;
      if (!pdRef) return;
      const keys = Object.keys(pdRef);
      if (keys.length === 0) return;
      reelIdx = (reelIdx + keys.length) % keys.length;
      const p = pdRef[keys[reelIdx]];
      document.getElementById('reel-cat').textContent = p.tag || p.category || 'काव्य';
      document.getElementById('reel-title').textContent = p.title;
      document.getElementById('reel-body').textContent = p.text;
      document.getElementById('reel-counter').textContent = `${reelIdx + 1} / ${keys.length}`;
    }

    if (reelBtn && reelOv) {
      reelBtn.addEventListener('click', () => {
        reelIdx = 0;
        renderReelSlide();
        reelOv.style.display = 'flex';
      });
    }
    if (reelClose && reelOv) reelClose.addEventListener('click', () => { reelOv.style.display = 'none'; });
    if (reelPrev) reelPrev.addEventListener('click', () => { reelIdx--; renderReelSlide(); });
    if (reelNext) reelNext.addEventListener('click', () => { reelIdx++; renderReelSlide(); });

    // 2-Line Shayari / Muktak Live Ticker
    const tickerEl = document.getElementById('shayari-ticker');
    if (tickerEl) {
      let tickIdx = 0;
      const rotateTicker = () => {
        const pdRef = typeof PD !== 'undefined' ? PD : global.PD;
        if (!pdRef) return;
        const keys = Object.keys(pdRef);
        if (keys.length === 0) return;
        const p = pdRef[keys[tickIdx % keys.length]];
        tickIdx++;
        const firstLine = (p.text || '').split('\n')[0] || '';
        tickerEl.style.opacity = '0';
        setTimeout(() => {
          tickerEl.textContent = `“${firstLine}” — ${p.title}`;
          tickerEl.style.opacity = '1';
        }, 250);
      };
      rotateTicker();
      setInterval(rotateTicker, 8000);
    }

    // Newsletter Subscribe Form
    const nlForm = document.getElementById('newsletter-form');
    const nlName = document.getElementById('nl-name');
    const nlEmail = document.getElementById('nl-email');
    const nlMsg = document.getElementById('nl-msg');
    if (nlForm) {
      nlForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const client = global.SUPABASE_CONFIG && global.SUPABASE_CONFIG.getClient();
        if (!client) return;
        const { error } = await client.from('newsletter_subscribers').insert([
          { name: nlName.value.trim(), email: nlEmail.value.trim() }
        ]);
        nlMsg.style.display = 'block';
        if (error) {
          nlMsg.textContent = error.code === '23505' ? 'आप पहले से जुड़े हुए हैं!' : error.message;
          nlMsg.style.color = '#f4d399';
          return;
        }
        nlForm.reset();
        nlMsg.textContent = '✓ धन्यवाद! नई कविता आने पर आपको सूचना मिलेगी।';
        nlMsg.style.color = '#9ce8c0';
      });
    }

    // PWA Install Prompt + Service Worker Registration
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
    let deferredInstallPrompt = null;
    const installBtn = document.getElementById('pwa-install-btn');
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      if (installBtn) installBtn.style.display = 'inline-flex';
    });
    if (installBtn) {
      installBtn.addEventListener('click', async () => {
        if (!deferredInstallPrompt) return;
        deferredInstallPrompt.prompt();
        await deferredInstallPrompt.userChoice;
        deferredInstallPrompt = null;
        installBtn.style.display = 'none';
      });
    }

    // 🎲 Surprise Me! Random Poem
    document.getElementById('surprise-poem-btn')?.addEventListener('click', () => {
      const pdRef = typeof PD !== 'undefined' ? PD : global.PD;
      if (!pdRef) return;
      const keys = Object.keys(pdRef);
      if (keys.length === 0) return;
      const pick = keys[Math.floor(Math.random() * keys.length)];
      global.openMod(pick);
    });

    // Mood Matcher Pills
    document.querySelectorAll('.mood-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cat = btn.dataset.mood;
        const filterBtn = document.querySelector(`.fb[data-cat="${cat}"]`);
        if (filterBtn) {
          filterBtn.click();
          document.getElementById('poems')?.scrollIntoView({ behavior: 'smooth' });
        }
      });
    });

    // Uttarakhand Poetry Heritage Map Spots
    document.querySelectorAll('.uk-spot-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.poem;
        if (key && typeof global.openMod === 'function') global.openMod(key);
      });
    });

    // Support Poet Modal
    const supBtn = document.getElementById('open-support-btn');
    const supOv = document.getElementById('support-modal-ov');
    const supClose = document.getElementById('support-close');
    if (supBtn && supOv) supBtn.addEventListener('click', () => { supOv.style.display = 'flex'; });
    if (supClose && supOv) supClose.addEventListener('click', () => { supOv.style.display = 'none'; });
    if (supOv) supOv.addEventListener('click', (e) => { if (e.target === supOv) supOv.style.display = 'none'; });

    // 📱 Phone Lockscreen Wallpaper (9:16 1080x1920)
    document.getElementById('m-wallpaper-btn')?.addEventListener('click', () => {
      const title = document.getElementById('m-title')?.textContent || 'कविता';
      const body = txtEl?.textContent || '';
      const wc = document.createElement('canvas');
      wc.width = 1080;
      wc.height = 1920;
      const wctx = wc.getContext('2d');
      const g = wctx.createLinearGradient(0, 0, 1080, 1920);
      g.addColorStop(0, '#040a14');
      g.addColorStop(0.5, '#0c1b29');
      g.addColorStop(1, '#05070c');
      wctx.fillStyle = g;
      wctx.fillRect(0, 0, 1080, 1920);
      wctx.strokeStyle = '#d4a574';
      wctx.lineWidth = 3;
      wctx.strokeRect(56, 120, 968, 1680);
      wctx.textAlign = 'center';
      wctx.fillStyle = '#f4d399';
      wctx.font = '700 54px "Noto Serif Devanagari", serif';
      wctx.fillText(title, 540, 420);
      wctx.fillStyle = '#f5efe6';
      wctx.font = '400 36px "Noto Serif Devanagari", serif';
      let y = 560;
      body.split('\n').slice(0, 10).forEach((l) => {
        wctx.fillText(l.trim().slice(0, 44), 540, y);
        y += 66;
      });
      wctx.fillStyle = '#d4a574';
      wctx.font = '600 30px "Noto Serif Devanagari", serif';
      wctx.fillText('— अवधेश उत्तराखंडी', 540, 1680);
      const a = document.createElement('a');
      a.download = `${title.replace(/[^\w\u0900-\u097F-]+/g, '-')}-wallpaper.png`;
      a.href = wc.toDataURL('image/png');
      a.click();
    });

    // 🔤 Hinglish ↔ Devanagari Instant Toggle inside Poem Modal
    const DEV_TO_ROM = {
      'अ':'a','आ':'aa','इ':'i','ई':'ee','उ':'u','ऊ':'oo','ऋ':'ri','ए':'e','ऐ':'ai','ओ':'o','औ':'au',
      'क':'k','ख':'kh','ग':'g','घ':'gh','ङ':'n','च':'ch','छ':'chh','ज':'j','झ':'jh','ञ':'n',
      'ट':'t','ठ':'th','ड':'d','ढ':'dh','ण':'n','त':'t','थ':'th','द':'d','ध':'dh','न':'n',
      'प':'p','फ':'ph','ब':'b','भ':'bh','म':'m','य':'y','र':'r','ल':'l','व':'v','श':'sh','ष':'sh','स':'s','ह':'h',
      'ा':'a','ि':'i','ी':'ee','ु':'u','ू':'oo','े':'e','ै':'ai','ो':'o','ौ':'au','ं':'n','ः':'h','ँ':'n','्':'','।':'.','॥':'.'
    };
    let showingHinglish = false;
    let origHindiText = '';
    const hingBtn = document.getElementById('m-hinglish-btn');
    if (hingBtn && txtEl) {
      hingBtn.addEventListener('click', () => {
        if (!showingHinglish) {
          origHindiText = txtEl.textContent;
          const rom = [...origHindiText].map((ch) => (DEV_TO_ROM[ch] !== undefined ? DEV_TO_ROM[ch] : ch)).join('');
          txtEl.textContent = rom;
          showingHinglish = true;
          hingBtn.textContent = '🔤 हिन्दी';
        } else {
          txtEl.textContent = origHindiText;
          showingHinglish = false;
          hingBtn.textContent = '🔤 Hinglish';
        }
      });
    }
    if (typeof global.openMod === 'function') {
      const prevOpenH = global.openMod;
      global.openMod = function (id) {
        showingHinglish = false;
        if (hingBtn) hingBtn.textContent = '🔤 Hinglish';
        prevOpenH(id);
      };
    }

    // 🎧 Night Poetry Radio Mini-Player
    const radioPlay = document.getElementById('radio-play-btn');
    const radioNext = document.getElementById('radio-next-btn');
    const radioTitle = document.getElementById('radio-now-title');
    const radioSleep = document.getElementById('radio-sleep-sel');
    let radioIdx = 0;
    let radioActive = false;
    let sleepTimerId = null;

    function playRadioPoem() {
      const pdRef = typeof PD !== 'undefined' ? PD : global.PD;
      if (!pdRef || !global.speechSynthesis) return;
      const keys = Object.keys(pdRef);
      if (keys.length === 0) return;
      radioIdx = (radioIdx + keys.length) % keys.length;
      const p = pdRef[keys[radioIdx]];
      if (radioTitle) radioTitle.textContent = p.title;
      global.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(`${p.title}. ${p.text}`);
      u.lang = 'hi-IN';
      u.rate = 0.85;
      u.onend = () => {
        if (radioActive) {
          radioIdx++;
          playRadioPoem();
        }
      };
      global.speechSynthesis.speak(u);
    }

    if (radioPlay) {
      radioPlay.addEventListener('click', () => {
        radioActive = !radioActive;
        if (radioActive) {
          radioPlay.textContent = '⏸';
          playRadioPoem();
        } else {
          radioPlay.textContent = '▶';
          if (global.speechSynthesis) global.speechSynthesis.cancel();
        }
      });
    }
    if (radioNext) {
      radioNext.addEventListener('click', () => {
        radioIdx++;
        if (radioActive) playRadioPoem();
      });
    }
    if (radioSleep) {
      radioSleep.addEventListener('change', () => {
        if (sleepTimerId) clearTimeout(sleepTimerId);
        const mins = Number(radioSleep.value);
        if (mins > 0) {
          sleepTimerId = setTimeout(() => {
            radioActive = false;
            if (radioPlay) radioPlay.textContent = '▶';
            if (global.speechSynthesis) global.speechSynthesis.cancel();
          }, mins * 60000);
        }
      });
    }

    // 💬 Ask the Poet (Public Q&A Wall)
    async function loadPublicQnA() {
      const listEl = document.getElementById('qna-public-list');
      const client = global.SUPABASE_CONFIG && global.SUPABASE_CONFIG.getClient();
      if (!listEl || !client) return;
      try {
        const { data } = await client.from('poet_qna').select('*').eq('is_published', true).order('created_at', { ascending: false }).limit(10);
        if (!data || data.length === 0) {
          listEl.innerHTML = '<div style="font-size:0.82rem;color:#a69d90;">पहला सवाल आप पूछें!</div>';
          return;
        }
        listEl.innerHTML = data.map((q) => `
          <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(212,165,116,0.16);border-radius:8px;padding:8px 10px;font-size:0.82rem;">
            <div style="color:#f4d399;"><strong>${escapeHtml(q.visitor_name)}</strong>${q.city ? ` (${escapeHtml(q.city)})` : ''}: ${escapeHtml(q.question)}</div>
            ${q.answer ? `<div style="color:#9ce8c0;margin-top:3px;">↳ अवधेश जी: ${escapeHtml(q.answer)}</div>` : ''}
          </div>
        `).join('');
      } catch {}
    }
    loadPublicQnA();

    const qnaForm = document.getElementById('qna-form');
    if (qnaForm) {
      qnaForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const client = global.SUPABASE_CONFIG && global.SUPABASE_CONFIG.getClient();
        if (!client) return;
        const visitor_name = document.getElementById('qna-name').value.trim();
        const city = document.getElementById('qna-city').value.trim();
        const question = document.getElementById('qna-question').value.trim();
        const msg = document.getElementById('qna-msg');
        const { error } = await client.from('poet_qna').insert([{ visitor_name, city, question }]);
        if (msg) {
          msg.style.display = 'block';
          msg.textContent = error ? error.message : '✓ आपका सवाल अवधेश जी तक पहुँच गया है!';
          msg.style.color = error ? '#ffb4b4' : '#9ce8c0';
        }
        if (!error) qnaForm.reset();
      });
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    initReaderEnhancements();
    if (typeof global.__refreshSiteSettings === 'function') global.__refreshSiteSettings();
    loadPoemStats();
    loadFromSupabase().then(() => {
      loadPoemStats();
      if (typeof global.__refreshSiteSettings === 'function') global.__refreshSiteSettings();
      const params = new URLSearchParams(window.location.search);
      const deepPoem = params.get('poem');
      if (deepPoem && typeof global.openMod === 'function') {
        global.openMod(deepPoem);
      }
    });
    initTopRightAuth();
  });
})(window);
