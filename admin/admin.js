/**
 * Awadhesh Uttrakhandi – Poetry Studio Admin CMS
 * Powered by Supabase Auth & PostgreSQL
 */
(function () {
  'use strict';

  const state = {
    client: null,
    user: null,
    poems: [],
    stories: [],
    submissions: [],
    pendingDelete: null // { type: 'poems' | 'stories', id: string, title: string }
  };

  const els = {
    configWarning: document.getElementById('config-warning'),
    loginView: document.getElementById('login-view'),
    dashboardView: document.getElementById('dashboard-view'),
    loginForm: document.getElementById('login-form'),
    loginEmail: document.getElementById('login-email'),
    loginPassword: document.getElementById('login-password'),
    loginError: document.getElementById('login-error'),
    loginBtn: document.getElementById('login-btn'),
    adminEmailBadge: document.getElementById('admin-email-badge'),
    logoutBtn: document.getElementById('logout-btn'),
    toast: document.getElementById('toast'),

    statTotalPoems: document.getElementById('stat-total-poems'),
    statPublishedPoems: document.getElementById('stat-published-poems'),
    statDraftPoems: document.getElementById('stat-draft-poems'),
    statTotalStories: document.getElementById('stat-total-stories'),

    poemsList: document.getElementById('poems-list'),
    storiesList: document.getElementById('stories-list'),
    submissionsList: document.getElementById('submissions-list'),
    subBadge: document.getElementById('sub-badge'),
    poemSearch: document.getElementById('poem-search'),
    poemCatFilter: document.getElementById('poem-cat-filter'),
    poemStatusFilter: document.getElementById('poem-status-filter'),
    storySearch: document.getElementById('story-search'),
    storyStatusFilter: document.getElementById('story-status-filter'),
    poemSort: document.getElementById('poem-sort'),
    exportBackupBtn: document.getElementById('export-backup-btn'),
    poemImagePreview: document.getElementById('poem-image-preview'),
    storyImagePreview: document.getElementById('story-image-preview'),

    poemForm: document.getElementById('poem-form'),
    poemModalTitle: document.getElementById('poem-modal-title'),
    poemId: document.getElementById('poem-id'),
    poemTitle: document.getElementById('poem-title'),
    poemCategory: document.getElementById('poem-category'),
    poemDescription: document.getElementById('poem-description'),
    poemContent: document.getElementById('poem-content'),
    poemImage: document.getElementById('poem-image'),
    poemStatus: document.getElementById('poem-status'),
    poemFeatured: document.getElementById('poem-featured'),

    storyForm: document.getElementById('story-form'),
    storyModalTitle: document.getElementById('story-modal-title'),
    storyId: document.getElementById('story-id'),
    storyTitle: document.getElementById('story-title'),
    storyStatus: document.getElementById('story-status'),
    storyDescription: document.getElementById('story-description'),
    storyContent: document.getElementById('story-content'),
    storyImage: document.getElementById('story-image'),

    previewBadge: document.getElementById('preview-badge'),
    previewImg: document.getElementById('preview-img'),
    previewTitle: document.getElementById('preview-title'),
    previewDesc: document.getElementById('preview-desc'),
    previewContent: document.getElementById('preview-content'),

    deleteMessage: document.getElementById('delete-message'),
    confirmDeleteBtn: document.getElementById('confirm-delete-btn')
  };

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  let toastTimer = null;
  function showToast(message, isError) {
    els.toast.textContent = message;
    els.toast.classList.toggle('error', Boolean(isError));
    els.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.remove('show'), 3200);
  }

  function openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('hidden');
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  }

  const ADMIN_EMAIL = 'awadheshuttrakhandi@gmail.com';

  function showAuthView(user) {
    if (user && (user.email || '').toLowerCase() !== ADMIN_EMAIL.toLowerCase()) {
      state.user = null;
      els.dashboardView.classList.add('hidden');
      els.loginView.classList.remove('hidden');
      els.loginError.textContent = 'Access denied: Only the site administrator can open Poetry Studio.';
      els.loginError.classList.remove('hidden');
      return;
    }
    state.user = user;
    if (user) {
      els.loginView.classList.add('hidden');
      els.dashboardView.classList.remove('hidden');
      els.adminEmailBadge.textContent = user.email || 'Administrator';
      loadAllContent();
    } else {
      els.dashboardView.classList.add('hidden');
      els.loginView.classList.remove('hidden');
    }
  }

  async function loadAllContent() {
    if (!state.client) return;
    try {
      const [poemsRes, storiesRes, subsRes, statsRes, commentsRes, settingsRes, nlRes, qnaRes] = await Promise.all([
        state.client.from('poems').select('*').order('created_at', { ascending: false }),
        state.client.from('stories').select('*').order('created_at', { ascending: false }),
        state.client.from('poem_submissions').select('*').order('created_at', { ascending: false }),
        state.client.from('poem_stats').select('*'),
        state.client.from('poem_comments').select('*').order('created_at', { ascending: false }).limit(25),
        state.client.from('site_settings').select('*').eq('id', 'main').maybeSingle(),
        state.client.from('newsletter_subscribers').select('*').order('created_at', { ascending: false }),
        state.client.from('poet_qna').select('*').order('created_at', { ascending: false })
      ]);

      if (poemsRes.error) throw poemsRes.error;
      if (storiesRes.error) throw storiesRes.error;

      state.poems = poemsRes.data || [];
      state.stories = storiesRes.data || [];
      state.submissions = (subsRes && !subsRes.error && subsRes.data) ? subsRes.data : [];
      state.stats = (statsRes && !statsRes.error && statsRes.data) ? statsRes.data : [];
      state.comments = (commentsRes && !commentsRes.error && commentsRes.data) ? commentsRes.data : [];
      state.subscribers = (nlRes && !nlRes.error && nlRes.data) ? nlRes.data : [];
      state.qna = (qnaRes && !qnaRes.error && qnaRes.data) ? qnaRes.data : [];
      state.settings = (settingsRes && !settingsRes.error && settingsRes.data) ? settingsRes.data : {
        id: 'main', announcement: '', ambient_effect: 'fireflies', poem_of_day: 'auto', monthly_goal: 10, allow_submissions: true, admin_theme: 'royal-gold', support_upi: '', event_title: '', event_date: ''
      };

      updateStats();
      renderPoems();
      renderStories();
      renderSubmissions();
      renderAnalytics();
      populateSiteSettings();
    } catch (err) {
      console.error(err);
      showToast(err.message || 'Failed to load content from Supabase', true);
    }
  }

  function updateStats() {
    const totalPoems = state.poems.length;
    const publishedPoems = state.poems.filter((p) => p.status === 'published').length;
    const draftPoems = state.poems.filter((p) => p.status === 'draft').length;
    const totalStories = state.stories.length;

    els.statTotalPoems.textContent = totalPoems;
    els.statPublishedPoems.textContent = publishedPoems;
    els.statDraftPoems.textContent = draftPoems;
    els.statTotalStories.textContent = totalStories;
  }

  function renderPoems() {
    const q = (els.poemSearch.value || '').toLowerCase().trim();
    const cat = els.poemCatFilter.value;
    const status = els.poemStatusFilter.value;
    const sortBy = els.poemSort ? els.poemSort.value : 'newest';

    const filtered = state.poems.filter((p) => {
      const matchQ =
        !q ||
        (p.title || '').toLowerCase().includes(q) ||
        (p.content || '').toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q);
      const matchCat = cat === 'all' || p.category === cat;
      const matchStatus = status === 'all' || p.status === status;
      return matchQ && matchCat && matchStatus;
    });

    filtered.sort((a, b) => {
      if (sortBy === 'oldest') return new Date(a.created_at) - new Date(b.created_at);
      if (sortBy === 'title') return (a.title || '').localeCompare(b.title || '');
      if (sortBy === 'featured') return Number(Boolean(b.is_featured)) - Number(Boolean(a.is_featured));
      return new Date(b.created_at) - new Date(a.created_at);
    });

    if (filtered.length === 0) {
      els.poemsList.innerHTML = '<div class="empty-state">No poems match your current filter.</div>';
      return;
    }

    els.poemsList.innerHTML = filtered
      .map(
        (p) => `
        <article class="item-card">
          <div class="item-top">
            <h3 class="item-title">${escapeHtml(p.title)}</h3>
            <div class="badges">
              <span class="badge">${escapeHtml(p.category)}</span>
              <span class="badge ${p.status === 'published' ? 'published' : 'draft'}">${escapeHtml(p.status)}</span>
              ${p.is_featured ? '<span class="badge">★ Featured</span>' : ''}
            </div>
          </div>
          <p class="item-excerpt">${escapeHtml(p.description || p.content)}</p>
          <div class="item-actions">
            <button class="btn btn-outline btn-sm" data-action="edit-poem" data-id="${escapeHtml(p.id)}">Edit</button>
            <button class="btn btn-gold btn-sm" data-action="ig-post" data-id="${escapeHtml(p.id)}">📸 IG Post</button>
            <button class="btn btn-outline btn-sm" data-action="auto-post" data-id="${escapeHtml(p.id)}" title="Send to Make.com Webhook (IG, FB & Pinterest)">🚀 Auto-Post</button>
            <button class="btn btn-ghost btn-sm" data-action="toggle-poem-status" data-id="${escapeHtml(p.id)}">${p.status === 'published' ? 'Unpublish' : 'Publish'}</button>
            <button class="btn btn-ghost btn-sm" data-action="toggle-poem-featured" data-id="${escapeHtml(p.id)}">${p.is_featured ? '★ Unfeature' : '☆ Feature'}</button>
            <button class="btn btn-ghost btn-sm" data-action="duplicate-poem" data-id="${escapeHtml(p.id)}">Clone</button>
            <button class="btn btn-ghost btn-sm" data-action="copy-poem" data-id="${escapeHtml(p.id)}">Copy</button>
            <button class="btn btn-ghost btn-sm" data-action="preview-poem" data-id="${escapeHtml(p.id)}">Preview</button>
            <button class="btn btn-danger btn-sm" data-action="delete-poem" data-id="${escapeHtml(p.id)}">Delete</button>
          </div>
        </article>
      `
      )
      .join('');
  }

  function renderStories() {
    const q = (els.storySearch.value || '').toLowerCase().trim();
    const status = els.storyStatusFilter.value;

    const filtered = state.stories.filter((s) => {
      const matchQ =
        !q ||
        (s.title || '').toLowerCase().includes(q) ||
        (s.content || '').toLowerCase().includes(q) ||
        (s.description || '').toLowerCase().includes(q);
      const matchStatus = status === 'all' || s.status === status;
      return matchQ && matchStatus;
    });

    if (filtered.length === 0) {
      els.storiesList.innerHTML = '<div class="empty-state">No stories match your current filter.</div>';
      return;
    }

    els.storiesList.innerHTML = filtered
      .map(
        (s) => `
        <article class="item-card">
          <div class="item-top">
            <h3 class="item-title">${escapeHtml(s.title)}</h3>
            <div class="badges">
              <span class="badge ${s.status === 'published' ? 'published' : 'draft'}">${escapeHtml(s.status)}</span>
            </div>
          </div>
          <p class="item-excerpt">${escapeHtml(s.description || s.content)}</p>
          <div class="item-actions">
            <button class="btn btn-outline btn-sm" data-action="edit-story" data-id="${escapeHtml(s.id)}">Edit</button>
            <button class="btn btn-ghost btn-sm" data-action="toggle-story-status" data-id="${escapeHtml(s.id)}">${s.status === 'published' ? 'Unpublish' : 'Publish'}</button>
            <button class="btn btn-ghost btn-sm" data-action="copy-story" data-id="${escapeHtml(s.id)}">Copy</button>
            <button class="btn btn-ghost btn-sm" data-action="preview-story" data-id="${escapeHtml(s.id)}">Preview</button>
            <button class="btn btn-danger btn-sm" data-action="delete-story" data-id="${escapeHtml(s.id)}">Delete</button>
          </div>
        </article>
      `
      )
      .join('');
  }

  function renderSubmissions() {
    if (!els.submissionsList) return;
    const pendingCount = state.submissions.filter((s) => s.status === 'pending').length;
    if (els.subBadge) {
      els.subBadge.textContent = pendingCount;
      els.subBadge.classList.toggle('hidden', pendingCount === 0);
    }

    if (state.submissions.length === 0) {
      els.submissionsList.innerHTML = '<div class="empty-state">No reader submissions yet.</div>';
      return;
    }

    els.submissionsList.innerHTML = state.submissions
      .map(
        (sub) => `
        <article class="item-card">
          <div class="item-top">
            <h3 class="item-title">${escapeHtml(sub.title)}</h3>
            <div class="badges">
              <span class="badge">${escapeHtml(sub.category)}</span>
              <span class="badge ${sub.status === 'approved' ? 'published' : 'draft'}">${escapeHtml(sub.status)}</span>
            </div>
          </div>
          <p style="font-size:0.78rem;color:var(--gold);margin:0;">By ${escapeHtml(sub.author_name)} (${escapeHtml(sub.author_email)})</p>
          <p class="item-excerpt">${escapeHtml(sub.content)}</p>
          <div class="item-actions">
            <button class="btn btn-gold btn-sm" data-action="publish-sub" data-id="${escapeHtml(sub.id)}">Approve & Publish</button>
            <button class="btn btn-outline btn-sm" data-action="draft-sub" data-id="${escapeHtml(sub.id)}">Save Draft</button>
            <button class="btn btn-ghost btn-sm" data-action="preview-sub" data-id="${escapeHtml(sub.id)}">Preview</button>
            <button class="btn btn-danger btn-sm" data-action="delete-sub" data-id="${escapeHtml(sub.id)}">Delete</button>
          </div>
        </article>
      `
      )
      .join('');
  }

  function openPoemEditor(poem) {
    els.poemForm.reset();
    if (poem) {
      els.poemModalTitle.textContent = 'Edit Poem';
      els.poemId.value = poem.id;
      els.poemTitle.value = poem.title || '';
      els.poemCategory.value = poem.category || 'प्रेम';
      els.poemDescription.value = poem.description || '';
      els.poemContent.value = poem.content || '';
      els.poemImage.value = poem.image_url || '';
      els.poemStatus.value = poem.status || 'draft';
      els.poemFeatured.checked = Boolean(poem.is_featured);
    } else {
      els.poemModalTitle.textContent = 'Create New Poem';
      els.poemId.value = '';
      els.poemStatus.value = 'draft';
    }
    els.poemContent.dispatchEvent(new Event('input'));
    els.poemImage.dispatchEvent(new Event('input'));
    openModal('poem-modal');
  }

  function openStoryEditor(story) {
    els.storyForm.reset();
    if (story) {
      els.storyModalTitle.textContent = 'Edit Story';
      els.storyId.value = story.id;
      els.storyTitle.value = story.title || '';
      els.storyStatus.value = story.status || 'draft';
      els.storyDescription.value = story.description || '';
      els.storyContent.value = story.content || '';
      els.storyImage.value = story.image_url || '';
    } else {
      els.storyModalTitle.textContent = 'Create New Story';
      els.storyId.value = '';
      els.storyStatus.value = 'draft';
    }
    els.storyContent.dispatchEvent(new Event('input'));
    els.storyImage.dispatchEvent(new Event('input'));
    openModal('story-modal');
  }

  function openPreview({ badge, title, description, content, imageUrl }) {
    els.previewBadge.textContent = badge || 'Preview';
    els.previewTitle.textContent = title || 'Untitled';
    els.previewDesc.textContent = description || '';
    els.previewContent.textContent = content || '';
    if (imageUrl) {
      els.previewImg.src = imageUrl;
      els.previewImg.classList.remove('hidden');
    } else {
      els.previewImg.classList.add('hidden');
      els.previewImg.removeAttribute('src');
    }
    openModal('preview-modal');
  }

  async function savePoem(e) {
    e.preventDefault();
    if (!state.client) return;

    const id = els.poemId.value.trim();
    const payload = {
      title: els.poemTitle.value.trim(),
      category: els.poemCategory.value,
      description: els.poemDescription.value.trim(),
      content: els.poemContent.value.trim(),
      image_url: els.poemImage.value.trim(),
      status: els.poemStatus.value,
      is_featured: els.poemFeatured.checked
    };

    try {
      let res;
      if (id) {
        res = await state.client.from('poems').update(payload).eq('id', id).select();
      } else {
        res = await state.client.from('poems').insert([payload]).select();
      }
      if (res.error) throw res.error;

      closeModal('poem-modal');
      showToast(id ? 'Poem updated successfully.' : 'Poem created successfully.');
      await loadAllContent();
    } catch (err) {
      showToast(err.message || 'Failed to save poem', true);
    }
  }

  async function saveStory(e) {
    e.preventDefault();
    if (!state.client) return;

    const id = els.storyId.value.trim();
    const payload = {
      title: els.storyTitle.value.trim(),
      status: els.storyStatus.value,
      description: els.storyDescription.value.trim(),
      content: els.storyContent.value.trim(),
      image_url: els.storyImage.value.trim()
    };

    try {
      let res;
      if (id) {
        res = await state.client.from('stories').update(payload).eq('id', id).select();
      } else {
        res = await state.client.from('stories').insert([payload]).select();
      }
      if (res.error) throw res.error;

      closeModal('story-modal');
      showToast(id ? 'Story updated successfully.' : 'Story created successfully.');
      await loadAllContent();
    } catch (err) {
      showToast(err.message || 'Failed to save story', true);
    }
  }

  async function executeDelete() {
    if (!state.client || !state.pendingDelete) return;
    const { type, id } = state.pendingDelete;

    try {
      const { error } = await state.client.from(type).delete().eq('id', id);
      if (error) throw error;

      state.pendingDelete = null;
      closeModal('delete-modal');
      showToast('Deleted permanently.');
      await loadAllContent();
    } catch (err) {
      showToast(err.message || 'Delete failed', true);
    }
  }

  function bindEvents() {
    // Tabs
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const target = btn.dataset.tab;
        document.getElementById('tab-poems').classList.toggle('hidden', target !== 'poems');
        document.getElementById('tab-stories').classList.toggle('hidden', target !== 'stories');
        const stkTab = document.getElementById('tab-stickers');
        if (stkTab) stkTab.classList.toggle('hidden', target !== 'stickers');
        const subTab = document.getElementById('tab-submissions');
        if (subTab) subTab.classList.toggle('hidden', target !== 'submissions');
        const anTab = document.getElementById('tab-analytics');
        if (anTab) anTab.classList.toggle('hidden', target !== 'analytics');
        const setTab = document.getElementById('tab-settings');
        if (setTab) setTab.classList.toggle('hidden', target !== 'settings');
      });
    });

    // Modal close buttons
    document.querySelectorAll('[data-close]').forEach((btn) => {
      btn.addEventListener('click', () => closeModal(btn.dataset.close));
    });

    // Login
    els.loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!state.client) {
        showToast('Configure Supabase in assets/js/supabase-config.js first.', true);
        return;
      }
      els.loginError.classList.add('hidden');
      els.loginBtn.disabled = true;
      els.loginBtn.textContent = 'Signing in…';

      const { data, error } = await state.client.auth.signInWithPassword({
        email: els.loginEmail.value.trim(),
        password: els.loginPassword.value
      });

      els.loginBtn.disabled = false;
      els.loginBtn.textContent = 'Sign In to Studio';

      if (error) {
        els.loginError.textContent = error.message;
        els.loginError.classList.remove('hidden');
        return;
      }
      showAuthView(data.user);
    });

    // Logout
    els.logoutBtn.addEventListener('click', async () => {
      if (!state.client) return;
      await state.client.auth.signOut();
      showAuthView(null);
      showToast('Logged out.');
    });

    // New buttons
    document.getElementById('new-poem-btn').addEventListener('click', () => openPoemEditor(null));
    document.getElementById('new-story-btn').addEventListener('click', () => openStoryEditor(null));

    // Forms
    els.poemForm.addEventListener('submit', savePoem);
    els.storyForm.addEventListener('submit', saveStory);

    // Preview from editor
    document.getElementById('preview-poem-btn').addEventListener('click', () => {
      openPreview({
        badge: `${els.poemCategory.value} · ${els.poemStatus.value}`,
        title: els.poemTitle.value.trim(),
        description: els.poemDescription.value.trim(),
        content: els.poemContent.value.trim(),
        imageUrl: els.poemImage.value.trim()
      });
    });

    document.getElementById('preview-story-btn').addEventListener('click', () => {
      openPreview({
        badge: `Story · ${els.storyStatus.value}`,
        title: els.storyTitle.value.trim(),
        description: els.storyDescription.value.trim(),
        content: els.storyContent.value.trim(),
        imageUrl: els.storyImage.value.trim()
      });
    });

    // Filters & Sort
    els.poemSearch.addEventListener('input', renderPoems);
    els.poemCatFilter.addEventListener('change', renderPoems);
    els.poemStatusFilter.addEventListener('change', renderPoems);
    if (els.poemSort) els.poemSort.addEventListener('change', renderPoems);
    els.storySearch.addEventListener('input', renderStories);
    els.storyStatusFilter.addEventListener('change', renderStories);

    // Export JSON Backup
    if (els.exportBackupBtn) {
      els.exportBackupBtn.addEventListener('click', () => {
        const backup = {
          exportedAt: new Date().toISOString(),
          poems: state.poems,
          stories: state.stories
        };
        const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `awadhesh-poetry-backup-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        showToast('Backup downloaded!');
      });
    }

    // Live Image URL Thumbnail Previews
    function bindImagePreview(inputEl, previewEl) {
      if (!inputEl || !previewEl) return;
      const update = () => {
        const url = inputEl.value.trim();
        if (url) {
          previewEl.src = url;
          previewEl.classList.remove('hidden');
          previewEl.onerror = () => previewEl.classList.add('hidden');
        } else {
          previewEl.classList.add('hidden');
          previewEl.removeAttribute('src');
        }
      };
      inputEl.addEventListener('input', update);
    }
    bindImagePreview(els.poemImage, els.poemImagePreview);
    bindImagePreview(els.storyImage, els.storyImagePreview);

    // Keyboard shortcuts: Esc closes modals, Ctrl+S saves active editor
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        ['poem-modal', 'story-modal', 'preview-modal', 'delete-modal', 'ig-modal', 'book-modal'].forEach(closeModal);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        const poemModal = document.getElementById('poem-modal');
        const storyModal = document.getElementById('story-modal');
        if (poemModal && !poemModal.classList.contains('hidden')) {
          e.preventDefault();
          els.poemForm.requestSubmit();
        } else if (storyModal && !storyModal.classList.contains('hidden')) {
          e.preventDefault();
          els.storyForm.requestSubmit();
        }
      }
    });

    // Delegated card actions
    els.poemsList.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const poem = state.poems.find((p) => p.id === btn.dataset.id);
      if (!poem) return;

      const action = btn.dataset.action;
      if (action === 'edit-poem') openPoemEditor(poem);
      if (action === 'ig-post') openInstagramStudio(poem);
      if (action === 'auto-post') triggerAutoPostWebhook(poem);
      if (action === 'preview-poem') {
        openPreview({
          badge: `${poem.category} · ${poem.status}`,
          title: poem.title,
          description: poem.description,
          content: poem.content,
          imageUrl: poem.image_url
        });
      }
      if (action === 'toggle-poem-status') {
        const nextStatus = poem.status === 'published' ? 'draft' : 'published';
        const { error } = await state.client.from('poems').update({ status: nextStatus }).eq('id', poem.id);
        if (error) return showToast(error.message, true);
        showToast(`Poem marked as ${nextStatus}.`);
        await loadAllContent();
      }
      if (action === 'toggle-poem-featured') {
        const nextFeat = !poem.is_featured;
        const { error } = await state.client.from('poems').update({ is_featured: nextFeat }).eq('id', poem.id);
        if (error) return showToast(error.message, true);
        showToast(nextFeat ? 'Marked as Featured!' : 'Removed from Featured.');
        await loadAllContent();
      }
      if (action === 'duplicate-poem') {
        const clone = {
          title: `${poem.title} (Copy)`,
          category: poem.category,
          description: poem.description || '',
          content: poem.content,
          image_url: poem.image_url || '',
          status: 'draft',
          is_featured: false
        };
        const { error } = await state.client.from('poems').insert([clone]);
        if (error) return showToast(error.message, true);
        showToast('Poem duplicated as draft.');
        await loadAllContent();
      }
      if (action === 'copy-poem') {
        try {
          await navigator.clipboard.writeText(`${poem.title}\n\n${poem.content}`);
          showToast('Poem copied to clipboard!');
        } catch {
          showToast('Could not copy to clipboard', true);
        }
      }
      if (action === 'delete-poem') {
        state.pendingDelete = { type: 'poems', id: poem.id, title: poem.title };
        els.deleteMessage.textContent = `Delete poem "${poem.title}" permanently?`;
        openModal('delete-modal');
      }
    });

    els.storiesList.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const story = state.stories.find((s) => s.id === btn.dataset.id);
      if (!story) return;

      const action = btn.dataset.action;
      if (action === 'edit-story') openStoryEditor(story);
      if (action === 'preview-story') {
        openPreview({
          badge: `Story · ${story.status}`,
          title: story.title,
          description: story.description,
          content: story.content,
          imageUrl: story.image_url
        });
      }
      if (action === 'toggle-story-status') {
        const nextStatus = story.status === 'published' ? 'draft' : 'published';
        const { error } = await state.client.from('stories').update({ status: nextStatus }).eq('id', story.id);
        if (error) return showToast(error.message, true);
        showToast(`Story marked as ${nextStatus}.`);
        await loadAllContent();
      }
      if (action === 'copy-story') {
        try {
          await navigator.clipboard.writeText(`${story.title}\n\n${story.content}`);
          showToast('Story copied to clipboard!');
        } catch {
          showToast('Could not copy to clipboard', true);
        }
      }
      if (action === 'delete-story') {
        state.pendingDelete = { type: 'stories', id: story.id, title: story.title };
        els.deleteMessage.textContent = `Delete story "${story.title}" permanently?`;
        openModal('delete-modal');
      }
    });

    if (els.submissionsList) {
      els.submissionsList.addEventListener('click', async (e) => {
        const btn = e.target.closest('[data-action]');
        if (!btn) return;
        const sub = state.submissions.find((s) => s.id === btn.dataset.id);
        if (!sub) return;
        const action = btn.dataset.action;

        if (action === 'preview-sub') {
          openPreview({
            badge: `Reader: ${sub.author_name} · ${sub.category}`,
            title: sub.title,
            description: `Submitted by ${sub.author_name} (${sub.author_email})`,
            content: sub.content,
            imageUrl: ''
          });
        }
        if (action === 'publish-sub' || action === 'draft-sub') {
          const poemStatus = action === 'publish-sub' ? 'published' : 'draft';
          const { error: insErr } = await state.client.from('poems').insert([
            {
              title: sub.title,
              category: sub.category,
              description: `Submitted by ${sub.author_name}`,
              content: sub.content,
              status: poemStatus,
              is_featured: false
            }
          ]);
          if (insErr) return showToast(insErr.message, true);
          await state.client.from('poem_submissions').update({ status: 'approved' }).eq('id', sub.id);
          showToast(poemStatus === 'published' ? 'Approved & Published to site!' : 'Saved to Poems as Draft.');
          await loadAllContent();
        }
        if (action === 'delete-sub') {
          state.pendingDelete = { type: 'poem_submissions', id: sub.id, title: sub.title };
          els.deleteMessage.textContent = `Delete submission "${sub.title}" permanently?`;
          openModal('delete-modal');
        }
      });
    }

    els.confirmDeleteBtn.addEventListener('click', executeDelete);

    // ── REAL-TIME ENGLISH -> HINDI TRANSLITERATION (Google Input Tools + Offline Fallback) ──
    const typingModeMap = {
      'poem-content': 'hi',
      'story-content': 'hi'
    };

    const OFFLINE_HINDI_MAP = {
      namaste: 'नमस्ते',
      prem: 'प्रेम',
      pahar: 'पहाड़',
      pahad: 'पहाड़',
      bhakti: 'भक्ति',
      desh: 'देश',
      yaadein: 'यादें',
      yaad: 'याद',
      jeevan: 'जीवन',
      jivan: 'जीवन',
      maa: 'माँ',
      ma: 'माँ',
      pyar: 'प्यार',
      pyaar: 'प्यार',
      dil: 'दिल',
      zindagi: 'ज़िन्दगी',
      kavita: 'कविता',
      kahani: 'कहानी',
      uttrakhand: 'उत्तराखंड',
      uttarakhand: 'उत्तराखंड',
      awadhesh: 'अवधेश',
      uttrakhandi: 'उत्तराखंडी',
      hai: 'है',
      hain: 'हैं',
      ho: 'हो',
      hu: 'हूँ',
      hoon: 'हूँ',
      main: 'मैं',
      tum: 'तुम',
      aap: 'आप',
      hum: 'हम',
      kya: 'क्या',
      kaise: 'कैसे',
      nahi: 'नहीं',
      aur: 'और',
      ke: 'के',
      ki: 'की',
      ka: 'का',
      ko: 'को',
      se: 'से',
      mein: 'में',
      par: 'पर'
    };

    async function fetchHindiTransliteration(word) {
      if (!word || !/^[a-zA-Z]+$/.test(word)) return [];
      const lower = word.toLowerCase();
      try {
        const url = `https://inputtools.google.com/request?text=${encodeURIComponent(word)}&itc=hi-t-i0-und&num=5&cp=0&cs=1&ie=utf-8&oe=utf-8&app=demopage`;
        const res = await fetch(url);
        if (res.ok) {
          const json = await res.json();
          if (json[0] === 'SUCCESS' && json[1] && json[1][0] && json[1][0][1]) {
            return json[1][0][1];
          }
        }
      } catch {
        // fallback below
      }
      return OFFLINE_HINDI_MAP[lower] ? [OFFLINE_HINDI_MAP[lower]] : [];
    }

    function getWordBeforeCursor(textarea) {
      const pos = textarea.selectionStart;
      const before = textarea.value.slice(0, pos);
      const match = before.match(/([a-zA-Z]+)$/);
      if (!match) return null;
      return { word: match[1], start: pos - match[1].length, end: pos };
    }

    function replaceWordInTextarea(textarea, start, end, replacement, trailingChar) {
      textarea.setRangeText(replacement + (trailingChar || ''), start, end, 'end');
      updateEditorStats(textarea);
    }

    document.querySelectorAll('.typing-lang-switch').forEach((sw) => {
      const targetId = sw.dataset.target;
      const textarea = document.getElementById(targetId);
      const sugBar = document.querySelector(`.hindi-suggestions[data-for="${targetId}"]`);
      if (!textarea) return;

      let latestSuggestions = [];
      let latestWordRange = null;

      function hideSuggestions() {
        if (sugBar) {
          sugBar.classList.add('hidden');
          sugBar.innerHTML = '';
        }
        latestSuggestions = [];
        latestWordRange = null;
      }

      function renderSuggestions(list, range) {
        if (!sugBar || !list || list.length === 0) {
          hideSuggestions();
          return;
        }
        latestSuggestions = list;
        latestWordRange = range;
        sugBar.innerHTML =
          '<span class="lang-hint">हिन्दी:</span>' +
          list
            .map(
              (w, idx) =>
                `<button type="button" class="hindi-sug-btn ${idx === 0 ? 'primary' : ''}" data-word="${escapeHtml(w)}">${escapeHtml(w)}</button>`
            )
            .join('');
        sugBar.classList.remove('hidden');
      }

      if (sugBar) {
        sugBar.addEventListener('click', (e) => {
          const btn = e.target.closest('.hindi-sug-btn');
          if (!btn || !latestWordRange) return;
          replaceWordInTextarea(textarea, latestWordRange.start, latestWordRange.end, btn.dataset.word, ' ');
          hideSuggestions();
          textarea.focus();
        });
      }

      sw.addEventListener('click', (e) => {
        const pill = e.target.closest('.lang-pill');
        if (!pill) return;
        sw.querySelectorAll('.lang-pill').forEach((p) => p.classList.remove('active'));
        pill.classList.add('active');
        typingModeMap[targetId] = pill.dataset.mode;
        if (pill.dataset.mode === 'en') {
          hideSuggestions();
          showToast('English typing mode active');
        } else {
          showToast('हिन्दी typing mode active (English mein likhein → हिंदी बनेगा)');
        }
        textarea.focus();
      });

      let debounceTimer = null;
      textarea.addEventListener('input', () => {
        if (typingModeMap[targetId] !== 'hi') {
          hideSuggestions();
          return;
        }
        const info = getWordBeforeCursor(textarea);
        if (!info) {
          hideSuggestions();
          return;
        }
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(async () => {
          const suggestions = await fetchHindiTransliteration(info.word);
          const currentInfo = getWordBeforeCursor(textarea);
          if (currentInfo && currentInfo.word === info.word) {
            renderSuggestions(suggestions, currentInfo);
          }
        }, 120);
      });

      textarea.addEventListener('keydown', async (e) => {
        if (typingModeMap[targetId] !== 'hi') return;
        if (e.key === ' ' || e.key === 'Enter' || e.key === ',' || e.key === '.') {
          const info = getWordBeforeCursor(textarea);
          if (!info) return;
          e.preventDefault();
          const trailer = e.key === 'Enter' ? '\n' : e.key === '.' ? '। ' : e.key === ',' ? ', ' : ' ';
          let chosen = latestSuggestions[0];
          if (!chosen || !latestWordRange || latestWordRange.end !== info.end) {
            const fetched = await fetchHindiTransliteration(info.word);
            chosen = fetched[0] || info.word;
          }
          replaceWordInTextarea(textarea, info.start, info.end, chosen, trailer);
          hideSuggestions();
        }
      });
    });

    // Word-like Editor Toolbar (35+ Tools) & Live Stats
    function updateEditorStats(textarea) {
      const statsId = textarea && textarea.id === 'story-content' ? 'story-stats' : 'poem-stats';
      const statsEl = document.getElementById(statsId);
      if (!statsEl || !textarea) return;
      const raw = textarea.value || '';
      const trimmed = raw.trim();
      const words = trimmed ? trimmed.split(/\s+/).length : 0;
      const chars = raw.length;
      const lines = raw ? raw.split('\n').length : 0;
      const stanzas = trimmed ? trimmed.split(/\n\s*\n/).length : 0;
      const mins = Math.max(1, Math.ceil(words / 120));
      statsEl.textContent = `${words} words · ${chars} chars · ${lines} lines · ${stanzas} stanzas · ~${mins} min`;
    }

    if (els.poemContent) {
      els.poemContent.addEventListener('input', () => updateEditorStats(els.poemContent));
    }
    if (els.storyContent) {
      els.storyContent.addEventListener('input', () => updateEditorStats(els.storyContent));
    }

    const TOOLBAR_HTML = `
      <select class="tb-select tb-lang" title="Writing Language / Font">
        <option value="hi">हिन्दी (Devanagari)</option>
        <option value="en">English (Serif)</option>
        <option value="auto">Bilingual / Any</option>
        <option value="mono">Monospace</option>
      </select>
      <select class="tb-select tb-template" title="Insert Poetry / Writing Template">
        <option value="">Templates…</option>
        <option value="doha">दोहा (Doha)</option>
        <option value="ghazal">ग़ज़ल (Ghazal)</option>
        <option value="kavita">कविता (4-Stanza)</option>
        <option value="story">कहानी (Story Intro)</option>
      </select>
      <span class="tb-sep"></span>
      <button type="button" class="tb-btn" data-cmd="bold" title="Bold (**text**)"><b>B</b></button>
      <button type="button" class="tb-btn" data-cmd="italic" title="Italic (*text*)"><i>I</i></button>
      <button type="button" class="tb-btn" data-cmd="underline" title="Underline (__text__)"><u>U</u></button>
      <button type="button" class="tb-btn" data-cmd="strike" title="Strikethrough (~~text~~)"><s>S</s></button>
      <button type="button" class="tb-btn" data-cmd="heading" title="Heading (# )">H1</button>
      <button type="button" class="tb-btn" data-cmd="blockquote" title="Blockquote (> )">❝</button>
      <button type="button" class="tb-btn" data-cmd="quote" title="Double Quotes (“ ”)">“”</button>
      <button type="button" class="tb-btn" data-cmd="squote" title="Single Quotes (‘ ’)">‘’</button>
      <button type="button" class="tb-btn" data-cmd="paren" title="Parentheses ( )">( )</button>
      <span class="tb-sep"></span>
      <button type="button" class="tb-btn" data-insert="।" title="Poorna Viram (।)">।</button>
      <button type="button" class="tb-btn" data-insert="॥" title="Double Viram (॥)">॥</button>
      <button type="button" class="tb-btn" data-insert="—" title="Em Dash (—)">—</button>
      <button type="button" class="tb-btn" data-insert="…" title="Ellipsis (…)">…</button>
      <button type="button" class="tb-btn" data-insert=" · " title="Middle Dot (·)">·</button>
      <button type="button" class="tb-btn" data-insert="ॐ" title="Om (ॐ)">ॐ</button>
      <button type="button" class="tb-btn" data-insert="✦" title="Star Ornament (✦)">✦</button>
      <button type="button" class="tb-btn" data-insert="&#10;─── ✦ ───&#10;" title="Divider Line">―✦―</button>
      <button type="button" class="tb-btn" data-insert="&#10;&#10;" title="Stanza / Paragraph Break">¶ Stanza</button>
      <button type="button" class="tb-btn" data-insert="• " title="Bullet Point">• List</button>
      <button type="button" class="tb-btn" data-insert="१. " title="Hindi Numbered Line">१.</button>
      <span class="tb-sep"></span>
      <button type="button" class="tb-btn" data-align="left" title="Align Left">⫷</button>
      <button type="button" class="tb-btn" data-align="center" title="Align Center">⫶</button>
      <button type="button" class="tb-btn" data-align="right" title="Align Right">⫸</button>
      <button type="button" class="tb-btn" data-size="down" title="Decrease Font">A-</button>
      <button type="button" class="tb-btn" data-size="up" title="Increase Font">A+</button>
      <button type="button" class="tb-btn" data-action-ed="spacing" title="Toggle Line Spacing">↕</button>
      <span class="tb-sep"></span>
      <button type="button" class="tb-btn" data-case="upper" title="UPPERCASE">AA</button>
      <button type="button" class="tb-btn" data-case="lower" title="lowercase">aa</button>
      <button type="button" class="tb-btn" data-case="title" title="Title Case">Aa</button>
      <span class="tb-sep"></span>
      <button type="button" class="tb-btn" data-action-ed="undo" title="Undo">↶</button>
      <button type="button" class="tb-btn" data-action-ed="redo" title="Redo">↷</button>
      <button type="button" class="tb-btn" data-action-ed="find" title="Find & Replace">🔍</button>
      <button type="button" class="tb-btn" data-action-ed="clean" title="Clean Extra Spaces">🧹</button>
      <button type="button" class="tb-btn" data-action-ed="copy" title="Copy All Text">📋</button>
      <button type="button" class="tb-btn" data-action-ed="zen" title="Zen / Tall Editor Mode">⛶ Zen</button>
      <button type="button" class="tb-btn" data-action-ed="clear" title="Clear Text">🗑</button>
    `;

    const TEMPLATES = {
      doha: 'पहली पंक्ति यहाँ लिखें,\nदूसरी पंक्ति यहाँ लिखें।\nतीसरी पंक्ति यहाँ लिखें,\nचौथी पंक्ति यहाँ लिखें॥',
      ghazal: 'मतला (पहला शेर) — पहली पंक्ति,\nमतला — दूसरी पंक्ति।\n\nदूसरा शेर — पहली पंक्ति,\nदूसरा शेर — दूसरी पंक्ति।',
      kavita: 'प्रथम छंद —\nपंक्ति १\nपंक्ति २\n\nद्वितीय छंद —\nपंक्ति ३\nपंक्ति ४',
      story: 'शीर्षक: \n\nप्रारंभ —\nयहाँ से कहानी शुरू करें…\n\nमुख्य घटना —\n\nनिष्कर्ष —\n'
    };

    document.querySelectorAll('.word-toolbar').forEach((toolbar) => {
      toolbar.innerHTML = TOOLBAR_HTML;
      const targetId = toolbar.dataset.target;
      const textarea = document.getElementById(targetId);
      if (!textarea) return;

      const frBar = document.querySelector(`.find-replace-bar[data-for="${targetId}"]`);
      if (frBar) {
        const findInp = frBar.querySelector('.fr-find');
        const repInp = frBar.querySelector('.fr-replace');
        frBar.querySelector('.fr-go').addEventListener('click', () => {
          const f = findInp.value;
          if (!f) return;
          textarea.value = textarea.value.split(f).join(repInp.value);
          updateEditorStats(textarea);
          showToast('Replaced all occurrences.');
        });
        frBar.querySelector('.fr-close').addEventListener('click', () => frBar.classList.add('hidden'));
      }

      const langSelect = toolbar.querySelector('.tb-lang');
      if (langSelect) {
        langSelect.addEventListener('change', () => {
          textarea.classList.remove('lang-en', 'lang-auto', 'lang-mono');
          if (langSelect.value === 'en') textarea.classList.add('lang-en');
          if (langSelect.value === 'auto') textarea.classList.add('lang-auto');
          if (langSelect.value === 'mono') textarea.classList.add('lang-mono');
          textarea.focus();
        });
      }

      const tplSelect = toolbar.querySelector('.tb-template');
      if (tplSelect) {
        tplSelect.addEventListener('change', () => {
          const tpl = TEMPLATES[tplSelect.value];
          if (tpl) {
            const pos = textarea.selectionStart;
            textarea.setRangeText((textarea.value ? '\n\n' : '') + tpl, pos, pos, 'end');
            updateEditorStats(textarea);
          }
          tplSelect.value = '';
          textarea.focus();
        });
      }

      toolbar.addEventListener('click', async (e) => {
        const btn = e.target.closest('.tb-btn');
        if (!btn) return;

        if (btn.dataset.size) {
          const current = parseFloat(getComputedStyle(textarea).fontSize) || 16;
          const next = btn.dataset.size === 'up' ? Math.min(current + 2, 28) : Math.max(current - 2, 13);
          textarea.style.fontSize = `${next}px`;
          return;
        }

        if (btn.dataset.align) {
          textarea.style.textAlign = btn.dataset.align;
          return;
        }

        if (btn.dataset.actionEd) {
          const act = btn.dataset.actionEd;
          if (act === 'undo') document.execCommand('undo');
          if (act === 'redo') document.execCommand('redo');
          if (act === 'find' && frBar) frBar.classList.toggle('hidden');
          if (act === 'spacing') {
            textarea.style.lineHeight = textarea.style.lineHeight === '2.2' ? '1.75' : '2.2';
            btn.classList.toggle('active');
          }
          if (act === 'clean') {
            textarea.value = textarea.value
              .split('\n')
              .map((l) => l.trimEnd())
              .join('\n')
              .replace(/\n{3,}/g, '\n\n')
              .trim();
            updateEditorStats(textarea);
            showToast('Cleaned extra spaces.');
          }
          if (act === 'copy') {
            try {
              await navigator.clipboard.writeText(textarea.value);
              showToast('Editor text copied!');
            } catch {
              showToast('Copy failed', true);
            }
          }
          if (act === 'zen') {
            textarea.classList.toggle('zen-mode');
            btn.classList.toggle('active');
          }
          if (act === 'clear') {
            if (!textarea.value || confirm('Clear all text in this editor?')) {
              textarea.value = '';
              updateEditorStats(textarea);
            }
          }
          textarea.focus();
          return;
        }

        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const selected = textarea.value.slice(start, end);

        if (btn.dataset.case) {
          const src = selected || textarea.value;
          let out = src;
          if (btn.dataset.case === 'upper') out = src.toUpperCase();
          if (btn.dataset.case === 'lower') out = src.toLowerCase();
          if (btn.dataset.case === 'title') {
            out = src.replace(/\w\S*/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
          }
          if (selected) textarea.setRangeText(out, start, end, 'select');
          else textarea.value = out;
          updateEditorStats(textarea);
          textarea.focus();
          return;
        }

        let replacement = '';
        if (btn.dataset.insert !== undefined) {
          replacement = btn.dataset.insert;
        } else if (btn.dataset.cmd === 'bold') {
          replacement = `**${selected || 'text'}**`;
        } else if (btn.dataset.cmd === 'italic') {
          replacement = `*${selected || 'text'}*`;
        } else if (btn.dataset.cmd === 'underline') {
          replacement = `__${selected || 'text'}__`;
        } else if (btn.dataset.cmd === 'strike') {
          replacement = `~~${selected || 'text'}~~`;
        } else if (btn.dataset.cmd === 'heading') {
          replacement = `# ${selected || 'Heading'}`;
        } else if (btn.dataset.cmd === 'blockquote') {
          replacement = `> ${selected || 'Quote'}`;
        } else if (btn.dataset.cmd === 'quote') {
          replacement = `“${selected || 'text'}”`;
        } else if (btn.dataset.cmd === 'squote') {
          replacement = `‘${selected || 'text'}’`;
        } else if (btn.dataset.cmd === 'paren') {
          replacement = `(${selected || 'text'})`;
        }

        textarea.setRangeText(replacement, start, end, 'end');
        textarea.focus();
        updateEditorStats(textarea);
      });
    });
  }

  // ── INSTAGRAM POST CARD GENERATOR (1080x1350 PNG) ──
  let activeIgPoem = null;

  function wrapCanvasLines(ctx, text, maxWidth) {
    const rawLines = (text || '').replace(/\*\*|\*|__|~~/g, '').split('\n');
    const wrapped = [];
    rawLines.forEach((rawLine) => {
      const words = rawLine.trim().split(/\s+/).filter(Boolean);
      if (words.length === 0) {
        wrapped.push('');
        return;
      }
      let line = '';
      words.forEach((w) => {
        const test = line ? `${line} ${w}` : w;
        if (ctx.measureText(test).width > maxWidth && line) {
          wrapped.push(line);
          line = w;
        } else {
          line = test;
        }
      });
      if (line) wrapped.push(line);
    });
    return wrapped;
  }

  function renderInstagramCard(poem) {
    const canvas = document.getElementById('ig-canvas');
    if (!canvas || !poem) return;
    const ctx = canvas.getContext('2d');
    const W = 1080;
    const H = 1350;

    const themeKey = document.getElementById('ig-theme')?.value || 'midnight';
    const borderStyle = document.getElementById('ig-border')?.value || 'double';
    const align = document.getElementById('ig-align')?.value || 'center';
    const fontSizeOpt = document.getElementById('ig-font-size')?.value || 'auto';
    const bgImgUrl = document.getElementById('ig-bg-img')?.value.trim() || '';
    const signature = document.getElementById('ig-signature')?.value.trim() || '— अवधेश उत्तराखंडी';

    const themes = {
      midnight: { bg1: '#05070c', bg2: '#141118', accent: '#d4a574', accent2: '#f4d399', text: '#f5efe6', muted: '#a69d90' },
      himalaya: { bg1: '#04141d', bg2: '#0b2c3b', accent: '#d4a574', accent2: '#f4d399', text: '#f5efe6', muted: '#9fb4be' },
      ivory: { bg1: '#f6efe4', bg2: '#e9decb', accent: '#9c6b3b', accent2: '#7a4d22', text: '#1d1a16', muted: '#6b5e50' },
      saffron: { bg1: '#1a0c06', bg2: '#35180c', accent: '#f4a261', accent2: '#ffd1a1', text: '#fff5eb', muted: '#cbb49f' },
      emerald: { bg1: '#051610', bg2: '#0d2d22', accent: '#5cb88a', accent2: '#b6f0d0', text: '#effaf4', muted: '#9ec5b2' },
      crimson: { bg1: '#18060c', bg2: '#330c18', accent: '#e88b98', accent2: '#ffd0d7', text: '#fff2f4', muted: '#caa5ac' }
    };
    const t = themes[themeKey] || themes.midnight;

    const drawForeground = () => {
      // Subtle radial glow
      const glow = ctx.createRadialGradient(W / 2, H * 0.38, 60, W / 2, H * 0.38, 520);
      glow.addColorStop(0, 'rgba(212, 165, 116, 0.12)');
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);

      // Border Style
      if (borderStyle === 'double' || borderStyle === 'single') {
        ctx.strokeStyle = t.accent;
        ctx.lineWidth = 3;
        ctx.strokeRect(48, 48, W - 96, H - 96);
      }
      if (borderStyle === 'double') {
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(64, 64, W - 128, H - 128);
        ctx.globalAlpha = 1;
      }
      if (borderStyle === 'corners') {
        ctx.fillStyle = t.accent;
        ctx.font = '600 36px serif';
        ctx.textAlign = 'center';
        ctx.fillText('✦', 72, 86);
        ctx.fillText('✦', W - 72, 86);
        ctx.fillText('✦', 72, H - 64);
        ctx.fillText('✦', W - 72, H - 64);
      }

      const xPos = align === 'left' ? 115 : W / 2;
      ctx.textAlign = align;

      // Top ornament & category
      ctx.fillStyle = t.accent2;
      ctx.font = '600 26px "Noto Serif Devanagari", serif';
      ctx.fillText(`✦  ${poem.category || 'काव्य'}  ✦`, xPos, 145);

      // Title
      ctx.fillStyle = t.accent2;
      ctx.font = '700 54px "Noto Serif Devanagari", "Cormorant Garamond", serif';
      const titleLines = wrapCanvasLines(ctx, poem.title, W - 230);
      let y = 235;
      titleLines.slice(0, 2).forEach((tl) => {
        ctx.fillText(tl, xPos, y);
        y += 68;
      });

      // Divider
      ctx.strokeStyle = t.accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (align === 'left') {
        ctx.moveTo(115, y + 8);
        ctx.lineTo(360, y + 8);
      } else {
        ctx.moveTo(W / 2 - 140, y + 8);
        ctx.lineTo(W / 2 + 140, y + 8);
      }
      ctx.stroke();

      // Poem Body
      let fontSize = fontSizeOpt === 'auto' ? 36 : Number(fontSizeOpt);
      ctx.font = `400 ${fontSize}px "Noto Serif Devanagari", serif`;
      let bodyLines = wrapCanvasLines(ctx, poem.content, W - 230);
      if (fontSizeOpt === 'auto' && bodyLines.length > 14) {
        fontSize = 30;
        ctx.font = `400 ${fontSize}px "Noto Serif Devanagari", serif`;
        bodyLines = wrapCanvasLines(ctx, poem.content, W - 210);
      }
      const lineHeight = Math.round(fontSize * 1.65);
      const maxBodyLines = Math.min(bodyLines.length, 16);
      const bodyStartY = y + 80;

      ctx.fillStyle = t.text;
      for (let i = 0; i < maxBodyLines; i++) {
        const lineText = bodyLines[i];
        if (lineText) {
          ctx.fillText(lineText, xPos, bodyStartY + i * lineHeight);
        }
      }

      // Footer Signature
      ctx.textAlign = 'center';
      ctx.fillStyle = t.accent;
      ctx.font = '600 30px "Noto Serif Devanagari", serif';
      ctx.fillText(signature, W / 2, H - 155);

      ctx.fillStyle = t.muted;
      ctx.font = '500 20px Inter, sans-serif';
      ctx.fillText('@Awadheshuttrakhandi · awadheshuttrakhandi.github.io/awadhesh-uttrakhandi/', W / 2, H - 110);
    };

    // Base Gradient
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, t.bg1);
    grad.addColorStop(0.5, t.bg2);
    grad.addColorStop(1, t.bg1);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    if (bgImgUrl) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        ctx.drawImage(img, 0, 0, W, H);
        ctx.fillStyle = themeKey === 'ivory' ? 'rgba(246, 239, 228, 0.78)' : 'rgba(5, 8, 16, 0.72)';
        ctx.fillRect(0, 0, W, H);
        drawForeground();
      };
      img.onerror = drawForeground;
      img.src = bgImgUrl;
    } else {
      drawForeground();
    }
  }

  function openInstagramStudio(poem) {
    activeIgPoem = poem;
    const capEl = document.getElementById('ig-caption');
    renderInstagramCard(poem);

    if (capEl) {
      const preview = (poem.content || '').split('\n').slice(0, 4).join('\n');
      capEl.value =
        `${poem.title}\n\n${preview}\n\n— अवधेश उत्तराखंडी (@awadheshuttrakhandi)\nपूरी कविता वेबसाइट पर पढ़ें (Link in Bio) 🏔️✍️\n\n` +
        `#AwadheshUttrakhandi #HindiPoetry #HindiKavita #Uttarakhand #PahadiPoetry #Shayari #HindiLiterature #Kavita`;
    }
    openModal('ig-modal');
  }

  function bindInstagramEvents() {
    ['ig-theme', 'ig-border', 'ig-align', 'ig-font-size', 'ig-bg-img', 'ig-signature'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener(el.tagName === 'INPUT' ? 'input' : 'change', () => {
          if (activeIgPoem) renderInstagramCard(activeIgPoem);
        });
      }
    });
    const copyBtn = document.getElementById('ig-copy-caption');
    const dlBtn = document.getElementById('ig-download-png');
    const capEl = document.getElementById('ig-caption');
    if (copyBtn && capEl) {
      copyBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(capEl.value);
          showToast('Instagram caption & hashtags copied!');
        } catch {
          showToast('Copy failed', true);
        }
      });
    }
    if (dlBtn) {
      dlBtn.addEventListener('click', () => {
        const canvas = document.getElementById('ig-canvas');
        if (!canvas || !activeIgPoem) return;
        const link = document.createElement('a');
        const safeName = (activeIgPoem.title || 'poem').replace(/[^\w\u0900-\u097F-]+/g, '-');
        link.download = `${safeName}-instagram.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
        showToast('Instagram PNG downloaded!');
      });
    }

    // Animated Reel Video Generator (Canvas + MediaRecorder)
    const reelDlBtn = document.getElementById('ig-download-reel');
    if (reelDlBtn) {
      reelDlBtn.addEventListener('click', () => {
        const canvas = document.getElementById('ig-canvas');
        if (!canvas || !activeIgPoem || typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
          showToast('Video recording is not supported in this browser.', true);
          return;
        }
        reelDlBtn.disabled = true;
        reelDlBtn.textContent = '🎬 Recording 6s Reel…';

        const stream = canvas.captureStream(30);
        const recorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
        const chunks = [];
        recorder.ondataavailable = (ev) => { if (ev.data.size > 0) chunks.push(ev.data); };
        recorder.onstop = () => {
          const blob = new Blob(chunks, { type: 'video/webm' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          const safeName = (activeIgPoem.title || 'poem').replace(/[^\w\u0900-\u097F-]+/g, '-');
          a.download = `${safeName}-reel.webm`;
          a.href = url;
          a.click();
          URL.revokeObjectURL(url);
          reelDlBtn.disabled = false;
          reelDlBtn.textContent = '🎬 Record & Download Animated Reel Video';
          showToast('Animated Reel video downloaded!');
        };

        recorder.start();
        const start = performance.now();
        const ctx = canvas.getContext('2d');
        function animateFrame(now) {
          const elapsed = now - start;
          renderInstagramCard(activeIgPoem);
          // Subtle golden shimmer overlay pulse
          ctx.fillStyle = `rgba(212, 165, 116, ${0.03 + Math.sin(elapsed * 0.005) * 0.025})`;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          if (elapsed < 6000) {
            requestAnimationFrame(animateFrame);
          } else {
            recorder.stop();
          }
        }
        requestAnimationFrame(animateFrame);
      });
    }
  }

  // ── HINDI RHYME FINDER & IN-BROWSER VOICE RECORDER ──
  function bindWriterHelpers() {
    const rhymeMap = {
      'प्यार': ['संसार', 'बहार', 'इकरार', 'करार', 'यार', 'उपकार', 'अधिकार'],
      'रात': ['बात', 'साथ', 'बरसात', 'मुलाकात', 'सौगात', 'जज़्बात'],
      'मन': ['जीवन', 'उपवन', 'नयन', 'गगन', 'पवन', 'चमन', 'वतन'],
      'दिल': ['महफिल', 'मंजिल', 'मुश्किल', 'कातिल', 'हासिल'],
      'याद': ['आबाद', 'बर्बाद', 'फरियाद', 'आज़ाद', 'संवाद'],
      'पहाड़': ['दहाड़', 'उजाड़', 'किवाड़', 'झाड़'],
      'माँ': ['आसमाँ', 'जहाँ', 'कारवाँ', 'दास्ताँ', 'कहाँ'],
      'आँसू': ['जादू', 'काबू', 'खुशबू', 'आरज़ू', 'जुस्तजू']
    };
    const rInp = document.getElementById('rhyme-input');
    const rBtn = document.getElementById('rhyme-find-btn');
    const rOut = document.getElementById('rhyme-results');
    if (rBtn && rInp && rOut) {
      rBtn.addEventListener('click', () => {
        const w = rInp.value.trim();
        if (!w) return;
        const found = rhymeMap[w] || Object.entries(rhymeMap).find(([k]) => w.endsWith(k.slice(-1)))?.[1] || ['बहार', 'संसार', 'जीवन', 'पवन', 'रात', 'साथ'];
        rOut.textContent = `तुकबंदी: ${found.join(' · ')}`;
      });
    }

    const recBtn = document.getElementById('mic-record-btn');
    const audioPrev = document.getElementById('mic-audio-preview');
    const audioDl = document.getElementById('mic-download-link');
    let micRecorder = null;
    let micStream = null;
    let micChunks = [];

    if (recBtn) {
      recBtn.addEventListener('click', async () => {
        if (micRecorder && micRecorder.state === 'recording') {
          micRecorder.stop();
          return;
        }
        try {
          micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          micChunks = [];
          micRecorder = new MediaRecorder(micStream);
          micRecorder.ondataavailable = (e) => { if (e.data.size > 0) micChunks.push(e.data); };
          micRecorder.onstop = () => {
            const blob = new Blob(micChunks, { type: 'audio/webm' });
            const url = URL.createObjectURL(blob);
            if (audioPrev) {
              audioPrev.src = url;
              audioPrev.classList.remove('hidden');
            }
            if (audioDl) {
              audioDl.href = url;
              audioDl.classList.remove('hidden');
            }
            if (micStream) micStream.getTracks().forEach((t) => t.stop());
            recBtn.textContent = '● Record Voice';
            showToast('Voice recording ready!');
          };
          micRecorder.start();
          recBtn.textContent = '⏹ Stop Recording';
        } catch {
          showToast('Microphone permission denied or unavailable.', true);
        }
      });
    }
  }

  // ── ANALYTICS DASHBOARD ──
  function renderAnalytics() {
    const stats = state.stats || [];
    const comments = state.comments || [];
    const totalViews = stats.reduce((sum, s) => sum + (s.views || 0), 0);
    const totalLikes = stats.reduce((sum, s) => sum + (s.likes || 0), 0);

    const setEl = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };
    setEl('an-total-views', totalViews);
    setEl('an-total-likes', totalLikes);
    setEl('an-total-comments', comments.length);

    // Category Breakdown
    const cats = ['प्रेम', 'पहाड़', 'भक्ति', 'देश', 'यादें', 'जीवन'];
    const catCounts = cats.map((c) => ({
      cat: c,
      count: state.poems.filter((p) => p.category === c).length
    }));
    const maxCat = Math.max(1, ...catCounts.map((c) => c.count));
    const sortedCats = [...catCounts].sort((a, b) => b.count - a.count);
    setEl('an-top-cat', sortedCats[0] && sortedCats[0].count > 0 ? sortedCats[0].cat : '—');

    const barsEl = document.getElementById('an-cat-bars');
    if (barsEl) {
      barsEl.innerHTML = catCounts
        .map(
          (c) => `
          <div class="an-bar-row">
            <div class="an-bar-label"><span>${escapeHtml(c.cat)}</span><span>${c.count} poems</span></div>
            <div class="an-bar-track"><div class="an-bar-fill" style="width:${Math.round((c.count / maxCat) * 100)}%"></div></div>
          </div>
        `
        )
        .join('');
    }

    // Top Viewed Poems
    const topPoemsEl = document.getElementById('an-top-poems');
    if (topPoemsEl) {
      const topStats = [...stats].sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 8);
      if (topStats.length === 0) {
        topPoemsEl.innerHTML = '<div style="color:var(--muted);font-size:0.86rem;">No views recorded yet. Views update as visitors read poems.</div>';
      } else {
        topPoemsEl.innerHTML = topStats
          .map((s) => {
            const matched = state.poems.find((p) => `sb_${p.id}` === s.poem_key);
            const title = matched ? matched.title : s.poem_key;
            return `
              <div class="an-row-item">
                <span>${escapeHtml(title)}</span>
                <span style="color:var(--gold-bright);">👁 ${s.views} · ♥ ${s.likes}</span>
              </div>
            `;
          })
          .join('');
      }
    }

    // Recent Reader Comments
    const commentsEl = document.getElementById('an-comments-list');
    if (commentsEl) {
      if (comments.length === 0) {
        commentsEl.innerHTML = '<div style="color:var(--muted);font-size:0.86rem;">No reader comments yet.</div>';
      } else {
        commentsEl.innerHTML = comments
          .map(
            (c) => `
            <div class="an-row-item">
              <div>
                <strong style="color:var(--gold-bright);">${escapeHtml(c.author_name)}</strong>
                <span style="color:var(--muted);font-size:0.78rem;"> on ${escapeHtml(c.poem_key)}</span>
                <div style="margin-top:3px;">${escapeHtml(c.comment)}</div>
              </div>
              <button class="btn btn-danger btn-sm" data-del-comment="${escapeHtml(c.id)}">Delete</button>
            </div>
          `
          )
          .join('');

        commentsEl.querySelectorAll('[data-del-comment]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const id = btn.dataset.delComment;
            const { error } = await state.client.from('poem_comments').delete().eq('id', id);
            if (error) return showToast(error.message, true);
            showToast('Comment deleted.');
            await loadAllContent();
          });
        });
      }
    }
    // Newsletter Subscribers List
    const subListEl = document.getElementById('an-subscribers-list');
    if (subListEl) {
      const subs = state.subscribers || [];
      if (subs.length === 0) {
        subListEl.innerHTML = '<div style="color:var(--muted);font-size:0.86rem;">No newsletter subscribers yet.</div>';
      } else {
        subListEl.innerHTML = subs
          .map(
            (s) => `
            <div class="an-row-item">
              <div>
                <strong style="color:var(--gold-bright);">${escapeHtml(s.name || 'Reader')}</strong>
                <span style="color:var(--muted);font-size:0.82rem;"> · ${escapeHtml(s.email)}</span>
              </div>
              <span style="color:var(--muted);font-size:0.76rem;">${new Date(s.created_at).toLocaleDateString('hi-IN')}</span>
            </div>
          `
          )
          .join('');
      }
    }

    // Ask the Poet (Q&A Moderation)
    const qnaEl = document.getElementById('an-qna-list');
    if (qnaEl) {
      const qnas = state.qna || [];
      if (qnas.length === 0) {
        qnaEl.innerHTML = '<div style="color:var(--muted);font-size:0.86rem;">No reader questions yet.</div>';
      } else {
        qnaEl.innerHTML = qnas
          .map(
            (q) => `
            <div class="an-row-item" style="flex-direction:column;align-items:stretch;">
              <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                <div><strong style="color:var(--gold-bright);">${escapeHtml(q.visitor_name)}</strong> ${q.city ? `(${escapeHtml(q.city)})` : ''} — <span>${escapeHtml(q.question)}</span></div>
                <span class="badge ${q.is_published ? 'published' : 'draft'}">${q.is_published ? 'Published' : 'Pending'}</span>
              </div>
              <div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap;">
                <input type="text" class="search-input" data-qna-ans="${escapeHtml(q.id)}" value="${escapeHtml(q.answer || '')}" placeholder="Write your reply…" style="flex:1;padding:6px 10px;font-size:0.82rem;" />
                <button type="button" class="btn btn-gold btn-sm" data-qna-save="${escapeHtml(q.id)}">Reply &amp; Publish</button>
                <button type="button" class="btn btn-danger btn-sm" data-qna-del="${escapeHtml(q.id)}">Delete</button>
              </div>
            </div>
          `
          )
          .join('');

        qnaEl.querySelectorAll('[data-qna-save]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const id = btn.dataset.qnaSave;
            const ansInp = qnaEl.querySelector(`[data-qna-ans="${id}"]`);
            const answer = ansInp ? ansInp.value.trim() : '';
            const { error } = await state.client.from('poet_qna').update({ answer, is_published: true }).eq('id', id);
            if (error) return showToast(error.message, true);
            showToast('Reply published to website!');
            await loadAllContent();
          });
        });
        qnaEl.querySelectorAll('[data-qna-del]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const id = btn.dataset.qnaDel;
            const { error } = await state.client.from('poet_qna').delete().eq('id', id);
            if (error) return showToast(error.message, true);
            showToast('Question deleted.');
            await loadAllContent();
          });
        });
      }
    }
  }

  // ── POETRY BOOK PDF EXPORT (FRONT COVER + INDEX + POEMS + BACK COVER) ──
  function bindBookExportEvents() {
    const openBtn = document.getElementById('open-book-btn');
    const genBtn = document.getElementById('generate-book-pdf-btn');
    const frontInp = document.getElementById('book-front-img');
    const backInp = document.getElementById('book-back-img');
    const frontPrev = document.getElementById('book-front-preview');
    const backPrev = document.getElementById('book-back-preview');

    if (frontInp && frontPrev) {
      frontInp.addEventListener('input', () => { frontPrev.src = frontInp.value.trim(); });
    }
    if (backInp && backPrev) {
      backInp.addEventListener('input', () => { backPrev.src = backInp.value.trim(); });
    }
    if (openBtn) {
      openBtn.addEventListener('click', () => openModal('book-modal'));
    }

    if (genBtn) {
      genBtn.addEventListener('click', () => {
        const poemsToPrint = state.poems.filter((p) => p.status === 'published');
        const list = poemsToPrint.length > 0 ? poemsToPrint : state.poems;
        if (list.length === 0) {
          showToast('No poems found to export.', true);
          return;
        }

        const bookTitle = document.getElementById('book-title')?.value.trim() || 'अवधेश उत्तराखंडी · काव्य संग्रह';
        const bookSub = document.getElementById('book-subtitle')?.value.trim() || '';
        const frontImg = frontInp?.value.trim() || '';
        const backImg = backInp?.value.trim() || '';
        const backBio = document.getElementById('book-back-bio')?.value.trim() || '';
        const includeIdx = document.getElementById('book-include-index')?.checked;
        const includeStories = document.getElementById('book-include-stories')?.checked;
        const bookThemeKey = document.getElementById('book-theme')?.value || 'royal-ivory';
        const pageSize = document.getElementById('book-page-size')?.value || 'A4';
        const fontSize = document.getElementById('book-font-size')?.value || '13.5pt';
        const align = document.getElementById('book-align')?.value || 'center';
        const dedication = document.getElementById('book-dedication')?.value.trim() || '';

        const bookThemes = {
          'royal-ivory': { bg: '#fbf7f0', ink: '#1f1b18', heading: '#3c2612', accent: '#9c6b3b', muted: '#736252', coverBg: '#07090f' },
          'dark-collector': { bg: '#0b0d14', ink: '#f5efe6', heading: '#f4d399', accent: '#d4a574', muted: '#a69d90', coverBg: '#05070c' },
          'himalayan': { bg: '#eef3f7', ink: '#16242f', heading: '#0f2f44', accent: '#2c698d', muted: '#546b7c', coverBg: '#061824' },
          'parchment': { bg: '#f2e6cf', ink: '#2c2115', heading: '#5c3415', accent: '#8f5222', muted: '#6b533e', coverBg: '#1c1108' },
          'minimal-white': { bg: '#ffffff', ink: '#18181b', heading: '#111111', accent: '#52525b', muted: '#71717a', coverBg: '#111115' }
        };
        const bt = bookThemes[bookThemeKey] || bookThemes['royal-ivory'];
        const pageDims = pageSize === 'A5' ? { w: '148mm', h: '210mm' } : pageSize === 'letter' ? { w: '215.9mm', h: '279.4mm' } : { w: '210mm', h: '297mm' };

        const items = [...list.map((p) => ({ ...p, kind: 'कविता' }))];
        if (includeStories && state.stories.length > 0) {
          const pubStories = state.stories.filter((s) => s.status === 'published');
          (pubStories.length > 0 ? pubStories : state.stories).forEach((s) => {
            items.push({ ...s, category: 'कहानी', kind: 'कहानी' });
          });
        }

        const indexOffset = (includeIdx ? 1 : 0) + (dedication ? 1 : 0) + 1;
        const tocRows = items
          .map(
            (p, i) => `
            <tr>
              <td class="toc-num">${String(i + 1).padStart(2, '0')}</td>
              <td class="toc-title">${escapeHtml(p.title)}</td>
              <td class="toc-cat">${escapeHtml(p.category)}</td>
              <td class="toc-pg">${i + indexOffset + 1}</td>
            </tr>
          `
          )
          .join('');

        const poemPages = items
          .map(
            (p, i) => `
            <section class="book-page poem-page">
              <div class="pg-head"><span>${escapeHtml(bookTitle)}</span><span>${escapeHtml(p.category)}</span></div>
              <div class="poem-num">${escapeHtml(p.kind)} ${i + 1}</div>
              <h2 class="poem-h">${escapeHtml(p.title)}</h2>
              ${p.description ? `<p class="poem-sub">${escapeHtml(p.description)}</p>` : ''}
              <div class="poem-body">${escapeHtml(p.content)}</div>
              <div class="pg-foot">— अवधेश उत्तराखंडी · पृष्ठ ${i + indexOffset + 1}</div>
            </section>
          `
          )
          .join('');

        const html = `<!DOCTYPE html>
<html lang="hi">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(bookTitle)} — E-Book</title>
  <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;700&family=Noto+Serif+Devanagari:wght@400;600;700&display=swap" rel="stylesheet" />
  <style>
    @page { size: ${pageSize}; margin: 0; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Noto Serif Devanagari', 'Cormorant Garamond', serif; background: #111; color: ${bt.ink}; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .book-page { width: ${pageDims.w}; min-height: ${pageDims.h}; margin: 0 auto; page-break-after: always; position: relative; overflow: hidden; }
    .cover-page { background: ${bt.coverBg}; color: #f5efe6; display: flex; flex-direction: column; justify-content: flex-end; padding: 26mm 20mm; }
    .cover-bg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0.48; }
    .cover-grad { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(5,8,16,0.35) 0%, rgba(5,8,16,0.88) 70%, #050810 100%); }
    .cover-border { position: absolute; inset: 11mm; border: 2px solid #d4a574; pointer-events: none; z-index: 2; }
    .cover-content { position: relative; z-index: 3; text-align: center; }
    .cover-eyebrow { letter-spacing: 0.25em; font-size: 11pt; color: #d4a574; margin-bottom: 10px; text-transform: uppercase; }
    .cover-title { font-size: 30pt; color: #f4d399; line-height: 1.2; margin-bottom: 12px; }
    .cover-sub { font-size: 13pt; color: #e2d8ca; margin-bottom: 24px; }
    .cover-author { font-size: 15pt; color: #d4a574; border-top: 1px solid rgba(212,165,116,0.5); display: inline-block; padding-top: 12px; }

    .toc-page, .poem-page, .ded-page { background: ${bt.bg}; color: ${bt.ink}; padding: 20mm 18mm; display: flex; flex-direction: column; }
    .ded-page { justify-content: center; align-items: center; text-align: center; }
    .ded-text { font-size: 15pt; font-style: italic; color: ${bt.heading}; max-width: 120mm; line-height: 2; }
    .toc-h { font-size: 22pt; color: ${bt.heading}; text-align: center; margin-bottom: 18px; border-bottom: 2px solid ${bt.accent}; padding-bottom: 10px; }
    .toc-table { width: 100%; border-collapse: collapse; font-size: 11pt; }
    .toc-table td { padding: 7px 6px; border-bottom: 1px dashed ${bt.accent}55; }
    .toc-num { width: 38px; color: ${bt.accent}; font-weight: 700; }
    .toc-cat { color: ${bt.muted}; font-size: 9.5pt; text-align: right; padding-right: 14px; }
    .toc-pg { width: 40px; text-align: right; font-weight: 700; color: ${bt.heading}; }

    .pg-head { display: flex; justify-content: space-between; font-size: 9pt; color: ${bt.muted}; border-bottom: 1px solid ${bt.accent}66; padding-bottom: 6px; margin-bottom: 14mm; }
    .poem-num { font-size: 9.5pt; color: ${bt.accent}; letter-spacing: 0.14em; text-align: center; margin-bottom: 6px; }
    .poem-h { font-size: 22pt; color: ${bt.heading}; text-align: center; margin-bottom: 8px; }
    .poem-sub { text-align: center; color: ${bt.muted}; font-size: 10.5pt; margin-bottom: 12mm; font-style: italic; }
    .poem-body { white-space: pre-wrap; font-size: ${fontSize}; line-height: 1.95; color: ${bt.ink}; text-align: ${align}; flex: 1; }
    .pg-foot { text-align: center; font-size: 9pt; color: ${bt.muted}; border-top: 1px solid ${bt.accent}55; padding-top: 8px; margin-top: 10mm; }

    .back-page { background: ${bt.coverBg}; color: #f5efe6; display: flex; flex-direction: column; justify-content: center; align-items: center; padding: 26mm 22mm; text-align: center; page-break-after: auto; }
    .back-bio { position: relative; z-index: 3; max-width: 140mm; font-size: 12.5pt; line-height: 1.9; color: #ede5d8; margin-bottom: 24px; }
    .back-meta { position: relative; z-index: 3; color: #d4a574; font-size: 10.5pt; }
    @media print { body { background: none; } }
  </style>
</head>
<body>
  <section class="book-page cover-page">
    ${frontImg ? `<img class="cover-bg" src="${escapeHtml(frontImg)}" alt="Front Cover" />` : ''}
    <div class="cover-grad"></div>
    <div class="cover-border"></div>
    <div class="cover-content">
      <div class="cover-eyebrow">✦ काव्य संग्रह ✦</div>
      <h1 class="cover-title">${escapeHtml(bookTitle)}</h1>
      <p class="cover-sub">${escapeHtml(bookSub)}</p>
      <div class="cover-author">अवधेश उत्तराखंडी</div>
    </div>
  </section>

  ${dedication ? `
  <section class="book-page ded-page">
    <div class="cover-eyebrow" style="color:${bt.accent};margin-bottom:14px;">✦ समर्पण ✦</div>
    <p class="ded-text">${escapeHtml(dedication)}</p>
  </section>` : ''}

  ${includeIdx ? `
  <section class="book-page toc-page">
    <h2 class="toc-h">अनुक्रमणिका · Index</h2>
    <table class="toc-table"><tbody>${tocRows}</tbody></table>
  </section>` : ''}

  ${poemPages}

  <section class="book-page back-page">
    ${backImg ? `<img class="cover-bg" src="${escapeHtml(backImg)}" alt="Back Cover" />` : ''}
    <div class="cover-grad"></div>
    <div class="cover-border"></div>
    <div class="cover-content">
      <div class="cover-eyebrow">लेखक परिचय · ABOUT THE AUTHOR</div>
      <p class="back-bio">${escapeHtml(backBio)}</p>
      <div class="back-meta">awadheshuttrakhandi.github.io/awadhesh-uttrakhandi/ · @Awadheshuttrakhandi<br>© 2026 अवधेश उत्तराखंडी · All Rights Reserved</div>
    </div>
  </section>
  <script>window.onload = function () { setTimeout(function () { window.print(); }, 500); };</script>
</body>
</html>`;

        const win = window.open('', '_blank');
        if (!win) {
          showToast('Please allow pop-ups to generate the PDF book.', true);
          return;
        }
        win.document.open();
        win.document.write(html);
        win.document.close();
        closeModal('book-modal');
      });
    }
  }

  // ── STUDIO GREETING, THEME, GOAL & LIVE SITE SETTINGS ──
  function updateGreetingAndGoal() {
    const greetEl = document.getElementById('studio-greeting');
    if (greetEl) {
      const hr = new Date().getHours();
      const greet = hr < 12 ? 'सुप्रभात' : hr < 17 ? 'शुभ अपराह्न' : 'शुभ संध्या';
      greetEl.textContent = `${greet}, अवधेश जी`;
    }

    const goal = Number(state.settings?.monthly_goal || 10);
    const now = new Date();
    const thisMonthCount = state.poems.filter((p) => {
      const d = new Date(p.created_at);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }).length;
    const pct = Math.min(100, Math.round((thisMonthCount / Math.max(1, goal)) * 100));
    const goalText = document.getElementById('goal-progress-text');
    const goalBar = document.getElementById('goal-progress-bar');
    if (goalText) goalText.textContent = `${thisMonthCount} / ${goal} poems (${pct}%)`;
    if (goalBar) goalBar.style.width = `${pct}%`;
  }

  function applyAdminTheme(theme) {
    document.body.setAttribute('data-theme', theme || 'royal-gold');
    const sel = document.getElementById('admin-theme-select');
    if (sel) sel.value = theme || 'royal-gold';
  }

  function populateSiteSettings() {
    updateGreetingAndGoal();
    const s = state.settings || {};
    applyAdminTheme(s.admin_theme || 'royal-gold');

    const ann = document.getElementById('set-announcement');
    const amb = document.getElementById('set-ambient');
    const pod = document.getElementById('set-poem-day');
    const goalInp = document.getElementById('set-monthly-goal');
    const allowSubs = document.getElementById('set-allow-subs');
    const upiInp = document.getElementById('set-support-upi');
    const evTitleInp = document.getElementById('set-event-title');
    const evDateInp = document.getElementById('set-event-date');
    const whInp = document.getElementById('set-webhook-url');

    if (ann) ann.value = s.announcement || '';
    if (amb) amb.value = s.ambient_effect || 'fireflies';
    if (goalInp) goalInp.value = s.monthly_goal || 10;
    if (allowSubs) allowSubs.checked = s.allow_submissions !== false;
    if (upiInp) upiInp.value = s.support_upi || '';
    if (evTitleInp) evTitleInp.value = s.event_title || '';
    if (evDateInp) evDateInp.value = s.event_date || '';
    if (whInp) whInp.value = s.webhook_url || '';

    if (pod) {
      const published = state.poems.filter((p) => p.status === 'published');
      pod.innerHTML = '<option value="auto">Auto Select Daily</option>' +
        published.map((p) => `<option value="sb_${escapeHtml(p.id)}">${escapeHtml(p.title)}</option>`).join('');
      pod.value = s.poem_of_day || 'auto';
    }
  }

  function bindSettingsEvents() {
    const themeSel = document.getElementById('admin-theme-select');
    if (themeSel) {
      themeSel.addEventListener('change', async () => {
        const nextTheme = themeSel.value;
        applyAdminTheme(nextTheme);
        if (state.client && state.user) {
          await state.client.from('site_settings').upsert({ id: 'main', admin_theme: nextTheme });
          showToast('Studio theme updated!');
        }
      });
    }

    const settingsForm = document.getElementById('site-settings-form');
    if (settingsForm) {
      settingsForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!state.client) return;
        const payload = {
          id: 'main',
          announcement: document.getElementById('set-announcement')?.value.trim() || '',
          ambient_effect: document.getElementById('set-ambient')?.value || 'fireflies',
          poem_of_day: document.getElementById('set-poem-day')?.value || 'auto',
          monthly_goal: Number(document.getElementById('set-monthly-goal')?.value || 10),
          allow_submissions: Boolean(document.getElementById('set-allow-subs')?.checked),
          admin_theme: document.getElementById('admin-theme-select')?.value || 'royal-gold',
          support_upi: document.getElementById('set-support-upi')?.value.trim() || '',
          event_title: document.getElementById('set-event-title')?.value.trim() || '',
          event_date: document.getElementById('set-event-date')?.value || '',
          webhook_url: document.getElementById('set-webhook-url')?.value.trim() || ''
        };
        const { error } = await state.client.from('site_settings').upsert(payload);
        if (error) return showToast(error.message, true);
        state.settings = payload;
        updateGreetingAndGoal();
        showToast('Live website settings saved!');
      });
    }
  }

  // ── UTTARAKHAND & AWADHESH STICKER STUDIO (PART-BY-PART) ──
  function initStickerStudio() {
    const canvas = document.getElementById('sticker-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let layers = [];
    let selectedId = null;
    let dragging = false;
    let dragOffX = 0;
    let dragOffY = 0;

    const PRESET_PARTS = {
      mountain: { label: '🏔️ Himalayas', kind: 'vector', shape: 'mountain', x: 256, y: 270, scale: 1.15, rot: 0, color: '#d4a574' },
      temple: { label: '🛕 Kedarnath', kind: 'vector', shape: 'temple', x: 256, y: 215, scale: 1, rot: 0, color: '#f4d399' },
      pine: { label: '🌲 Deodar Pine', kind: 'vector', shape: 'pine', x: 145, y: 300, scale: 0.9, rot: 0, color: '#5cb88a' },
      buransh: { label: '🌺 Buransh', kind: 'vector', shape: 'buransh', x: 375, y: 155, scale: 0.95, rot: 0, color: '#e84a5f' },
      diya: { label: '🪔 Golden Diya', kind: 'vector', shape: 'diya', x: 256, y: 355, scale: 0.9, rot: 0, color: '#f4a261' },
      quill: { label: '✒️ Poet Quill', kind: 'vector', shape: 'quill', x: 355, y: 265, scale: 1, rot: -18, color: '#f4d399' },
      moon: { label: '🌙 Moon', kind: 'vector', shape: 'moon', x: 145, y: 130, scale: 0.85, rot: -12, color: '#f4d399' },
      sun: { label: '☀️ Mountain Sun', kind: 'vector', shape: 'sun', x: 256, y: 145, scale: 1, rot: 0, color: '#f4a261' },
      ring: { label: '⭕ Gold Ring', kind: 'vector', shape: 'ring', x: 256, y: 256, scale: 1, rot: 0, color: '#d4a574' },
      badge_au: { label: 'अवधेश उत्तराखंडी', kind: 'text', text: 'अवधेश उत्तराखंडी', x: 256, y: 405, scale: 1, rot: 0, color: '#f4d399' },
      badge_pahar: { label: 'मेरा पहाड़ मेरा प्यार', kind: 'text', text: 'मेरा पहाड़ मेरा प्यार', x: 256, y: 445, scale: 0.78, rot: 0, color: '#ffffff' },
      badge_dev: { label: '✦ देवभूमि उत्तराखंड ✦', kind: 'text', text: '✦ देवभूमि उत्तराखंड ✦', x: 256, y: 92, scale: 0.82, rot: 0, color: '#d4a574' },
      badge_handle: { label: '@Awadheshuttrakhandi', kind: 'text', text: '@Awadheshuttrakhandi', x: 256, y: 472, scale: 0.68, rot: 0, color: '#d4a574' }
    };

    function drawVectorShape(c, layer) {
      c.fillStyle = layer.color;
      c.strokeStyle = layer.color;
      if (layer.shape === 'mountain') {
        c.beginPath();
        c.moveTo(-140, 55);
        c.lineTo(-65, -45);
        c.lineTo(-18, 12);
        c.lineTo(35, -75);
        c.lineTo(95, 8);
        c.lineTo(140, 55);
        c.closePath();
        c.globalAlpha = 0.88;
        c.fill();
        c.globalAlpha = 1;
        c.fillStyle = '#fff8ee';
        c.beginPath();
        c.moveTo(35, -75);
        c.lineTo(14, -40);
        c.lineTo(32, -48);
        c.lineTo(54, -40);
        c.closePath();
        c.fill();
      } else if (layer.shape === 'temple') {
        c.fillRect(-36, -15, 72, 55);
        c.beginPath();
        c.moveTo(-44, -15);
        c.lineTo(0, -78);
        c.lineTo(44, -15);
        c.closePath();
        c.fill();
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(0, -78);
        c.lineTo(0, -102);
        c.stroke();
        c.fillStyle = '#050810';
        c.fillRect(-10, 10, 20, 30);
      } else if (layer.shape === 'pine') {
        c.beginPath();
        c.moveTo(0, -70);
        c.lineTo(-34, -15);
        c.lineTo(-16, -15);
        c.lineTo(-44, 30);
        c.lineTo(44, 30);
        c.lineTo(16, -15);
        c.lineTo(34, -15);
        c.closePath();
        c.fill();
        c.fillStyle = '#7a4d22';
        c.fillRect(-7, 30, 14, 24);
      } else if (layer.shape === 'buransh') {
        for (let i = 0; i < 6; i++) {
          c.save();
          c.rotate((i * Math.PI) / 3);
          c.beginPath();
          c.ellipse(0, -24, 14, 24, 0, 0, Math.PI * 2);
          c.fill();
          c.restore();
        }
        c.fillStyle = '#f4d399';
        c.beginPath();
        c.arc(0, 0, 10, 0, Math.PI * 2);
        c.fill();
      } else if (layer.shape === 'diya') {
        c.beginPath();
        c.moveTo(-36, 0);
        c.quadraticCurveTo(0, 34, 36, 0);
        c.closePath();
        c.fill();
        c.fillStyle = '#ffe299';
        c.beginPath();
        c.moveTo(0, -38);
        c.quadraticCurveTo(14, -14, 0, -2);
        c.quadraticCurveTo(-14, -14, 0, -38);
        c.fill();
      } else if (layer.shape === 'quill') {
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(-25, 48);
        c.quadraticCurveTo(5, -10, 36, -54);
        c.stroke();
        c.beginPath();
        c.moveTo(-6, 12);
        c.quadraticCurveTo(-16, -24, 36, -54);
        c.quadraticCurveTo(32, -8, -6, 12);
        c.fill();
      } else if (layer.shape === 'moon') {
        c.beginPath();
        c.arc(0, 0, 34, 0, Math.PI * 2);
        c.fill();
        c.globalCompositeOperation = 'destination-out';
        c.beginPath();
        c.arc(14, -8, 28, 0, Math.PI * 2);
        c.fill();
        c.globalCompositeOperation = 'source-over';
      } else if (layer.shape === 'sun') {
        c.beginPath();
        c.arc(0, 0, 28, 0, Math.PI * 2);
        c.fill();
        c.lineWidth = 3;
        for (let i = 0; i < 12; i++) {
          c.save();
          c.rotate((i * Math.PI) / 6);
          c.beginPath();
          c.moveTo(0, -36);
          c.lineTo(0, -48);
          c.stroke();
          c.restore();
        }
      } else if (layer.shape === 'ring') {
        c.lineWidth = 6;
        c.beginPath();
        c.arc(0, 0, 224, 0, Math.PI * 2);
        c.stroke();
        c.lineWidth = 2;
        c.beginPath();
        c.arc(0, 0, 210, 0, Math.PI * 2);
        c.stroke();
      }
    }

    function renderStickerCanvas(targetCanvas = canvas) {
      const tctx = targetCanvas.getContext('2d');
      const W = targetCanvas.width;
      const scaleFactor = W / 512;
      tctx.clearRect(0, 0, W, W);

      const bgMode = document.getElementById('stk-bg-mode')?.value || 'transparent';
      if (bgMode !== 'transparent') {
        tctx.save();
        tctx.beginPath();
        tctx.arc(W / 2, W / 2, W * 0.48, 0, Math.PI * 2);
        tctx.closePath();
        const grad = tctx.createRadialGradient(W / 2, W * 0.35, W * 0.05, W / 2, W / 2, W * 0.5);
        if (bgMode === 'gold') {
          grad.addColorStop(0, '#f4d399');
          grad.addColorStop(1, '#8c5d30');
        } else if (bgMode === 'himalaya') {
          grad.addColorStop(0, '#0f3647');
          grad.addColorStop(1, '#041118');
        } else {
          grad.addColorStop(0, '#18141e');
          grad.addColorStop(1, '#05070c');
        }
        tctx.fillStyle = grad;
        tctx.fill();
        tctx.restore();
      }

      layers.forEach((layer) => {
        tctx.save();
        tctx.translate(layer.x * scaleFactor, layer.y * scaleFactor);
        tctx.rotate((layer.rot * Math.PI) / 180);
        tctx.scale(layer.scale * scaleFactor, layer.scale * scaleFactor);
        if (layer.kind === 'text') {
          tctx.fillStyle = layer.color;
          tctx.font = '700 32px "Noto Serif Devanagari", "Cormorant Garamond", serif';
          tctx.textAlign = 'center';
          tctx.textBaseline = 'middle';
          tctx.shadowColor = 'rgba(0,0,0,0.65)';
          tctx.shadowBlur = 8;
          tctx.fillText(layer.text, 0, 0);
        } else {
          drawVectorShape(tctx, layer);
        }
        tctx.restore();
      });
    }

    function syncInspectorAndLayers() {
      const listEl = document.getElementById('sticker-layers-list');
      const insp = document.getElementById('sticker-inspector');
      if (listEl) {
        listEl.innerHTML = layers.length === 0
          ? '<div style="font-size:0.82rem;color:var(--muted);">Click any part above to build your sticker!</div>'
          : layers.map((l) => `
            <div class="layer-item ${l.id === selectedId ? 'active' : ''}" data-lid="${l.id}">
              <span>${escapeHtml(l.label)}</span>
              <span style="color:var(--gold);font-size:0.75rem;">${Math.round(l.scale * 100)}%</span>
            </div>
          `).join('');
        listEl.querySelectorAll('.layer-item').forEach((el) => {
          el.addEventListener('click', () => {
            selectedId = el.dataset.lid;
            syncInspectorAndLayers();
          });
        });
      }
      const sel = layers.find((l) => l.id === selectedId);
      if (insp) {
        if (!sel) {
          insp.classList.add('hidden');
        } else {
          insp.classList.remove('hidden');
          document.getElementById('stk-x').value = sel.x;
          document.getElementById('stk-y').value = sel.y;
          document.getElementById('stk-scale').value = sel.scale;
          document.getElementById('stk-rot').value = sel.rot;
          document.getElementById('stk-color').value = sel.color;
        }
      }
      renderStickerCanvas();
    }

    function addLayer(tpl) {
      const item = { ...tpl, id: 'l_' + Math.random().toString(36).slice(2, 8) };
      layers.push(item);
      selectedId = item.id;
      syncInspectorAndLayers();
    }

    function loadUttarakhandCrestPreset() {
      layers = [];
      ['ring', 'moon', 'mountain', 'temple', 'pine', 'badge_dev', 'badge_au', 'badge_pahar'].forEach((k) => {
        if (PRESET_PARTS[k]) layers.push({ ...PRESET_PARTS[k], id: 'l_' + k + '_' + Math.random().toString(36).slice(2, 5) });
      });
      const bgSel = document.getElementById('stk-bg-mode');
      if (bgSel) bgSel.value = 'midnight';
      selectedId = layers[layers.length - 1]?.id || null;
      syncInspectorAndLayers();
    }

    document.querySelectorAll('#sticker-parts-palette [data-part]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tpl = PRESET_PARTS[btn.dataset.part];
        if (tpl) addLayer(tpl);
      });
    });

    document.getElementById('stk-add-text-btn')?.addEventListener('click', () => {
      const inp = document.getElementById('stk-custom-text');
      const txt = inp?.value.trim();
      if (!txt) return;
      addLayer({ label: txt, kind: 'text', text: txt, x: 256, y: 256, scale: 1, rot: 0, color: '#f4d399' });
      inp.value = '';
    });

    document.getElementById('stk-bg-mode')?.addEventListener('change', () => renderStickerCanvas());
    document.getElementById('stk-preset-uk')?.addEventListener('click', loadUttarakhandCrestPreset);
    document.getElementById('stk-clear')?.addEventListener('click', () => {
      layers = [];
      selectedId = null;
      syncInspectorAndLayers();
    });

    ['stk-x', 'stk-y', 'stk-scale', 'stk-rot', 'stk-color'].forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('input', () => {
        const sel = layers.find((l) => l.id === selectedId);
        if (!sel) return;
        if (id === 'stk-x') sel.x = Number(el.value);
        if (id === 'stk-y') sel.y = Number(el.value);
        if (id === 'stk-scale') sel.scale = Number(el.value);
        if (id === 'stk-rot') sel.rot = Number(el.value);
        if (id === 'stk-color') sel.color = el.value;
        renderStickerCanvas();
      });
    });

    document.getElementById('stk-layer-up')?.addEventListener('click', () => {
      const idx = layers.findIndex((l) => l.id === selectedId);
      if (idx >= 0 && idx < layers.length - 1) {
        [layers[idx], layers[idx + 1]] = [layers[idx + 1], layers[idx]];
        syncInspectorAndLayers();
      }
    });
    document.getElementById('stk-layer-del')?.addEventListener('click', () => {
      layers = layers.filter((l) => l.id !== selectedId);
      selectedId = layers[layers.length - 1]?.id || null;
      syncInspectorAndLayers();
    });

    // Drag layers directly on canvas
    canvas.addEventListener('mousedown', (e) => {
      const rect = canvas.getBoundingClientRect();
      const cx = ((e.clientX - rect.left) / rect.width) * 512;
      const cy = ((e.clientY - rect.top) / rect.height) * 512;
      const hit = [...layers].reverse().find((l) => Math.hypot(l.x - cx, l.y - cy) < 75);
      if (hit) {
        selectedId = hit.id;
        dragging = true;
        dragOffX = hit.x - cx;
        dragOffY = hit.y - cy;
        syncInspectorAndLayers();
      }
    });
    window.addEventListener('mousemove', (e) => {
      if (!dragging) return;
      const sel = layers.find((l) => l.id === selectedId);
      if (!sel) return;
      const rect = canvas.getBoundingClientRect();
      sel.x = Math.max(20, Math.min(492, ((e.clientX - rect.left) / rect.width) * 512 + dragOffX));
      sel.y = Math.max(20, Math.min(492, ((e.clientY - rect.top) / rect.height) * 512 + dragOffY));
      syncInspectorAndLayers();
    });
    window.addEventListener('mouseup', () => { dragging = false; });

    function downloadSticker(size) {
      const off = document.createElement('canvas');
      off.width = size;
      off.height = size;
      renderStickerCanvas(off);
      const a = document.createElement('a');
      a.download = `awadhesh-uttrakhandi-sticker-${size}.png`;
      a.href = off.toDataURL('image/png');
      a.click();
      showToast(`Sticker PNG (${size}×${size}) downloaded!`);
    }
    document.getElementById('stk-dl-512')?.addEventListener('click', () => downloadSticker(512));
    document.getElementById('stk-dl-1080')?.addEventListener('click', () => downloadSticker(1080));

    // Optional Gemini AI Quote & Sticker Assist
    document.getElementById('stk-gemini-btn')?.addEventListener('click', async () => {
      const key = document.getElementById('stk-gemini-key')?.value.trim();
      const prompt = document.getElementById('stk-gemini-prompt')?.value.trim() || 'उत्तराखंड की पहाड़ियों पर 4 शब्द की सुंदर शायरी';
      if (!key) {
        addLayer({ label: '✨ देवभूमि की वादी', kind: 'text', text: '✨ देवभूमि की वादी', x: 256, y: 170, scale: 0.9, rot: 0, color: '#f4d399' });
        showToast('Added default Uttarakhand line (enter Gemini API key for custom AI lines).');
        return;
      }
      try {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(key)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: `Write a short poetic Hindi sticker slogan (max 5 words) about: ${prompt}. Reply with ONLY the Hindi text.` }] }]
          })
        });
        const json = await res.json();
        const aiText = json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (aiText) {
          addLayer({ label: aiText, kind: 'text', text: aiText, x: 256, y: 165, scale: 0.85, rot: 0, color: '#ffe2ad' });
          showToast('Gemini AI sticker line added!');
        } else {
          showToast('Gemini API returned empty response.', true);
        }
      } catch {
        showToast('Gemini API request failed.', true);
      }
    });

    loadUttarakhandCrestPreset();
  }

  // ── EXTRA STUDIO TOOLS (SITEMAP, BULK IMPORT, CAROUSEL, YT THUMBNAIL) ──
  function initExtraStudioTools() {
    document.getElementById('export-sitemap-btn')?.addEventListener('click', () => {
      const baseUrl = 'https://awadheshuttrakhandi.github.io/awadhesh-uttrakhandi/';
      const urls = [baseUrl, `${baseUrl}youtube.html`];
      state.poems.filter((p) => p.status === 'published').forEach((p) => {
        urls.push(`${baseUrl}?poem=sb_${p.id}`);
      });
      const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${escapeHtml(u)}</loc></url>`).join('\n')}\n</urlset>`;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([xml], { type: 'application/xml' }));
      a.download = 'sitemap.xml';
      a.click();
      showToast('sitemap.xml downloaded!');
    });

    document.getElementById('bulk-import-input')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file || !state.client) return;
      const text = await file.text();
      let items = [];
      try {
        const parsed = JSON.parse(text);
        const arr = Array.isArray(parsed) ? parsed : (parsed.poems || []);
        items = arr.map((p) => ({
          title: p.title || 'Untitled',
          content: p.content || p.text || '',
          description: p.description || '',
          category: ['प्रेम', 'पहाड़', 'भक्ति', 'देश', 'यादें', 'जीवन'].includes(p.category) ? p.category : 'जीवन',
          status: 'draft',
          is_featured: false
        })).filter((p) => p.content);
      } catch {
        items = text.split(/\n---\n/).map((block, idx) => {
          const lines = block.trim().split('\n');
          return { title: lines[0] || `Imported Poem ${idx + 1}`, content: lines.slice(1).join('\n') || lines[0], category: 'जीवन', status: 'draft', is_featured: false };
        }).filter((p) => p.content);
      }
      if (items.length === 0) return showToast('No valid poems found in file.', true);
      const { error } = await state.client.from('poems').insert(items);
      if (error) return showToast(error.message, true);
      showToast(`Imported ${items.length} poems as drafts!`);
      e.target.value = '';
      await loadAllContent();
    });

    document.getElementById('ig-download-carousel')?.addEventListener('click', () => {
      if (!activeIgPoem) return;
      const lines = (activeIgPoem.content || '').split('\n').filter((l) => l.trim());
      const chunkSize = Math.max(2, Math.ceil(lines.length / 4));
      for (let s = 0; s < lines.length; s += chunkSize) {
        const slidePoem = { ...activeIgPoem, content: lines.slice(s, s + chunkSize).join('\n') };
        renderInstagramCard(slidePoem);
        const canvas = document.getElementById('ig-canvas');
        const link = document.createElement('a');
        link.download = `${(activeIgPoem.title || 'poem').replace(/[^\w\u0900-\u097F-]+/g, '-')}-slide-${Math.floor(s / chunkSize) + 1}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
      }
      renderInstagramCard(activeIgPoem);
      showToast('Carousel slides downloaded!');
    });

    document.getElementById('ig-download-yt-thumb')?.addEventListener('click', () => {
      if (!activeIgPoem) return;
      const ytCanvas = document.createElement('canvas');
      ytCanvas.width = 1280;
      ytCanvas.height = 720;
      const yctx = ytCanvas.getContext('2d');
      const grad = yctx.createLinearGradient(0, 0, 1280, 720);
      grad.addColorStop(0, '#04121b');
      grad.addColorStop(1, '#120c14');
      yctx.fillStyle = grad;
      yctx.fillRect(0, 0, 1280, 720);
      yctx.strokeStyle = '#d4a574';
      yctx.lineWidth = 6;
      yctx.strokeRect(28, 28, 1224, 664);
      yctx.textAlign = 'center';
      yctx.fillStyle = '#d4a574';
      yctx.font = '600 32px "Noto Serif Devanagari", serif';
      yctx.fillText(`✦  ${activeIgPoem.category || 'काव्य पाठ'}  ✦`, 640, 150);
      yctx.fillStyle = '#f4d399';
      yctx.font = '700 84px "Noto Serif Devanagari", serif';
      yctx.fillText(activeIgPoem.title.slice(0, 26), 640, 340);
      yctx.fillStyle = '#f5efe6';
      yctx.font = '400 38px "Noto Serif Devanagari", serif';
      yctx.fillText((activeIgPoem.content || '').split('\n')[0].slice(0, 44), 640, 450);
      yctx.fillStyle = '#d4a574';
      yctx.font = '600 30px Inter, sans-serif';
      yctx.fillText('अवधेश उत्तराखंडी · @Awadheshuttrakhandi', 640, 610);

      const link = document.createElement('a');
      link.download = `${(activeIgPoem.title || 'poem').replace(/[^\w\u0900-\u097F-]+/g, '-')}-youtube-thumb.png`;
      link.href = ytCanvas.toDataURL('image/png');
      link.click();
      showToast('YouTube Thumbnail (1280×720) downloaded!');
    });
  }

  async function triggerAutoPostWebhook(poem) {
    const webhookUrl = (state.settings && state.settings.webhook_url) || '';
    if (!webhookUrl) {
      showToast('Set your Make.com / Zapier Webhook URL in Site Settings first.', true);
      return;
    }
    const baseUrl = 'https://awadheshuttrakhandi.github.io/awadhesh-uttrakhandi/';
    const poemUrl = `${baseUrl}?poem=sb_${poem.id}`;
    const preview = (poem.content || '').split('\n').slice(0, 4).join('\n');
    const hashtags = '#AwadheshUttrakhandi #HindiPoetry #HindiKavita #Uttarakhand #PahadiPoetry #Shayari #HindiLiterature';
    const payload = {
      id: poem.id,
      title: poem.title,
      alt_text: `Awadhesh Uttrakhandi - ${poem.title}`,
      category: poem.category,
      description: poem.description || preview,
      content: poem.content,
      image_url: poem.image_url || `${baseUrl}assets/images/logo.png`,
      poem_url: poemUrl,
      hashtags,
      caption: `${poem.title}\n\n${preview}\n\n— अवधेश उत्तराखंडी (@Awadheshuttrakhandi)\nपूरी कविता पढ़ें: ${poemUrl}\n\n${hashtags}`
    };

    try {
      const res = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      showToast('🚀 Sent to Auto-Post Webhook (IG / FB / Pinterest)!');
    } catch (err) {
      showToast(`Webhook failed: ${err.message}`, true);
    }
  }

  async function init() {
    bindEvents();
    bindInstagramEvents();
    bindWriterHelpers();
    bindBookExportEvents();
    bindSettingsEvents();
    initStickerStudio();
    initExtraStudioTools();
    updateGreetingAndGoal();

    if (!window.SUPABASE_CONFIG || !window.SUPABASE_CONFIG.isConfigured()) {
      els.configWarning.classList.remove('hidden');
      showAuthView(null);
      return;
    }

    state.client = window.SUPABASE_CONFIG.getClient();
    if (!state.client) {
      els.configWarning.classList.remove('hidden');
      showAuthView(null);
      return;
    }

    const { data } = await state.client.auth.getSession();
    showAuthView(data?.session?.user || null);

    state.client.auth.onAuthStateChange((_event, session) => {
      showAuthView(session?.user || null);
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
