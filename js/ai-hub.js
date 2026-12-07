  (() => {
    const $ = id => document.getElementById(id);
    const dialog = $('aiHubDialog');
    if (!dialog) return;
    const STORAGE = 'nu_tab_ai_hub_v1';
    const KEY_STORAGE = 'nu_tab_ai_keys_v1';
    const MODEL_DEFAULTS = {openai:'gpt-4.1-mini',gemini:'gemini-2.5-flash',anthropic:'claude-sonnet-5-5',openrouter:'openai/gpt-4.1-mini'};
    const PROVIDER_LABELS = {openai:'OpenAI',gemini:'Gemini',anthropic:'Claude',openrouter:'OpenRouter'};
    // Stored either as plain {provider: key} or, with a passphrase, {v:1, salt, iv, data}.
    const stored = read(KEY_STORAGE, {});
    let vault = stored.data ? stored : null;
    let keys = vault ? {} : stored;
    let passphrase = '';
    const toBase64 = bytes => btoa(Array.from(bytes, b => String.fromCharCode(b)).join(''));
    const fromBase64 = text => Uint8Array.from(atob(text), c => c.charCodeAt(0));
    async function deriveKey(secret, salt) {
      const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), 'PBKDF2', false, ['deriveKey']);
      return crypto.subtle.deriveKey({name:'PBKDF2', salt, iterations:600000, hash:'SHA-256'}, material, {name:'AES-GCM', length:256}, false, ['encrypt','decrypt']);
    }
    async function seal(value, secret) {
      const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
      const data = await crypto.subtle.encrypt({name:'AES-GCM', iv}, await deriveKey(secret, salt), new TextEncoder().encode(JSON.stringify(value)));
      return {v:1, salt:toBase64(salt), iv:toBase64(iv), data:toBase64(new Uint8Array(data))};
    }
    async function unseal(box, secret) {
      const plain = await crypto.subtle.decrypt({name:'AES-GCM', iv:fromBase64(box.iv)}, await deriveKey(secret, fromBase64(box.salt)), fromBase64(box.data));
      return JSON.parse(new TextDecoder().decode(plain));
    }
    const locked = () => !!vault && !passphrase;
    const keyStatus = message => { $('aiHubKeyStatus').textContent = message; };
    let chats = read(STORAGE, []);
    let currentId = null;
    let busy = false;
    const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
    function read(key, fallback) { try { const value = JSON.parse(localStorage.getItem(key)); return value ?? fallback; } catch (_) { return fallback; } }
    function save() {
      const write = list => { try { localStorage.setItem(STORAGE, JSON.stringify(list)); return true; } catch (_) { return false; } };
      let list = chats.slice(0,40);
      if (write(list)) return;
      // Storage is full: drop attachment text first, then the oldest chats.
      list = list.map(chat => ({...chat, messages: chat.messages.map(m => m.attachments?.length ? {...m, content: m.displayContent || ''} : m)}));
      while (!write(list) && list.length > 1) list.pop();
      $('aiHubComposerHint').textContent = 'Browser storage is full. Attachment text or older chats were not saved.';
    }
    function current() { return chats.find(chat => chat.id === currentId); }
    function newChat() {
      $('aiHubKeyPanel').classList.remove('open');
      // Reuse an untouched blank chat instead of stacking up empty ones.
      const blank = chat => !chat.messages.length && chat.title === 'New conversation' && !chat.category;
      const existing = chats.find(chat => chat.id === currentId && blank(chat)) || chats.find(blank);
      if (existing) { currentId = existing.id; renderAll(); $('aiHubPrompt').focus(); return; }
      const chat = {id: (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random()), title:'New conversation', updatedAt:Date.now(), messages:[]};
      chats.unshift(chat); currentId = chat.id; save(); renderAll(); $('aiHubPrompt').focus();
    }
    let editingId = null;
    let confirmDeleteId = null;
    const closedCategories = new Set();
    const categoryOf = chat => String(chat.category || '').trim();
    function chatRow(chat) {
      const id = esc(chat.id), title = esc(chat.title || 'New conversation');
      if (chat.id === editingId) {
        return '<form class="ai-chat-edit" data-ai-edit-form="' + id + '">' +
          '<input name="title" maxlength="80" aria-label="Conversation name" placeholder="Name" value="' + title + '">' +
          '<input name="category" maxlength="30" aria-label="Category" placeholder="Category (optional)" list="aiChatCategories" value="' + esc(categoryOf(chat)) + '">' +
          '<div><button type="submit">Save</button><button type="button" data-ai-cancel>Cancel</button></div></form>';
      }
      const confirming = chat.id === confirmDeleteId;
      return '<div class="ai-chat-row">' +
        '<button type="button" data-ai-chat="' + id + '" title="' + title + '" class="' + (chat.id === currentId ? 'active' : '') + '">' + title + '</button>' +
        '<button type="button" class="ai-chat-tool" data-ai-edit="' + id + '" title="Rename or categorise" aria-label="Rename or categorise ' + title + '">✎</button>' +
        '<button type="button" class="ai-chat-tool' + (confirming ? ' confirm' : '') + '" data-ai-delete="' + id + '" title="Delete" aria-label="' + (confirming ? 'Confirm delete ' : 'Delete ') + title + '">' + (confirming ? 'Sure?' : '🗑') + '</button></div>';
    }
    function renderHistory() {
      const history = $('aiHubHistory');
      const categories = [...new Set(chats.map(categoryOf).filter(Boolean))].sort((a,b) => a.localeCompare(b));
      history.innerHTML = categories.map(name => {
        const inside = chats.filter(chat => categoryOf(chat) === name);
        return '<details class="ai-chat-group" data-ai-category="' + esc(name) + '"' + (closedCategories.has(name) ? '' : ' open') + '><summary>' + esc(name) + ' (' + inside.length + ')</summary>' + inside.map(chatRow).join('') + '</details>';
      }).join('') + chats.filter(chat => !categoryOf(chat)).map(chatRow).join('') +
        (chats.length ? '' : '<div style="padding:8px;color:#6f8198;font-size:.65rem">Your chats will appear here.</div>') +
        '<datalist id="aiChatCategories">' + categories.map(name => '<option value="' + esc(name) + '"></option>').join('') + '</datalist>';
      history.querySelectorAll('[data-ai-category]').forEach(group => group.addEventListener('toggle', () => {
        if (group.open) closedCategories.delete(group.dataset.aiCategory);
        else closedCategories.add(group.dataset.aiCategory);
      }));
    }
    function deleteChat(id) {
      if (streaming?.chatId === id) activeController?.abort();
      chats = chats.filter(chat => chat.id !== id);
      confirmDeleteId = null;
      if (currentId === id) currentId = chats[0]?.id || null;
      save(); renderAll();
    }
    $('aiHubHistory').addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button || button.type === 'submit') return;
      const {aiChat, aiEdit, aiDelete} = button.dataset;
      if (aiDelete && aiDelete === confirmDeleteId) return deleteChat(aiDelete);
      confirmDeleteId = aiDelete || null;
      if (aiChat) { currentId = aiChat; editingId = null; $('aiHubKeyPanel').classList.remove('open'); return renderAll(); }
      editingId = aiEdit || null;
      renderHistory();
      if (aiEdit) $('aiHubHistory').querySelector('input[name="title"]').select();
    });
    $('aiHubHistory').addEventListener('submit', event => {
      event.preventDefault();
      const form = event.target, chat = chats.find(item => item.id === form.dataset.aiEditForm);
      if (chat) {
        chat.title = form.elements.title.value.trim() || chat.title;
        chat.category = form.elements.category.value.trim();
        closedCategories.delete(chat.category);
        save();
      }
      editingId = null; renderHistory();
    });
    $('aiHubHistory').addEventListener('keydown', event => {
      if (event.key === 'Escape' && editingId) { event.preventDefault(); editingId = null; renderHistory(); }
    });
    function renderMessages() {
      const chat = current();
      if (!chat || !chat.messages.length) {
        $('aiHubMessages').innerHTML = '<div class="ai-hub-welcome"><div class="ai-hub-welcome-icon">✧</div><div class="ai-hub-welcome-kicker">A QUIETER KIND OF POWER</div><h3>Where ideas turn into work.</h3><p>Pick a provider, choose your model, and get into it. Your conversations stay in this browser, and your API keys go straight to the provider you select.</p><div class="ai-hub-suggestions"><button type="button" data-ai-prompt="Help me plan and prioritise my current projects."><b>01 / PLAN</b><span>Organise a project</span></button><button type="button" data-ai-prompt="Review this code for correctness, security and maintainability."><b>02 / REVIEW</b><span>Inspect some code</span></button><button type="button" data-ai-prompt="Help me explore unusual but practical ideas for a new software feature."><b>03 / EXPLORE</b><span>Find a fresh angle</span></button></div></div>';
        $('aiHubMessages').querySelectorAll('[data-ai-prompt]').forEach(button => button.addEventListener('click', () => { $('aiHubPrompt').value=button.dataset.aiPrompt; $('aiHubPrompt').focus(); }));
        return;
      }
      $('aiHubMessages').innerHTML = chat.messages.map(message => '<article class="ai-hub-message ' + (message.role === 'user' ? 'user' : message.error ? 'error' : 'assistant') + '"><div class="ai-hub-avatar">' + (message.role === 'user' ? 'YOU' : message.error ? '!' : '✦') + '</div><div><div class="ai-hub-message-meta">' + esc(message.role === 'user' ? 'YOU' : message.error ? 'NOTICE' : message.provider || 'AI') + '</div><div class="ai-hub-message-content">' + esc(message.displayContent || message.content) + '</div>' + (message.attachments?.length ? '<div style="margin-top:6px;color:#80cbbb;font-size:.58rem">📎 ' + message.attachments.map(esc).join(' · ') + '</div>' : '') + '</div></article>').join('');
      if (streaming && streaming.chatId === currentId) $('aiHubMessages').appendChild(streaming.node);
      $('aiHubMessages').scrollTop = $('aiHubMessages').scrollHeight;
    }
    function renderAll() { renderHistory(); renderMessages(); updateProviderState(); }
    function provider() { return $('aiHubProvider').value; }
    function updateProviderState() {
      const ready = !!(keys[provider()] || '').trim();
      $('aiHubProviderState').textContent = locked() ? '🔒 Keys locked' : ready ? '● API key saved' : '○ API key not set';
      $('aiHubProviderState').classList.toggle('ready', ready);
      $('aiHubComposerHint').textContent = locked() ? 'Unlock your keys in ⚙ API keys to start chatting.' : ready ? 'Your key is stored locally in this browser.' : 'Add an API key in ⚙ API keys to start chatting.';
      $('aiHubSend').disabled = busy;
    }
    function loadKeyInputs() {
      $('aiHubKeyOpenAI').value = keys.openai || '';
      $('aiHubKeyGemini').value = keys.gemini || '';
      $('aiHubKeyAnthropic').value = keys.anthropic || '';
      $('aiHubKeyOpenRouter').value = keys.openrouter || '';
      $('aiHubUnlock').hidden = !locked();
      $('aiHubSaveKeys').disabled = locked();
      keyStatus(locked() ? 'Keys are encrypted. Enter your passphrase and press Unlock.' : vault ? 'Keys are encrypted and unlocked in this tab.' : 'Keys are not encrypted. Add a passphrase and press Save keys.');
    }
    async function saveKeys() {
      if (locked()) return;
      const next = {openai:$('aiHubKeyOpenAI').value.trim(),gemini:$('aiHubKeyGemini').value.trim(),anthropic:$('aiHubKeyAnthropic').value.trim(),openrouter:$('aiHubKeyOpenRouter').value.trim()};
      const secret = $('aiHubPassphrase').value || passphrase;
      if (secret && secret.length < 8) { keyStatus('Use a passphrase of at least 8 characters.'); return; }
      try {
        const box = secret ? await seal(next, secret) : null;
        localStorage.setItem(KEY_STORAGE, JSON.stringify(box || next));
        vault = box; passphrase = secret; keys = next;
      } catch (_) { keyStatus('Could not save keys in this browser. Check local storage permissions.'); return; }
      $('aiHubPassphrase').value = '';
      $('aiHubKeyPanel').classList.remove('open'); updateProviderState();
    }
    async function unlockKeys() {
      const secret = $('aiHubPassphrase').value;
      if (!locked() || !secret) return;
      try { keys = await unseal(vault, secret); } catch (_) { keyStatus('Wrong passphrase.'); return; }
      passphrase = secret; $('aiHubPassphrase').value = '';
      loadKeyInputs(); updateProviderState();
    }
    function forgetKeys() {
      try { localStorage.removeItem(KEY_STORAGE); } catch (_) {}
      keys = {}; vault = null; passphrase = ''; $('aiHubPassphrase').value = '';
      loadKeyInputs(); updateProviderState();
    }
    function addMessage(role, content, extra={}, chat=current()) {
      if (!chat) return;
      chat.messages.push({role,content,...extra}); chat.updatedAt=Date.now();
      if (role==='user' && chat.title==='New conversation') chat.title=content.trim().slice(0,48) || 'New conversation';
      save(); renderAll();
    }
    function apiMessages(messages) { return messages.filter(m => !m.error && (m.role === 'user' || m.role === 'assistant')).map(m => ({role:m.role,content:m.content})); }
    let pendingFiles = [];
    let activeController = null;
    let streaming = null;
    const MAX_FILE_BYTES = 1024 * 1024;
    const ALLOWED_FILE = /\.(txt|md|markdown|json|csv|tsv|html?|css|mjs|cjs|js|tsx?|jsx|pyw?|sh|bat|ps1|sql|xml|ya?ml|toml|ini|log|diff|patch|svg)$/i;
    function renderAttachments() {
      $('aiHubAttachmentList').innerHTML = pendingFiles.map((file,index) => '<span class="ai-hub-file-chip"><span title="' + esc(file.name) + '">' + esc(file.name) + '</span><button type="button" data-ai-remove-file="' + index + '" aria-label="Remove ' + esc(file.name) + '">×</button></span>').join('');
      $('aiHubAttachmentList').querySelectorAll('[data-ai-remove-file]').forEach(button => button.addEventListener('click', () => { pendingFiles.splice(Number(button.dataset.aiRemoveFile),1); renderAttachments(); }));
    }
    function readTextFile(file) {
      return new Promise((resolve,reject) => {
        const reader=new FileReader();
        reader.onload=()=>resolve(String(reader.result||''));
        reader.onerror=()=>reject(new Error('Could not read ' + file.name + '.'));
        reader.readAsText(file);
      });
    }
    async function collectPrompt() {
      const prompt=$('aiHubPrompt').value.trim();
      if(!prompt && !pendingFiles.length) return '';
      const sections=[];
      let totalBytes=0;
      for(const file of pendingFiles) {
        if(file.size>MAX_FILE_BYTES) throw new Error(file.name+' is larger than the 1 MB per-file limit.');
        totalBytes+=file.size;
        if(totalBytes>3*1024*1024) throw new Error('Attachments must total 3 MB or less per message.');
        if(!ALLOWED_FILE.test(file.name)) throw new Error(file.name+' is not a supported text or code file.');
        const content=await readTextFile(file);
        sections.push('\n\n--- ATTACHED FILE: '+file.name+' ---\n'+content+'\n--- END FILE ---');
      }
      return (prompt || 'Please review the attached file(s).') + sections.join('');
    }
    function updateStreamingMessage(node,content) {
      const target=node.querySelector('.ai-hub-message-content');
      if(target){target.textContent=content;target.classList.add('streaming');}
      $('aiHubMessages').scrollTop=$('aiHubMessages').scrollHeight;
    }
    async function consumeSSE(response,onEvent,signal) {
      if(!response.ok) {
        const data=await response.json().catch(()=>({}));
        throw new Error(data.error?.message || data.message || 'Provider returned HTTP '+response.status);
      }
      if(!response.body) throw new Error('This browser could not read the provider stream.');
      const reader=response.body.getReader(), decoder=new TextDecoder();
      let buffer='';
      while(true) {
        if(signal.aborted) throw new DOMException('Generation stopped.','AbortError');
        const {value,done}=await reader.read();
        buffer+=decoder.decode(value||new Uint8Array(),{stream:!done});
        const lines=buffer.split(/\r?\n/); buffer=lines.pop()||'';
        for(const line of lines) {
          if(!line.startsWith('data:')) continue;
          const raw=line.slice(5).trim();
          if(!raw || raw==='[DONE]') continue;
          try { onEvent(JSON.parse(raw)); } catch(error) { if(error instanceof SyntaxError) continue; throw error; }
        }
        if(done) break;
      }
      if(buffer.startsWith('data:')) {
        const raw=buffer.slice(5).trim();
        if(raw && raw!=='[DONE]') { try { onEvent(JSON.parse(raw)); } catch(_) {} }
      }
    }
    async function streamProvider(messages,onDelta,signal) {
      const p=provider(), key=(keys[p]||'').trim(), model=$('aiHubModel').value.trim() || MODEL_DEFAULTS[p];
      if(locked()) throw new Error('Unlock your keys using ⚙ API keys first.');
      if(!key) throw new Error('Add your '+PROVIDER_LABELS[p]+' API key using ⚙ API keys first.');
      if(p==='openai' || p==='openrouter') {
        const base=p==='openai'?'https://api.openai.com/v1':'https://openrouter.ai/api/v1';
        const headers={'Content-Type':'application/json','Authorization':'Bearer '+key};
        if(p==='openrouter'){headers['HTTP-Referer']=location.origin;headers['X-Title']='Nu-Tab AI Hub';}
        const response=await fetch(base+'/chat/completions',{method:'POST',headers,signal,body:JSON.stringify({model,messages:apiMessages(messages),temperature:0.7,stream:true})});
        let answer='';
        await consumeSSE(response,data=>{const part=data.choices?.[0]?.delta?.content;if(typeof part==='string'&&part){answer+=part;onDelta(part);}},signal);
        return answer;
      }
      if(p==='anthropic') {
        const response=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',signal,headers:{'Content-Type':'application/json','x-api-key':key,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},body:JSON.stringify({model,max_tokens:4000,stream:true,messages:apiMessages(messages).map(m=>({role:m.role,content:m.content}))})});
        let answer='';
        await consumeSSE(response,data=>{if(data.type==='content_block_delta'&&data.delta?.type==='text_delta'){answer+=data.delta.text;onDelta(data.delta.text);}},signal);
        return answer;
      }
      const contents=apiMessages(messages).map(m=>({role:m.role==='assistant'?'model':'user',parts:[{text:m.content}]}));
      const url='https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(model)+':streamGenerateContent?alt=sse';
      const response=await fetch(url,{method:'POST',signal,headers:{'Content-Type':'application/json','x-goog-api-key':key},body:JSON.stringify({contents,generationConfig:{temperature:0.7,maxOutputTokens:4000}})});
      let answer='';
      await consumeSSE(response,data=>{const part=(data.candidates?.[0]?.content?.parts||[]).map(item=>item.text||'').join('');if(part){answer+=part;onDelta(part);}},signal);
      return answer;
    }
    async function send(event) {
      event.preventDefault(); if(busy) return;
      busy=true; updateProviderState();
      const displayPrompt=$('aiHubPrompt').value.trim() || 'Please review the attached file(s).';
      let prompt='';
      try { prompt=await collectPrompt(); } catch(error) { busy=false; updateProviderState(); $('aiHubComposerHint').textContent=error.message; return; }
      if(!prompt) { busy=false; updateProviderState(); return; }
      if(!current()) newChat();
      const filesUsed=pendingFiles.map(file=>file.name);
      pendingFiles=[]; renderAttachments();
      $('aiHubPrompt').value='';
      addMessage('user',prompt,{attachments:filesUsed,displayContent:displayPrompt});
      const chat=current(), selectedProvider=provider();
      activeController=new AbortController();
      $('aiHubSend').hidden=true; $('aiHubStop').hidden=false;
      $('aiHubProvider').disabled=true; $('aiHubModel').disabled=true;
      updateProviderState();
      const pending=document.createElement('article'); pending.className='ai-hub-message assistant'; pending.innerHTML='<div class="ai-hub-avatar">✦</div><div><div class="ai-hub-message-meta">'+esc(PROVIDER_LABELS[selectedProvider])+'</div><div class="ai-hub-message-content streaming"></div></div>';
      streaming={chatId:chat.id,node:pending};
      $('aiHubMessages').appendChild(pending);
      let answer='';
      try {
        answer=await streamProvider(chat.messages,part=>{answer+=part;updateStreamingMessage(pending,answer);},activeController.signal);
        streaming=null; pending.remove();
        addMessage('assistant',answer || 'The provider returned an empty response.',{provider:PROVIDER_LABELS[selectedProvider]},chat);
      } catch(error) {
        streaming=null; pending.remove();
        if(error.name==='AbortError') {
          if(answer) addMessage('assistant',answer+'\n\n[Generation stopped]',{provider:PROVIDER_LABELS[selectedProvider]},chat);
          else addMessage('assistant','Generation stopped.',{error:true},chat);
        } else addMessage('assistant',(answer ? answer+'\n\n' : '')+(error.message||'Something went wrong.'),{error:true},chat);
      } finally {
        busy=false; activeController=null;
        $('aiHubSend').hidden=false; $('aiHubStop').hidden=true;
        $('aiHubProvider').disabled=false; $('aiHubModel').disabled=false;
        updateProviderState();
      }
    }
    function openAiHub(startNew=false) {
      dialog.showModal();
      if (startNew) newChat();
      else {
        if(!currentId && chats.length) currentId=chats[0].id;
        if(!currentId) newChat();
        renderAll();
      }
    }
    $('aiHubOpenAction').addEventListener('click',()=>openAiHub());
    const hermesLaunchDialog = $('hermesLaunchDialog');
    const hermesLauncherReadyKey = 'nu_tab_hermes_launcher_ready_v1';
    const hermesLaunchStatus = $('hermesLaunchStatus');
    function launchHermesWithWindows() {
      if (!hermesLaunchDialog.open) hermesLaunchDialog.showModal();
      hermesLaunchStatus.textContent = 'Requesting Windows to start Hermes… If nothing opens, use “Open local dashboard” below or run the setup file again.';
      // A real anchor activation is more consistently handled by browsers'
      // external-protocol security flow than assigning location.href.
      const protocolLink = document.createElement('a');
      protocolLink.href = 'nutab-hermes://open';
      protocolLink.hidden = true;
      document.body.appendChild(protocolLink);
      protocolLink.click();
      protocolLink.remove();
    }
    $('hermesDashboardOpen').addEventListener('click', () => {
      launchHermesWithWindows();
    });
    $('hermesLaunchClose').addEventListener('click', () => hermesLaunchDialog.close());
    hermesLaunchDialog.addEventListener('click', event => { if (event.target === hermesLaunchDialog) hermesLaunchDialog.close(); });
    $('hermesLauncherConfirm').addEventListener('click', () => {
      try { localStorage.setItem(hermesLauncherReadyKey, 'yes'); } catch (_) {}
      launchHermesWithWindows();
    });
    $('hermesLaunchDirect').addEventListener('click', () => {
      hermesLaunchStatus.textContent = 'Opening the local dashboard address. If the page cannot connect, the Hermes service has not started yet.';
      window.open('http://127.0.0.1:9119/', '_blank', 'noopener');
    });
    $('aiHubClose').addEventListener('click',()=>dialog.close());
    dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
    $('aiHubNew').addEventListener('click',newChat);
    $('aiHubForm').addEventListener('submit',send);
    $('aiHubAttach').addEventListener('click',()=>$('aiHubFiles').click());
    $('aiHubFiles').addEventListener('change',event=>{
      const incoming=Array.from(event.target.files||[]);
      const available=Math.max(0,5-pendingFiles.length);
      pendingFiles=pendingFiles.concat(incoming.slice(0,available));
      renderAttachments(); event.target.value='';
      if(incoming.length>available) $('aiHubComposerHint').textContent='You can attach up to 5 files per message.';
    });
    $('aiHubStop').addEventListener('click',()=>{if(activeController)activeController.abort();});

    $('aiHubPrompt').addEventListener('keydown',event=>{if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();$('aiHubForm').requestSubmit();}});
    $('aiHubProvider').addEventListener('change',()=>{$('aiHubModel').value=MODEL_DEFAULTS[provider()];updateProviderState();});
    $('aiHubKeysToggle').addEventListener('click',()=>{$('aiHubKeyPanel').classList.toggle('open');loadKeyInputs();});
    $('aiHubSaveKeys').addEventListener('click',saveKeys);
    $('aiHubUnlock').addEventListener('click',unlockKeys);
    $('aiHubForgetKeys').addEventListener('click',forgetKeys);
    $('aiHubPassphrase').addEventListener('keydown',event=>{if(event.key==='Enter')(locked()?unlockKeys:saveKeys)();});
    if(!currentId && chats.length) currentId=chats[0].id;
    renderAll();
  })();
