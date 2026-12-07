  (() => {
    const $ = id => document.getElementById(id);
    const dialog = $('repoManagerDialog');
    if (!dialog) return;

    let connected = false;
    let mode = 'mine';
    let mineRepos = [];
    let repoSuggestionCacheReady = false;
    let repoSuggestionLoadPromise = null;
    let searchRepos = [];
    let page = 1;
    let hasMore = false;
    let busy = false;

    const escapeHtml = value => String(value == null ? '' : value).replace(/[&<>"']/g, char => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);

    const safeGitHubUrl = value => {
      try {
        const url = new URL(value);
        return url.protocol === 'https:' && url.hostname === 'github.com' ? url.toString() : 'https://github.com/';
      } catch (_) {
        return 'https://github.com/';
      }
    };

    async function api(action, options = {}) {
      const url = new URL('/api/github', location.origin);
      url.searchParams.set('action', action);
      Object.entries(options.query || {}).forEach(([key, value]) => url.searchParams.set(key, String(value)));
      const response = await fetch(url.toString(), {
        method: options.method || 'GET',
        credentials: 'same-origin',
        headers: options.body ? { 'Content-Type': 'application/json', Accept: 'application/json' } : { Accept: 'application/json' },
        body: options.body ? JSON.stringify(options.body) : undefined,
        cache: 'no-store'
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || 'GitHub request failed (' + response.status + ').');
      return data;
    }

    function setStatus(message) {
      $('repoStatusLine').textContent = message || '';
    }

    function dateLabel(value) {
      const date = new Date(value);
      if (!value || Number.isNaN(date.getTime())) return 'Updated date unavailable';
      return 'Updated ' + date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
    }

    function repoCard(repo) {
      const visibility = repo.private ? 'Private' : 'Public';
      const owner = repo.owner && repo.owner.login ? repo.owner.login : '';
      const description = repo.description || 'No description provided.';
      return '<article class="repo-card">' +
        '<div class="repo-card-main">' +
          '<div class="repo-card-title-row">' +
            '<a class="repo-card-title" href="' + escapeHtml(safeGitHubUrl(repo.html_url)) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(repo.full_name || repo.name) + '</a>' +
            '<span class="repo-visibility ' + (repo.private ? 'private' : '') + '">' + visibility + '</span>' +
          '</div>' +
          '<p class="repo-card-description">' + escapeHtml(description) + '</p>' +
          '<div class="repo-card-meta">' +
            (owner ? '<span>@' + escapeHtml(owner) + '</span>' : '') +
            (repo.language ? '<span>' + escapeHtml(repo.language) + '</span>' : '') +
            '<span>★ ' + Number(repo.stargazers_count || 0).toLocaleString() + '</span>' +
            '<span>⑂ ' + Number(repo.forks_count || 0).toLocaleString() + '</span>' +
            '<span>' + escapeHtml(dateLabel(repo.updated_at)) + '</span>' +
          '</div>' +
        '</div>' +
        '<div class="repo-card-actions">' +
          '<button class="repo-copy-button" type="button" data-clone-url="' + escapeHtml(repo.clone_url || '') + '">Copy HTTPS clone URL</button>' +
        '</div>' +
      '</article>';
    }

    function renderRepos(repositories, emptyMessage) {
      const results = $('repoResults');
      if (!repositories || !repositories.length) {
        results.innerHTML = '<div class="repo-empty">' + escapeHtml(emptyMessage || 'No repositories found.') + '</div>';
      } else {
        results.innerHTML = repositories.map(repoCard).join('');
      }
      results.querySelectorAll('[data-clone-url]').forEach(button => {
        button.addEventListener('click', async () => {
          const cloneUrl = button.dataset.cloneUrl || '';
          if (!cloneUrl) return;
          try {
            await navigator.clipboard.writeText(cloneUrl);
            button.textContent = 'Copied!';
            setTimeout(() => { button.textContent = 'Copy HTTPS clone URL'; }, 1400);
          } catch (_) {
            setStatus('Clipboard access is unavailable in this browser.');
          }
        });
      });
    }

    function renderMine() {
      const query = $('repoSearchInput').value.trim().toLowerCase();
      const visibility = $('repoVisibilityFilter').value;
      const filtered = mineRepos.filter(repo => {
        const matchesQuery = !query || [repo.full_name, repo.description, repo.language].join(' ').toLowerCase().includes(query);
        const matchesVisibility = visibility === 'all' || (visibility === 'private' ? repo.private : !repo.private);
        return matchesQuery && matchesVisibility;
      });
      renderRepos(filtered, query ? 'No matches in the repositories loaded so far. Use Load more to continue.' : 'No repositories in this account yet. Create your first one.');
      $('repoLoadMore').hidden = !hasMore;
      $('repoSearchHint').textContent = 'Filtering your repositories. Load more to include older entries and collaborators’ repositories.';
      setStatus(mineRepos.length + ' repositories loaded' + (hasMore ? ' · more available' : ''));
    }

    async function loadRepos(reset = false) {
      if (busy) return;
      busy = true;
      $('repoLoadMore').disabled = true;
      $('repoLoadMore').textContent = 'Loading…';
      if (reset) {
        page = 1;
        mineRepos = [];
        renderRepos([], 'Loading your repositories…');
      }
      try {
        const result = await api('repos', { query: { page } });
        mineRepos = reset ? result.repositories || [] : mineRepos.concat(result.repositories || []);
        hasMore = !!result.has_more;
        repoSuggestionCacheReady = true;
        renderMine();
      } catch (error) {
        renderRepos([], error.message);
        setStatus(error.message);
      } finally {
        busy = false;
        $('repoLoadMore').disabled = false;
        $('repoLoadMore').textContent = 'Load more repositories';
      }
    }

    async function searchGitHub() {
      const query = $('repoSearchInput').value.trim();
      if (query.length < 2) {
        setStatus('Enter at least two characters to search GitHub.');
        renderRepos([], 'Type a repository name or description, then search.');
        return;
      }
      if (busy) return;
      busy = true;
      $('repoSearchSubmit').disabled = true;
      $('repoSearchSubmit').textContent = 'Searching…';
      renderRepos([], 'Searching GitHub…');
      try {
        const result = await api('search', { query: { q: query } });
        searchRepos = result.repositories || [];
        const visibility = $('repoVisibilityFilter').value;
        const visible = searchRepos.filter(repo => visibility === 'all' || (visibility === 'private' ? repo.private : !repo.private));
        renderRepos(visible, 'No matching repositories were found.');
        setStatus(Number(result.total_count || 0).toLocaleString() + ' GitHub search results · showing ' + visible.length);
        $('repoSearchHint').textContent = result.incomplete_results ? 'GitHub marked these results as incomplete.' : 'Search results include repositories you can access and public GitHub repositories.';
        $('repoLoadMore').hidden = true;
      } catch (error) {
        renderRepos([], error.message);
        setStatus(error.message);
      } finally {
        busy = false;
        $('repoSearchSubmit').disabled = false;
        $('repoSearchSubmit').textContent = 'Search';
      }
    }

    function setMode(nextMode) {
      mode = nextMode === 'search' ? 'search' : 'mine';
      document.querySelectorAll('[data-repo-mode]').forEach(button => {
        button.setAttribute('aria-pressed', String(button.dataset.repoMode === mode));
      });
      $('repoSearchInput').value = '';
      $('repoVisibilityFilter').value = 'all';
      $('repoVisibilityFilter').hidden = false;
      $('repoSearchSubmit').hidden = mode !== 'search';
      $('repoSearchHint').textContent = mode === 'mine'
        ? 'Filter your repositories. Load more to include older entries and collaborators’ repositories.'
        : 'Search by repository name or description. You can also use GitHub qualifiers such as user:octocat.';
      $('repoLoadMore').hidden = mode !== 'mine' || !hasMore;
      if (mode === 'mine') renderMine();
      else {
        renderRepos([], 'Search across GitHub by repository name or description.');
        setStatus('Enter a search term to begin.');
      }
    }

    function showCreatePane(show) {
      $('repoConnectedView').hidden = !!show;
      $('repoCreatePane').hidden = !show;
      if (show) {
        $('repoCreateStatus').textContent = '';
        $('repoCreateName').focus();
      }
    }

    async function loadStatus() {
      $('repoWorkspace').hidden = true;
      $('repoSetupNotice').hidden = true;
      $('repoAuthNotice').hidden = false;
      $('repoAccountName').textContent = 'Checking GitHub connection…';
      $('repoAccountDetail').textContent = 'Verifying your saved Nu-Tab session.';
      $('repoConnectButton').disabled = true;
      try {
        const result = await api('status');
        connected = !!result.connected;
        if (connected) {
          $('repoAccountName').textContent = result.user.name || result.user.login;
          $('repoAccountDetail').textContent = '@' + result.user.login + ' · Connected to GitHub';
          if (result.user.avatar_url) {
            $('repoAccountAvatar').src = result.user.avatar_url;
            $('repoAccountAvatar').hidden = false;
          }
          $('repoConnectButton').hidden = true;
          $('repoDisconnectButton').hidden = false;
          $('repoAuthNotice').hidden = false;
          $('repoWorkspace').hidden = false;
          showCreatePane(false);
          await loadRepos(true);
        } else {
          repoSuggestionCacheReady = true;
          $('repoAccountName').textContent = result.setup_required ? 'GitHub integration needs setup' : 'GitHub not connected';
          $('repoAccountDetail').textContent = result.setup_required ? 'Add the OAuth app settings to Cloudflare Pages first.' : 'Connect your account to browse and create repositories.';
          $('repoAccountAvatar').hidden = true;
          $('repoConnectButton').hidden = false;
          $('repoConnectButton').disabled = !!result.setup_required;
          $('repoDisconnectButton').hidden = true;
          $('repoSetupNotice').hidden = !result.setup_required;
          $('repoWorkspace').hidden = true;
          $('repoAuthNotice').hidden = false;
        }
      } catch (error) {
        connected = false;
        repoSuggestionCacheReady = false;
        $('repoAccountName').textContent = 'Could not connect to GitHub';
        $('repoAccountDetail').textContent = error.message;
        $('repoConnectButton').hidden = false;
        $('repoConnectButton').disabled = false;
      }
    }

    async function connectGitHub() {
      $('repoConnectButton').disabled = true;
      $('repoConnectButton').textContent = 'Opening GitHub…';
      try {
        const result = await api('connect');
        if (!result.authorize_url) throw new Error('GitHub did not return an authorization URL.');
        location.assign(result.authorize_url);
      } catch (error) {
        $('repoAccountDetail').textContent = error.message;
        $('repoConnectButton').disabled = false;
        $('repoConnectButton').textContent = 'Connect GitHub';
      }
    }

    async function disconnectGitHub() {
      if (!confirm('Disconnect GitHub from this Nu-Tab browser? This clears the saved session here.')) return;
      try {
        await api('disconnect', { method: 'POST', body: {} });
        connected = false;
        mineRepos = [];
        repoSuggestionCacheReady = false;
        $('repoAccountAvatar').hidden = true;
        $('repoWorkspace').hidden = true;
        $('repoAccountName').textContent = 'GitHub not connected';
        $('repoAccountDetail').textContent = 'The Nu-Tab session has been cleared.';
        $('repoConnectButton').hidden = false;
        $('repoConnectButton').disabled = false;
        $('repoDisconnectButton').hidden = true;
      } catch (error) {
        $('repoAccountDetail').textContent = error.message;
      }
    }

    async function createRepository(event) {
      event.preventDefault();
      if (busy) return;
      const name = $('repoCreateName').value.trim();
      const gitignore = $('repoCreateGitignore').value;
      const license = $('repoCreateLicense').value;
      const autoInit = $('repoCreateReadme').checked;
      if (!autoInit && (gitignore || license)) {
        $('repoCreateStatus').textContent = 'Enable README initialization to add a .gitignore or licence template.';
        return;
      }
      const payload = {
        name,
        description: $('repoCreateDescription').value.trim(),
        homepage: $('repoCreateHomepage').value.trim(),
        private: $('repoCreateVisibility').value === 'private',
        auto_init: autoInit,
        has_issues: $('repoCreateIssues').checked,
        gitignore_template: gitignore,
        license_template: license
      };
      busy = true;
      $('repoCreateSubmit').disabled = true;
      $('repoCreateSubmit').textContent = 'Creating…';
      $('repoCreateStatus').textContent = 'Creating repository in your GitHub account…';
      try {
        const result = await api('create', { method: 'POST', body: payload });
        const created = result.repository;
        $('repoCreateForm').reset();
        $('repoCreateVisibility').value = 'private';
        $('repoCreateReadme').checked = true;
        $('repoCreateIssues').checked = true;
        showCreatePane(false);
        setMode('mine');
        setStatus('Created ' + created.full_name + '. Refreshing your repository list…');
        busy = false;
        await loadRepos(true);
        $('repoStatusLine').innerHTML = 'Created successfully · <a href="' + escapeHtml(safeGitHubUrl(created.html_url)) + '" target="_blank" rel="noopener noreferrer">Open ' + escapeHtml(created.full_name) + ' on GitHub ↗</a>';
      } catch (error) {
        $('repoCreateStatus').textContent = error.message;
      } finally {
        busy = false;
        $('repoCreateSubmit').disabled = false;
        $('repoCreateSubmit').textContent = 'Create repository';
      }
    }

    const openRepoManager = async (focusSearch=false) => {
      if (!dialog.open) dialog.showModal();
      await loadStatus();
      if(focusSearch && !$('repoWorkspace').hidden) setTimeout(()=>$('repoSearchInput').focus(),80);
    };
    $('repoQuickOpen').addEventListener('click', async () => openRepoManager(true));

    // Suggest repositories directly from the dashboard search field without
    // changing the selected web search engine or hijacking ordinary searches.
    const topSearch = $('searchInput');
    const topSuggestions = $('repoTopSuggestions');
    let topSuggestionItems = [];
    const closeTopSuggestions = () => {
      topSuggestions.classList.remove('open');
      topSuggestions.innerHTML = '';
      topSuggestionItems = [];
    };
    async function ensureRepoSuggestionCache() {
      if (repoSuggestionCacheReady) return connected;
      if (repoSuggestionLoadPromise) return repoSuggestionLoadPromise;
      repoSuggestionLoadPromise = (async () => {
        try {
          const status = await api('status');
          connected = !!status.connected;
          if (!connected) {
            repoSuggestionCacheReady = true;
            return false;
          }
          const result = await api('repos', { query: { page: 1 } });
          mineRepos = result.repositories || [];
          hasMore = !!result.has_more;
          repoSuggestionCacheReady = true;
          return true;
        } catch (_) {
          // Keep normal web search usable if GitHub is temporarily unavailable.
          return false;
        } finally {
          repoSuggestionLoadPromise = null;
        }
      })();
      return repoSuggestionLoadPromise;
    }
    async function renderTopSuggestions(query) {
      const term = query.trim().toLowerCase();
      if (term.length < 2) { closeTopSuggestions(); return; }
      if (!repoSuggestionCacheReady) {
        const ready = await ensureRepoSuggestionCache();
        if (!ready || topSearch.value.trim().toLowerCase() !== term) { closeTopSuggestions(); return; }
      }
      if (!connected) { closeTopSuggestions(); return; }
      const matches = mineRepos
        .filter(repo => [repo.full_name, repo.name, repo.description].some(value => String(value || '').toLowerCase().includes(term)))
        .sort((a,b) => {
          const aName = String(a.full_name || a.name).toLowerCase();
          const bName = String(b.full_name || b.name).toLowerCase();
          return (aName.startsWith(term) ? 0 : 1) - (bName.startsWith(term) ? 0 : 1);
        })
        .slice(0,5);
      topSuggestionItems = matches;
      if (!matches.length) { closeTopSuggestions(); return; }
      topSuggestions.innerHTML = matches.map((repo,index) =>
        '<button class="repo-top-suggestion" type="button" role="option" data-top-repo-index="' + index + '">' +
          '<span class="repo-top-suggestion-mark">⌘</span>' +
          '<span class="repo-top-suggestion-copy"><strong>' + escapeHtml(repo.full_name || repo.name) + '</strong><small>' + escapeHtml(repo.description || (repo.private ? 'Private repository' : 'GitHub repository')) + '</small></span>' +
        '</button>'
      ).join('') + '<div class="repo-top-suggestion-footer">YOUR GITHUB REPOSITORIES · OPEN IN A NEW TAB</div>';
      topSuggestions.classList.add('open');
    }
    topSearch.addEventListener('input', () => { void renderTopSuggestions(topSearch.value); });
    topSuggestions.addEventListener('click', event => {
      const button = event.target.closest('[data-top-repo-index]');
      if (!button) return;
      const repo = topSuggestionItems[Number(button.dataset.topRepoIndex)];
      if (repo) window.open(safeGitHubUrl(repo.html_url), '_blank', 'noopener');
      closeTopSuggestions();
    });
    topSearch.addEventListener('keydown', event => {
      if (event.key === 'Escape') closeTopSuggestions();
      if (event.key === 'Enter' && topSuggestions.classList.contains('open') && topSuggestionItems.length) {
        const query = topSearch.value.trim().toLowerCase();
        const exact = topSuggestionItems.find(repo => [repo.full_name,repo.name].some(value => String(value || '').toLowerCase() === query));
        if (exact) {
          event.preventDefault();
          window.open(safeGitHubUrl(exact.html_url), '_blank', 'noopener');
          closeTopSuggestions();
        }
      }
    });
    document.addEventListener('click', event => {
      if (!event.target.closest('.search-wrapper')) closeTopSuggestions();
    });
    $('repoCreateQuickOpen').addEventListener('click', async () => {
      await openRepoManager();
      if (!$('repoWorkspace').hidden) showCreatePane(true);
    });
    document.addEventListener('keydown',event=>{
      if((event.ctrlKey||event.metaKey)&&event.shiftKey&&event.key.toLowerCase()==='g'){
        event.preventDefault(); openRepoManager(true);
      }
    });
    $('repoManagerClose').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => {
      if (event.target === dialog) dialog.close();
    });
    $('repoConnectButton').addEventListener('click', connectGitHub);
    $('repoDisconnectButton').addEventListener('click', disconnectGitHub);
    $('repoNewButton').addEventListener('click', () => showCreatePane(true));
    $('repoCreateBack').addEventListener('click', () => showCreatePane(false));
    $('repoCreateCancel').addEventListener('click', () => showCreatePane(false));
    $('repoCreateForm').addEventListener('submit', createRepository);
    $('repoLoadMore').addEventListener('click', async () => {
      if (!hasMore || busy) return;
      page += 1;
      await loadRepos(false);
    });
    $('repoSearchInput').addEventListener('input', () => {
      if (mode === 'mine') renderMine();
    });
    $('repoVisibilityFilter').addEventListener('change', () => {
      if (mode === 'mine') renderMine();
      else {
        const visibility = $('repoVisibilityFilter').value;
        const visible = searchRepos.filter(repo => visibility === 'all' || (visibility === 'private' ? repo.private : !repo.private));
        renderRepos(visible, 'No matching repositories were found.');
      }
    });
    $('repoSearchForm').addEventListener('submit', event => {
      event.preventDefault();
      if (mode === 'search') searchGitHub();
      else renderMine();
    });
    document.querySelectorAll('[data-repo-mode]').forEach(button => {
      button.addEventListener('click', () => setMode(button.dataset.repoMode));
    });

    const url = new URL(location.href);
    const githubResult = url.searchParams.get('github');
    const githubError = url.searchParams.get('github_error');
    if (githubResult === 'connected' || githubError) {
      url.searchParams.delete('github');
      url.searchParams.delete('github_error');
      history.replaceState(null, '', url.pathname + url.hash);
      dialog.showModal();
      if (githubResult === 'connected') {
        $('repoAccountDetail').textContent = 'GitHub account connected. Loading your repositories…';
      } else {
        const messages = {
          denied: 'GitHub authorization was cancelled.',
          state: 'GitHub sign-in could not be verified. Please try again.',
          setup: 'GitHub integration needs configuration in Cloudflare Pages.',
          token: 'GitHub did not issue an access token. Please try again.',
          profile: 'Nu-Tab could not verify the GitHub account.',
          callback: 'GitHub sign-in failed. Please try again.'
        };
        $('repoAccountDetail').textContent = messages[githubError] || 'GitHub sign-in failed. Please try again.';
      }
      loadStatus();
    }
  })();
