/* Load only Blogger posts labeled as poems or stories and render them with the site's existing cards. */
(() => {
  'use strict';

  const FEED_URL = 'https://jkrmdiaries.blogspot.com/feeds/posts/default';
  const PAGE_SIZE = 150;
  const POEM_LABELS = /^(poem|poems|poetry|kavita|kavitaa|कविता|काव्य)$/i;
  const STORY_LABELS = /^(story|stories|short story|kahani|kahaani|katha|कहानी|कथा|कहानीयाँ|कहानियां)$/i;
  const FALLBACK_IMAGE = '';

  const getText = (html) => {
    const doc = new DOMParser().parseFromString(html || '', 'text/html');
    return (doc.body.textContent || '').replace(/\r/g, '').replace(/[ \t]+\n/g, '\n').trim();
  };

  const safeHttpUrl = (value) => {
    try {
      const url = new URL(value);
      return /^https?:$/.test(url.protocol) ? url.href : '';
    } catch (_) {
      return '';
    }
  };

  function loadJsonp(startIndex) {
    return new Promise((resolve, reject) => {
      const callbackName = `bloggerFeedCallback${Date.now()}${Math.random().toString(36).slice(2)}`;
      const script = document.createElement('script');
      const cleanup = () => {
        clearTimeout(timeout);
        script.remove();
        delete window[callbackName];
      };
      const timeout = setTimeout(() => {
        cleanup();
        reject(new Error('Blogger feed request timed out'));
      }, 15000);

      window[callbackName] = (data) => {
        cleanup();
        resolve(data);
      };
      const params = new URLSearchParams({
        'alt': 'json-in-script',
        'callback': callbackName,
        'max-results': String(PAGE_SIZE),
        'start-index': String(startIndex)
      });
      script.onerror = () => {
        cleanup();
        reject(new Error('Could not load Blogger public feed'));
      };
      script.src = `${FEED_URL}?${params.toString()}`;
      document.head.appendChild(script);
    });
  }

  async function getAllEntries() {
    const entries = [];
    for (let startIndex = 1; ; startIndex += PAGE_SIZE) {
      const data = await loadJsonp(startIndex);
      const page = data && data.feed && Array.isArray(data.feed.entry) ? data.feed.entry : [];
      entries.push(...page);
      if (page.length < PAGE_SIZE) return entries;
    }
  }

  function entryUrl(entry) {
    const alternate = (entry.link || []).find((link) => link.rel === 'alternate' && link.type === 'text/html');
    return safeHttpUrl(alternate && alternate.href);
  }

  function entryImage(entry) {
    const thumbnail = entry.media$thumbnail && entry.media$thumbnail.url;
    if (thumbnail) return safeHttpUrl(thumbnail.replace(/\/s\d+(?:-c)?\//, '/s640/'));
    const markup = entry.content && entry.content.$t || entry.summary && entry.summary.$t || '';
    const image = new DOMParser().parseFromString(markup, 'text/html').querySelector('img[src]');
    return safeHttpUrl(image && image.getAttribute('src')) || FALLBACK_IMAGE;
  }

  function categoryFor(entry) {
    const labels = (entry.category || []).map((category) => (category.term || '').trim());
    if (labels.some((label) => POEM_LABELS.test(label))) return 'poem';
    if (labels.some((label) => STORY_LABELS.test(label))) return 'story';
    return '';
  }

  function makeTag(label) {
    const tag = document.createElement('span');
    tag.className = 'ptag';
    tag.textContent = label;
    return tag;
  }

  function makePoemCard(entry, index) {
    const title = getText(entry.title && entry.title.$t) || 'Untitled poem';
    const content = getText(entry.content && entry.content.$t || entry.summary && entry.summary.$t || '');
    const labels = (entry.category || []).map((category) => (category.term || '').trim()).filter(Boolean);
    const url = entryUrl(entry);
    if (!url) return null;

    const card = document.createElement('a');
    card.className = 'poem-card blogger-poem-card';
    card.href = url;
    card.target = '_blank';
    card.rel = 'noopener noreferrer';
    card.dataset.cat = 'all';
    card.setAttribute('aria-label', `${title} — Blogger पर पढ़ें`);

    const imageWrap = document.createElement('div');
    imageWrap.className = 'pc-img-wrap';
    const imageUrl = entryImage(entry);
    if (imageUrl) {
      const image = document.createElement('img');
      image.className = 'pc-img';
      image.src = imageUrl;
      image.alt = title;
      image.loading = 'lazy';
      image.onerror = () => image.replaceWith(makePlaceholder());
      imageWrap.appendChild(image);
    } else {
      imageWrap.appendChild(makePlaceholder());
    }
    const number = document.createElement('div');
    number.className = 'pc-num';
    number.textContent = String(index).padStart(2, '0');
    imageWrap.appendChild(number);
    const tags = document.createElement('div');
    tags.className = 'pc-tags';
    (labels.length ? labels.slice(0, 2) : ['कविता']).forEach((label) => tags.appendChild(makeTag(label)));
    imageWrap.appendChild(tags);

    const body = document.createElement('div');
    body.className = 'pc-body';
    const heading = document.createElement('div');
    heading.className = 'pc-title';
    heading.textContent = title;
    const excerpt = document.createElement('div');
    excerpt.className = 'pc-exc';
    excerpt.textContent = content.split('\n').filter(Boolean).slice(0, 3).join('\n') || 'कविता पढ़ने के लिए खोलें।';
    body.append(heading, excerpt);

    const footer = document.createElement('div');
    footer.className = 'pc-foot';
    const date = document.createElement('span');
    date.textContent = entry.published && entry.published.$t
      ? new Intl.DateTimeFormat('hi-IN', { dateStyle: 'medium' }).format(new Date(entry.published.$t))
      : 'Blogger';
    const read = document.createElement('span');
    read.className = 'pc-rd';
    read.textContent = 'पूरी कविता पढ़ें ↗';
    footer.append(date, read);
    card.append(imageWrap, body, footer);
    return card;
  }

  function makePlaceholder() {
    const placeholder = document.createElement('div');
    placeholder.className = 'pc-ph';
    placeholder.textContent = '✍️';
    return placeholder;
  }

  function makeStoryCard(entry) {
    const title = getText(entry.title && entry.title.$t) || 'Untitled story';
    const content = getText(entry.content && entry.content.$t || entry.summary && entry.summary.$t || '');
    const labels = (entry.category || []).map((category) => (category.term || '').trim()).filter(Boolean);
    const url = entryUrl(entry);
    if (!url) return null;

    const card = document.createElement('article');
    card.className = 'story-card blogger-story-card';
    const imageUrl = entryImage(entry);
    if (imageUrl) {
      const image = document.createElement('img');
      image.className = 'st-img';
      image.src = imageUrl;
      image.alt = title;
      image.loading = 'lazy';
      card.appendChild(image);
    }
    const info = document.createElement('div');
    info.className = 'st-info';
    const heading = document.createElement('h3');
    heading.className = 'st-title';
    heading.textContent = title;
    const tagRow = document.createElement('div');
    tagRow.className = 'st-tags';
    (labels.length ? labels.slice(0, 4) : ['कहानी']).forEach((label) => tagRow.appendChild(makeTag(label)));
    const excerpt = document.createElement('p');
    excerpt.className = 'st-exc';
    excerpt.textContent = content.split('\n').filter(Boolean).slice(0, 4).join('\n');
    const link = document.createElement('a');
    link.className = 'st-link';
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = 'पूरी कहानी पढ़ें ↗';
    info.append(heading, tagRow, excerpt, link);
    card.appendChild(info);
    return card;
  }

  async function renderBloggerPosts() {
    const poemGrid = document.getElementById('pgrid');
    const storiesSection = document.getElementById('stories');
    if (!poemGrid || !storiesSection) return;

    const entries = await getAllEntries();
    let poemCount = 0;
    entries.forEach((entry) => {
      const category = categoryFor(entry);
      if (category === 'poem') {
        const card = makePoemCard(entry, ++poemCount);
        if (card) poemGrid.appendChild(card);
      } else if (category === 'story') {
        const card = makeStoryCard(entry);
        if (card) storiesSection.appendChild(card);
      }
    });

    // Re-run the site's existing search/filter logic after asynchronously adding the cards.
    const search = document.getElementById('searchInp');
    if (search) search.dispatchEvent(new Event('input', { bubbles: true }));
  }

  renderBloggerPosts().catch((error) => {
    // Existing locally embedded poems and stories remain available if the public feed is unavailable.
    console.warn('Blogger poems and stories could not be loaded:', error);
  });
})();
