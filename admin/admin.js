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
    poemSearch: document.getElementById('poem-search'),
    poemCatFilter: document.getElementById('poem-cat-filter'),
    poemStatusFilter: document.getElementById('poem-status-filter'),
    storySearch: document.getElementById('story-search'),
    storyStatusFilter: document.getElementById('story-status-filter'),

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

  function showAuthView(user) {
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
      const [poemsRes, storiesRes] = await Promise.all([
        state.client.from('poems').select('*').order('created_at', { ascending: false }),
        state.client.from('stories').select('*').order('created_at', { ascending: false })
      ]);

      if (poemsRes.error) throw poemsRes.error;
      if (storiesRes.error) throw storiesRes.error;

      state.poems = poemsRes.data || [];
      state.stories = storiesRes.data || [];

      updateStats();
      renderPoems();
      renderStories();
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
            <button class="btn btn-ghost btn-sm" data-action="preview-story" data-id="${escapeHtml(s.id)}">Preview</button>
            <button class="btn btn-danger btn-sm" data-action="delete-story" data-id="${escapeHtml(s.id)}">Delete</button>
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

    // Filters
    els.poemSearch.addEventListener('input', renderPoems);
    els.poemCatFilter.addEventListener('change', renderPoems);
    els.poemStatusFilter.addEventListener('change', renderPoems);
    els.storySearch.addEventListener('input', renderStories);
    els.storyStatusFilter.addEventListener('change', renderStories);

    // Delegated card actions
    els.poemsList.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const poem = state.poems.find((p) => p.id === btn.dataset.id);
      if (!poem) return;

      if (btn.dataset.action === 'edit-poem') openPoemEditor(poem);
      if (btn.dataset.action === 'preview-poem') {
        openPreview({
          badge: `${poem.category} · ${poem.status}`,
          title: poem.title,
          description: poem.description,
          content: poem.content,
          imageUrl: poem.image_url
        });
      }
      if (btn.dataset.action === 'delete-poem') {
        state.pendingDelete = { type: 'poems', id: poem.id, title: poem.title };
        els.deleteMessage.textContent = `Delete poem "${poem.title}" permanently?`;
        openModal('delete-modal');
      }
    });

    els.storiesList.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const story = state.stories.find((s) => s.id === btn.dataset.id);
      if (!story) return;

      if (btn.dataset.action === 'edit-story') openStoryEditor(story);
      if (btn.dataset.action === 'preview-story') {
        openPreview({
          badge: `Story · ${story.status}`,
          title: story.title,
          description: story.description,
          content: story.content,
          imageUrl: story.image_url
        });
      }
      if (btn.dataset.action === 'delete-story') {
        state.pendingDelete = { type: 'stories', id: story.id, title: story.title };
        els.deleteMessage.textContent = `Delete story "${story.title}" permanently?`;
        openModal('delete-modal');
      }
    });

    els.confirmDeleteBtn.addEventListener('click', executeDelete);

    // Word-like Editor Toolbar & Live Stats
    function updateEditorStats(textarea) {
      const statsEl = document.getElementById('poem-stats');
      if (!statsEl || !textarea) return;
      const text = textarea.value.trim();
      const words = text ? text.split(/\s+/).length : 0;
      const lines = textarea.value ? textarea.value.split('\n').length : 0;
      statsEl.textContent = `${words} words · ${lines} lines`;
    }

    if (els.poemContent) {
      els.poemContent.addEventListener('input', () => updateEditorStats(els.poemContent));
    }

    document.querySelectorAll('.word-toolbar').forEach((toolbar) => {
      const targetId = toolbar.dataset.target;
      const textarea = document.getElementById(targetId);
      if (!textarea) return;

      const langSelect = toolbar.querySelector('.tb-lang');
      if (langSelect) {
        langSelect.addEventListener('change', () => {
          textarea.classList.remove('lang-en', 'lang-auto');
          if (langSelect.value === 'en') textarea.classList.add('lang-en');
          if (langSelect.value === 'auto') textarea.classList.add('lang-auto');
          textarea.focus();
        });
      }

      toolbar.addEventListener('click', (e) => {
        const btn = e.target.closest('.tb-btn');
        if (!btn) return;

        if (btn.dataset.size) {
          const current = parseFloat(getComputedStyle(textarea).fontSize) || 16;
          const next = btn.dataset.size === 'up' ? Math.min(current + 2, 26) : Math.max(current - 2, 13);
          textarea.style.fontSize = `${next}px`;
          return;
        }

        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const selected = textarea.value.slice(start, end);
        let replacement = '';

        if (btn.dataset.insert !== undefined) {
          replacement = btn.dataset.insert;
        } else if (btn.dataset.cmd === 'bold') {
          replacement = `**${selected || 'text'}**`;
        } else if (btn.dataset.cmd === 'italic') {
          replacement = `*${selected || 'text'}*`;
        } else if (btn.dataset.cmd === 'quote') {
          replacement = `“${selected || 'text'}”`;
        }

        textarea.setRangeText(replacement, start, end, 'end');
        textarea.focus();
        updateEditorStats(textarea);
      });
    });
  }

  async function init() {
    bindEvents();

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
