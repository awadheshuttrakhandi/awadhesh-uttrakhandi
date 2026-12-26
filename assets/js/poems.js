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

    // Hindi Voice Recitation (Web Speech API)
    if (listenBtn) {
      listenBtn.addEventListener('click', () => {
        if (!global.speechSynthesis) {
          alert('Your browser does not support voice recitation.');
          return;
        }
        if (isSpeaking) {
          stopSpeech();
          return;
        }
        const title = document.getElementById('m-title')?.textContent || '';
        const body = txtEl?.textContent || '';
        const utter = new SpeechSynthesisUtterance(`${title}. ${body}`);
        utter.lang = 'hi-IN';
        utter.rate = 0.88;
        utter.onend = stopSpeech;
        utter.onerror = stopSpeech;
        isSpeaking = true;
        listenBtn.textContent = '⏹ रोकें (Stop)';
        global.speechSynthesis.speak(utter);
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

    // Comment submission
    if (commentForm) {
      commentForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const client = global.SUPABASE_CONFIG && global.SUPABASE_CONFIG.getClient();
        if (!client || !activePoemKey) return;
        const author = mcName.value.trim();
        const text = mcText.value.trim();
        if (!author || !text) return;

        const { error } = await client.from('poem_comments').insert([
          { poem_key: activePoemKey, author_name: author, comment: text }
        ]);
        if (error) {
          alert(error.message);
          return;
        }
        mcText.value = '';
        await loadModalComments(activePoemKey);
      });
    }

    // Auto-open poem if ?poem=... is in URL
    const params = new URLSearchParams(window.location.search);
    const deepPoem = params.get('poem');
    if (deepPoem && typeof global.openMod === 'function') {
      setTimeout(() => global.openMod(deepPoem), 600);
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    initReaderEnhancements();
    loadPoemStats();
    loadFromSupabase().then(() => {
      loadPoemStats();
      const params = new URLSearchParams(window.location.search);
      const deepPoem = params.get('poem');
      if (deepPoem && typeof global.openMod === 'function') {
        global.openMod(deepPoem);
      }
    });
    initTopRightAuth();
  });
})(window);
