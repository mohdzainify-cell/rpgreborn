import { CLASSES, ITEM_DEFS, RARITY_META, getItemSvg } from './gameData.js';

const MUTED_KEY = 'pj0_muted_players_v1';
const CHAT_DISABLED_KEY = 'pj0_chat_disabled_v1';

const CHANNEL_META = {
  local: { tag: '[LOCAL]', color: '#f8fafc', label: 'Local' },
  world: { tag: '[WORLD]', color: '#facc15', label: 'World' },
  party: { tag: '[PARTY]', color: '#60a5fa', label: 'Party' },
  trade: { tag: '[TRADE]', color: '#4ade80', label: 'Trade' },
  guild: { tag: '[GUILD]', color: '#c084fc', label: 'Guild' },
  whisper: { tag: '[PM]', color: '#f472b6', label: 'Whisper' },
};

const EMOTES = [
  { id: 'wave', label: '👋 Wave' },
  { id: 'dance', label: '💃 Dance' },
  { id: 'cheer', label: '🎉 Cheer' },
  { id: 'sit', label: '🪑 Sit' },
  { id: 'laugh', label: '😂 Laugh' },
];

const GUARDIAN_GOALS = [
  'Corrupted Stone Golem (Highlands)',
  'Venomfang Spider (Venomwood)',
  'Marsh Witch (Hollow Mire)',
  'Forgotten Knight (Frozen Kingdom)',
  'Marsh Devourer (Ashen Wastes)',
  'The Primordial King (Hollow Throne)',
];

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function loadMutedSet() {
  try {
    const arr = JSON.parse(localStorage.getItem(MUTED_KEY) || '[]');
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

function saveMutedSet(set) {
  try {
    localStorage.setItem(MUTED_KEY, JSON.stringify([...set]));
  } catch {}
}

export function createSocialUIController(opts) {
  const {
    sendWs,
    getMyProfile,
    getRemotePlayers,
    getCurrentServerId,
    onJoinServer,
    onTradeRequest,
    onModalChange,
    onToast,
  } = opts;

  let socialOpen = false;
  let profileOpen = false;
  let activeTab = 'friends';
  let activeChannel = 'world';
  let whisperTarget = '';
  let chatCollapsed = false;
  let chatDisabled = localStorage.getItem(CHAT_DISABLED_KEY) === '1';
  let emotesOpen = false;
  let unreadMentions = 0;

  const mutedUsers = loadMutedSet();
  const chatHistory = [];
  let friendsData = { list: [], incoming: [], blocked: [], statusPref: 'online' };
  let partyData = null;
  let guildData = null;
  let finderListings = [];
  let noticeTimer = null;

  const root = document.createElement('div');
  root.id = 'social-ui-root';
  root.innerHTML = `
    <div id="party-hud" class="party-hud hidden">
      <div class="party-hud-head">
        <span>PARTY (<span id="party-hud-count">0</span>/5)</span>
        <button type="button" id="party-hud-open-btn" class="mini-hud-btn">Manage</button>
      </div>
      <div id="party-hud-list" class="party-hud-list"></div>
    </div>

    <div id="social-toasts" class="social-toasts"></div>

    <div id="chat-shell" class="chat-shell hidden">
      <div id="emote-bar" class="emote-bar hidden">
        ${EMOTES.map((e) => `<button type="button" class="emote-chip" data-emote="${e.id}">${e.label}</button>`).join('')}
      </div>
      <div class="chat-header">
        <div class="chat-tabs" id="chat-tabs">
          <button type="button" class="chat-tab active" data-ch="world" style="color:#facc15;">World</button>
          <button type="button" class="chat-tab" data-ch="local" style="color:#f8fafc;">Local</button>
          <button type="button" class="chat-tab" data-ch="party" style="color:#60a5fa;">Party</button>
          <button type="button" class="chat-tab" data-ch="trade" style="color:#4ade80;">Trade</button>
          <button type="button" class="chat-tab" data-ch="guild" style="color:#c084fc;">Guild</button>
        </div>
        <div class="chat-head-actions">
          <button type="button" id="chat-emote-toggle" class="mini-hud-btn" title="Emotes">😀</button>
          <button type="button" id="chat-disable-btn" class="mini-hud-btn" title="Disable/Enable Chat">🔊</button>
          <button type="button" id="chat-collapse-btn" class="mini-hud-btn" title="Hide/Show Chat">▼</button>
        </div>
      </div>
      <div id="chat-body" class="chat-body">
        <div id="chat-messages" class="chat-messages"></div>
        <div id="whisper-banner" class="whisper-banner hidden">
          <span id="whisper-target-label">Replying to ...</span>
          <button type="button" id="whisper-clear-btn" class="mini-hud-btn">✕</button>
        </div>
        <form id="chat-form" class="chat-form" autocomplete="off">
          <input id="chat-input" type="text" maxlength="180" placeholder="Press Enter to chat..." />
          <button type="submit" class="chat-send-btn">Send</button>
        </form>
      </div>
    </div>

    <div id="social-menu" class="modal-backdrop hidden">
      <div class="modal-card social-modal">
        <div class="inv-header">
          <div>
            <h2>Social Hub</h2>
            <p class="inv-subtitle">Cross-server Friends, Parties (5), Party Finder &amp; Guilds (40).</p>
          </div>
          <button type="button" id="close-social-btn" class="hud-btn" style="flex:0 0 auto;">Close</button>
        </div>
        <div class="social-tabs" id="social-tabs">
          <button type="button" class="social-tab active" data-tab="friends">Friends</button>
          <button type="button" class="social-tab" data-tab="party">Party</button>
          <button type="button" class="social-tab" data-tab="finder">Party Finder</button>
          <button type="button" class="social-tab" data-tab="guild">Guild</button>
          <button type="button" class="social-tab" data-tab="search">Find Player</button>
        </div>
        <p id="social-msg" class="inv-msg"></p>
        <div id="social-tab-content" class="social-tab-content"></div>
      </div>
    </div>

    <div id="profile-menu" class="modal-backdrop hidden">
      <div class="modal-card profile-modal">
        <div class="inv-header">
          <div>
            <h2 id="prof-username">Player</h2>
            <p id="prof-subtitle" class="inv-subtitle">● Online · LVL 1</p>
          </div>
          <button type="button" id="close-profile-btn" class="hud-btn" style="flex:0 0 auto;">Close</button>
        </div>
        <div id="prof-body" class="prof-body"></div>
      </div>
    </div>
  `;
  document.body.appendChild(root);

  const partyHudEl = document.getElementById('party-hud');
  const partyHudCountEl = document.getElementById('party-hud-count');
  const partyHudListEl = document.getElementById('party-hud-list');
  const partyHudOpenBtn = document.getElementById('party-hud-open-btn');
  const toastsEl = document.getElementById('social-toasts');

  const chatShellEl = document.getElementById('chat-shell');
  const emoteBarEl = document.getElementById('emote-bar');
  const chatBodyEl = document.getElementById('chat-body');
  const chatMessagesEl = document.getElementById('chat-messages');
  const chatFormEl = document.getElementById('chat-form');
  const chatInputEl = document.getElementById('chat-input');
  const chatEmoteToggleBtn = document.getElementById('chat-emote-toggle');
  const chatDisableBtn = document.getElementById('chat-disable-btn');
  const chatCollapseBtn = document.getElementById('chat-collapse-btn');
  const whisperBannerEl = document.getElementById('whisper-banner');
  const whisperTargetLabelEl = document.getElementById('whisper-target-label');
  const whisperClearBtn = document.getElementById('whisper-clear-btn');

  const socialMenuEl = document.getElementById('social-menu');
  const socialTabContentEl = document.getElementById('social-tab-content');
  const socialMsgEl = document.getElementById('social-msg');
  const closeSocialBtn = document.getElementById('close-social-btn');

  const profileMenuEl = document.getElementById('profile-menu');
  const profUsernameEl = document.getElementById('prof-username');
  const profSubtitleEl = document.getElementById('prof-subtitle');
  const profBodyEl = document.getElementById('prof-body');
  const closeProfileBtn = document.getElementById('close-profile-btn');

  function setSocialMsg(text, isError = false) {
    if (!socialMsgEl) return;
    socialMsgEl.textContent = text;
    socialMsgEl.classList.toggle('error', Boolean(isError));
    if (noticeTimer) clearTimeout(noticeTimer);
    if (text) {
      noticeTimer = setTimeout(() => {
        socialMsgEl.textContent = '';
        socialMsgEl.classList.remove('error');
      }, 3400);
    }
  }

  function pushToast(html, borderCol = '#38bdf8', durationMs = 7000) {
    const card = document.createElement('div');
    card.className = 'social-toast-card';
    card.style.borderColor = borderCol;
    card.innerHTML = html;
    toastsEl.appendChild(card);
    const remove = () => { if (card.parentNode) card.remove(); };
    if (durationMs > 0) setTimeout(remove, durationMs);
    return { el: card, remove };
  }

  function syncChatUIState() {
    chatBodyEl.classList.toggle('hidden', chatCollapsed || chatDisabled);
    chatCollapseBtn.textContent = chatCollapsed
      ? (unreadMentions > 0 ? `▲ (${unreadMentions})` : '▲')
      : '▼';
    chatDisableBtn.textContent = chatDisabled ? '🔇' : '🔊';
    chatDisableBtn.title = chatDisabled ? 'Chat Disabled (Click to Enable)' : 'Disable Chat';
    document.querySelectorAll('#chat-tabs .chat-tab').forEach((btn) => {
      btn.classList.toggle('active', !whisperTarget && btn.dataset.ch === activeChannel);
    });
    if (whisperTarget) {
      whisperBannerEl.classList.remove('hidden');
      whisperTargetLabelEl.textContent = `Whisper to ${whisperTarget}`;
      chatInputEl.placeholder = `Whisper ${whisperTarget}...`;
    } else {
      whisperBannerEl.classList.add('hidden');
      chatInputEl.placeholder = `[${CHANNEL_META[activeChannel]?.label || 'World'}] Type message...`;
    }
  }

  function startWhisper(username) {
    if (!username) return;
    whisperTarget = username;
    chatCollapsed = false;
    chatDisabled = false;
    localStorage.setItem(CHAT_DISABLED_KEY, '0');
    unreadMentions = 0;
    syncChatUIState();
    chatInputEl.focus();
  }

  function appendChatLine(msg) {
    if (chatDisabled) return;
    if (msg.fromUsername && mutedUsers.has(msg.fromUsername.toLowerCase())) return;
    if (msg.fromAccountId && (friendsData.blocked || []).includes(msg.fromAccountId)) return;

    chatHistory.push(msg);
    if (chatHistory.length > 90) chatHistory.shift();

    const myName = (getMyProfile()?.username || '').toLowerCase();
    const isMention = Boolean(
      myName &&
      msg.fromUsername?.toLowerCase() !== myName &&
      String(msg.text || '').toLowerCase().includes(myName)
    );
    if (isMention) {
      if (chatCollapsed) unreadMentions += 1;
      pushToast(`<strong>@${escapeHtml(msg.fromUsername)}</strong> mentioned you: "${escapeHtml(msg.text)}"`, '#facc15', 5500);
      onToast?.(`Mentioned by ${msg.fromUsername}!`, '#facc15');
    }

    const row = document.createElement('div');
    row.className = `chat-line${isMention ? ' mention' : ''}`;

    if (msg.system) {
      row.innerHTML = `<span style="color:${msg.color || '#94a3b8'}; font-weight:700;">${escapeHtml(msg.text)}</span>`;
    } else {
      const ch = CHANNEL_META[msg.channel] || CHANNEL_META.world;
      const gTag = msg.guildTag ? `<span class="chat-guild-tag">[${escapeHtml(msg.guildTag)}]</span> ` : '';
      const isMyWhisper = msg.channel === 'whisper' && msg.fromAccountId === getMyProfile()?.accountId;
      const dirLabel = msg.channel === 'whisper'
        ? (isMyWhisper ? `To ${escapeHtml(msg.toUsername || 'Player')}` : `From ${escapeHtml(msg.fromUsername || 'Player')}`)
        : escapeHtml(msg.fromUsername || 'Player');
      const clickName = isMyWhisper ? msg.toUsername : msg.fromUsername;

      row.innerHTML =
        `<span class="chat-ch-tag" style="color:${ch.color};">${ch.tag}</span> ` +
        gTag +
        `<button type="button" class="chat-name-btn" style="color:${ch.color};">${dirLabel}</button>: ` +
        `<span class="chat-text" style="color:${msg.channel === 'local' ? '#f8fafc' : '#e2e8f0'};">${escapeHtml(msg.text)}</span>`;

      row.querySelector('.chat-name-btn')?.addEventListener('click', () => {
        if (clickName) openProfileByQuery({ targetAccountId: isMyWhisper ? '' : msg.fromAccountId, username: clickName });
      });
    }

    chatMessagesEl.appendChild(row);
    while (chatMessagesEl.children.length > 90) chatMessagesEl.firstChild.remove();
    chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
    syncChatUIState();
  }

  chatFormEl.addEventListener('submit', (e) => {
    e.preventDefault();
    const raw = chatInputEl.value.trim();
    if (!raw) return;
    chatInputEl.value = '';
    chatInputEl.blur();

    if (raw.startsWith('/w ') || raw.startsWith('/pm ')) {
      const parts = raw.split(/\s+/);
      const target = parts[1];
      const text = parts.slice(2).join(' ');
      if (target && text) sendWs({ type: 'chat_send', channel: 'whisper', targetUsername: target, text });
      return;
    }
    if (whisperTarget) {
      sendWs({ type: 'chat_send', channel: 'whisper', targetUsername: whisperTarget, text: raw });
    } else {
      sendWs({ type: 'chat_send', channel: activeChannel, text: raw });
    }
  });

  document.querySelectorAll('#chat-tabs .chat-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      whisperTarget = '';
      activeChannel = btn.dataset.ch || 'world';
      chatCollapsed = false;
      unreadMentions = 0;
      syncChatUIState();
    });
  });

  chatCollapseBtn.addEventListener('click', () => {
    chatCollapsed = !chatCollapsed;
    if (!chatCollapsed) unreadMentions = 0;
    syncChatUIState();
  });

  chatDisableBtn.addEventListener('click', () => {
    chatDisabled = !chatDisabled;
    localStorage.setItem(CHAT_DISABLED_KEY, chatDisabled ? '1' : '0');
    syncChatUIState();
  });

  chatEmoteToggleBtn.addEventListener('click', () => {
    emotesOpen = !emotesOpen;
    emoteBarEl.classList.toggle('hidden', !emotesOpen);
  });

  whisperClearBtn.addEventListener('click', () => {
    whisperTarget = '';
    syncChatUIState();
  });

  emoteBarEl.querySelectorAll('.emote-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      sendWs({ type: 'emote', emote: btn.dataset.emote });
      emotesOpen = false;
      emoteBarEl.classList.add('hidden');
    });
  });

  function renderPartyHUD() {
    const myAcc = getMyProfile()?.accountId;
    if (!partyData || !Array.isArray(partyData.members) || partyData.members.length === 0) {
      partyHudEl.classList.add('hidden');
      return;
    }
    partyHudEl.classList.remove('hidden');
    partyHudCountEl.textContent = String(partyData.members.length);
    partyHudListEl.innerHTML = '';

    const remotes = getRemotePlayers ? getRemotePlayers() : new Map();
    const remoteByAcc = new Map();
    for (const rp of remotes.values()) if (rp.accountId) remoteByAcc.set(rp.accountId, rp);

    for (const m of partyData.members) {
      const isMe = m.accountId === myAcc;
      const isLeader = m.accountId === partyData.leaderId;
      const liveRp = remoteByAcc.get(m.accountId);
      const hp = liveRp ? liveRp.hp : 0;
      const maxHp = liveRp ? liveRp.maxHp : 100;
      const hpPct = liveRp ? Math.max(0, Math.min(100, (hp / Math.max(1, maxHp)) * 100)) : 100;

      const row = document.createElement('div');
      row.className = 'party-hud-row';
      row.innerHTML =
        `<div class="party-hud-top">` +
        `<span class="party-hud-name">${isLeader ? '★ ' : ''}${escapeHtml(m.username)}</span>` +
        `<span class="party-hud-lvl">LVL ${m.level}</span>` +
        `</div>` +
        `<div class="party-hud-sub">${escapeHtml(CLASSES[m.classId]?.shortName || m.classId)} · ${liveRp ? `${Math.round(hp)}/${maxHp} HP` : escapeHtml(m.serverName || m.status)}</div>` +
        (liveRp ? `<div class="party-hp-track"><div class="party-hp-fill" style="width:${hpPct}%;"></div></div>` : '');

      if (!isMe) {
        const actions = document.createElement('div');
        actions.className = 'party-hud-actions';
        if (liveRp) {
          const tpBtn = document.createElement('button');
          tpBtn.type = 'button';
          tpBtn.className = 'mini-hud-btn';
          tpBtn.textContent = 'Town TP';
          tpBtn.title = 'Teleport to party member in Safe Town';
          tpBtn.onclick = () => sendWs({ type: 'party_teleport', targetAccountId: m.accountId });
          actions.appendChild(tpBtn);
        } else if (m.serverId && m.serverId !== getCurrentServerId?.()) {
          const joinBtn = document.createElement('button');
          joinBtn.type = 'button';
          joinBtn.className = 'mini-hud-btn';
          joinBtn.textContent = `Join ${m.serverName || 'Server'}`;
          joinBtn.onclick = () => onJoinServer?.(m.serverId, m.serverName);
          actions.appendChild(joinBtn);
        }
        row.appendChild(actions);
      }
      partyHudListEl.appendChild(row);
    }
  }

  partyHudOpenBtn.addEventListener('click', () => openSocialMenu('party'));

  function appendEmptyNote(text) {
    const p = document.createElement('p');
    p.className = 'inv-detail-empty';
    p.textContent = text;
    socialTabContentEl.appendChild(p);
  }

  function renderSocialTab() {
    if (!socialOpen) return;
    document.querySelectorAll('#social-tabs .social-tab').forEach((t) => {
      t.classList.toggle('active', t.dataset.tab === activeTab);
    });
    socialTabContentEl.innerHTML = '';
    const myAcc = getMyProfile()?.accountId;

    if (activeTab === 'friends') {
      const top = document.createElement('div');
      top.className = 'social-controls-row';
      top.innerHTML =
        `<input id="add-friend-input" type="text" maxlength="20" placeholder="Add friend by username..." />` +
        `<button type="button" id="add-friend-btn" class="hud-btn primary" style="flex:0 0 auto;">Add Friend</button>` +
        `<select id="status-pref-select" class="social-select">` +
        `<option value="online"${friendsData.statusPref === 'online' ? ' selected' : ''}>● Online</option>` +
        `<option value="busy"${friendsData.statusPref === 'busy' ? ' selected' : ''}>● Busy</option>` +
        `<option value="hidden"${friendsData.statusPref === 'hidden' ? ' selected' : ''}>○ Appear Offline</option>` +
        `</select>`;
      socialTabContentEl.appendChild(top);

      const submitFriend = () => {
        const val = top.querySelector('#add-friend-input').value.trim();
        if (!val) return;
        sendWs({ type: 'social_friends', action: 'request', targetUsername: val });
        top.querySelector('#add-friend-input').value = '';
      };
      top.querySelector('#add-friend-btn').onclick = submitFriend;
      top.querySelector('#add-friend-input').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); submitFriend(); }
      });
      top.querySelector('#status-pref-select').onchange = (e) => {
        sendWs({ type: 'social_friends', action: 'set_status', statusPref: e.target.value });
      };

      if (friendsData.incoming?.length) {
        const hdr = document.createElement('div');
        hdr.className = 'inv-section-label';
        hdr.textContent = `Incoming Requests (${friendsData.incoming.length})`;
        socialTabContentEl.appendChild(hdr);
        for (const req of friendsData.incoming) {
          const r = document.createElement('div');
          r.className = 'social-row-card';
          r.innerHTML = `<span><strong>${escapeHtml(req.username)}</strong> (LVL ${req.level})</span>`;
          const act = document.createElement('div');
          act.className = 'social-row-actions';
          const acc = document.createElement('button');
          acc.className = 'inv-action-btn use'; acc.textContent = 'Accept';
          acc.onclick = () => sendWs({ type: 'social_friends', action: 'accept', targetAccountId: req.accountId });
          const dec = document.createElement('button');
          dec.className = 'inv-action-btn drop'; dec.textContent = 'Decline';
          dec.onclick = () => sendWs({ type: 'social_friends', action: 'decline', targetAccountId: req.accountId });
          act.append(acc, dec); r.appendChild(act);
          socialTabContentEl.appendChild(r);
        }
      }

      const fHdr = document.createElement('div');
      fHdr.className = 'inv-section-label';
      fHdr.textContent = `Friends (${friendsData.list?.length || 0})`;
      socialTabContentEl.appendChild(fHdr);

      if (!friendsData.list?.length) {
        appendEmptyNote('No friends yet. Add someone by username or click their character!');
      } else {
        for (const fr of friendsData.list) {
          const dotCol = fr.status === 'online' ? '#4ade80' : fr.status === 'busy' ? '#facc15' : '#64748b';
          const r = document.createElement('div');
          r.className = 'social-row-card';
          r.innerHTML =
            `<div>` +
            `<span style="color:${dotCol};">●</span> <strong>${escapeHtml(fr.username)}</strong> ` +
            `<span class="social-meta">LVL ${fr.level} ${escapeHtml(CLASSES[fr.classId]?.shortName || '')} ${fr.serverName ? `· ${escapeHtml(fr.serverName)}` : '· Offline'}</span>` +
            `</div>`;
          const act = document.createElement('div');
          act.className = 'social-row-actions';

          const profBtn = document.createElement('button');
          profBtn.className = 'inv-action-btn'; profBtn.textContent = 'Profile';
          profBtn.onclick = () => openProfileByQuery({ targetAccountId: fr.accountId, username: fr.username });
          act.appendChild(profBtn);

          if (fr.status !== 'offline') {
            const pmBtn = document.createElement('button');
            pmBtn.className = 'inv-action-btn'; pmBtn.textContent = 'PM';
            pmBtn.onclick = () => { closeSocialMenu(); startWhisper(fr.username); };
            act.appendChild(pmBtn);

            const invBtn = document.createElement('button');
            invBtn.className = 'inv-action-btn equip'; invBtn.textContent = 'Party';
            invBtn.onclick = () => sendWs({ type: 'social_party', action: 'invite', targetAccountId: fr.accountId });
            act.appendChild(invBtn);

            if (fr.serverId && fr.serverId !== getCurrentServerId?.()) {
              const joinBtn = document.createElement('button');
              joinBtn.className = 'inv-action-btn use'; joinBtn.textContent = `Join ${fr.serverName}`;
              joinBtn.onclick = () => { closeSocialMenu(); onJoinServer?.(fr.serverId, fr.serverName); };
              act.appendChild(joinBtn);
            }
          }

          const remBtn = document.createElement('button');
          remBtn.className = 'inv-action-btn drop'; remBtn.textContent = 'Remove';
          remBtn.onclick = () => sendWs({ type: 'social_friends', action: 'remove', targetAccountId: fr.accountId });
          act.appendChild(remBtn);

          r.appendChild(act);
          socialTabContentEl.appendChild(r);
        }
      }
    } else if (activeTab === 'party') {
      const top = document.createElement('div');
      top.className = 'social-controls-row';
      top.innerHTML =
        `<input id="party-inv-input" type="text" maxlength="20" placeholder="Invite player to party..." />` +
        `<button type="button" id="party-inv-btn" class="hud-btn primary" style="flex:0 0 auto;">Invite</button>`;
      socialTabContentEl.appendChild(top);
      const submitInvite = () => {
        const val = top.querySelector('#party-inv-input').value.trim();
        if (!val) return;
        sendWs({ type: 'social_party', action: 'invite', targetUsername: val });
        top.querySelector('#party-inv-input').value = '';
      };
      top.querySelector('#party-inv-btn').onclick = submitInvite;
      top.querySelector('#party-inv-input').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); submitInvite(); }
      });

      if (!partyData || !partyData.members?.length) {
        appendEmptyNote('Not in a party. Invite a player above or join a group in Party Finder!');
      } else {
        const isLeader = partyData.leaderId === myAcc;
        for (const m of partyData.members) {
          const r = document.createElement('div');
          r.className = 'social-row-card';
          r.innerHTML =
            `<div><strong>${m.accountId === partyData.leaderId ? '★ ' : ''}${escapeHtml(m.username)}</strong> ` +
            `<span class="social-meta">LVL ${m.level} ${escapeHtml(CLASSES[m.classId]?.shortName || '')} · ${escapeHtml(m.serverName || m.status)}</span></div>`;
          const act = document.createElement('div');
          act.className = 'social-row-actions';
          if (m.accountId !== myAcc) {
            const tpBtn = document.createElement('button');
            tpBtn.className = 'inv-action-btn use'; tpBtn.textContent = 'Town TP';
            tpBtn.onclick = () => { closeSocialMenu(); sendWs({ type: 'party_teleport', targetAccountId: m.accountId }); };
            act.appendChild(tpBtn);
            if (isLeader) {
              const kickBtn = document.createElement('button');
              kickBtn.className = 'inv-action-btn drop'; kickBtn.textContent = 'Kick';
              kickBtn.onclick = () => sendWs({ type: 'social_party', action: 'kick', targetAccountId: m.accountId });
              act.appendChild(kickBtn);
            }
          }
          r.appendChild(act);
          socialTabContentEl.appendChild(r);
        }
        const leaveBtn = document.createElement('button');
        leaveBtn.className = 'hud-btn danger-primary';
        leaveBtn.style.marginTop = '10px';
        leaveBtn.textContent = 'Leave Party';
        leaveBtn.onclick = () => sendWs({ type: 'social_party', action: 'leave' });
        socialTabContentEl.appendChild(leaveBtn);
      }
    } else if (activeTab === 'finder') {
      const postBox = document.createElement('div');
      postBox.className = 'social-controls-row';
      postBox.innerHTML =
        `<select id="finder-goal-select" class="social-select" style="flex:1;">` +
        GUARDIAN_GOALS.map((g) => `<option value="${escapeHtml(g)}">${escapeHtml(g)}</option>`).join('') +
        `</select>` +
        `<button type="button" id="finder-post-btn" class="hud-btn primary" style="flex:0 0 auto;">Post Party</button>` +
        `<button type="button" id="finder-ref-btn" class="hud-btn" style="flex:0 0 auto;">Refresh</button>`;
      socialTabContentEl.appendChild(postBox);

      postBox.querySelector('#finder-post-btn').onclick = () => {
        const goal = postBox.querySelector('#finder-goal-select').value;
        sendWs({ type: 'social_party', action: 'finder_post', goal });
        setTimeout(() => sendWs({ type: 'social_party', action: 'finder_list' }), 250);
      };
      postBox.querySelector('#finder-ref-btn').onclick = () => sendWs({ type: 'social_party', action: 'finder_list' });

      if (!finderListings.length) {
        appendEmptyNote('No open Party Finder groups right now. Post one to recruit for a Guardian!');
      } else {
        for (const l of finderListings) {
          const r = document.createElement('div');
          r.className = 'social-row-card';
          r.innerHTML =
            `<div><strong>${escapeHtml(l.goal)}</strong><br/>` +
            `<span class="social-meta">Leader: ${escapeHtml(l.leaderName)} · ${l.membersCount}/${l.maxMembers} · ${escapeHtml(l.serverName)}</span></div>`;
          const joinBtn = document.createElement('button');
          joinBtn.className = 'inv-action-btn use';
          joinBtn.textContent = 'Join Group';
          joinBtn.onclick = () => sendWs({ type: 'social_party', action: 'accept', partyId: l.partyId, fromFinder: true });
          r.appendChild(joinBtn);
          socialTabContentEl.appendChild(r);
        }
      }
    } else if (activeTab === 'guild') {
      if (!guildData) {
        const box = document.createElement('div');
        box.className = 'guild-create-box';
        box.innerHTML =
          `<p class="inv-subtitle" style="margin-bottom:8px;">Create a Guild (up to 40 members) with a custom tag &amp; emblem:</p>` +
          `<div class="social-controls-row">` +
          `<input id="g-name" type="text" maxlength="22" placeholder="Guild Name (3+ chars)" />` +
          `<input id="g-tag" type="text" maxlength="4" placeholder="TAG" style="width:76px; flex:0 0 auto;" />` +
          `<select id="g-emblem" class="social-select" style="width:70px; flex:0 0 auto;">` +
          `<option value="⚔">⚔</option><option value="🛡">🛡</option><option value="🐉">🐉</option><option value="👑">👑</option><option value="🔥">🔥</option><option value="🌙">🌙</option>` +
          `</select>` +
          `<button type="button" id="g-create-btn" class="hud-btn primary" style="flex:0 0 auto;">Create</button>` +
          `</div>`;
        socialTabContentEl.appendChild(box);
        box.querySelector('#g-create-btn').onclick = () => {
          sendWs({
            type: 'social_guild',
            action: 'create',
            name: box.querySelector('#g-name').value.trim(),
            tag: box.querySelector('#g-tag').value.trim(),
            emblem: box.querySelector('#g-emblem').value,
          });
        };
      } else {
        const myRec = guildData.members.find((m) => m.accountId === myAcc);
        const canManage = myRec && (myRec.role === 'Leader' || myRec.role === 'Officer');
        const head = document.createElement('div');
        head.className = 'guild-header-card';
        head.innerHTML =
          `<div style="display:flex; justify-content:space-between; align-items:center;">` +
          `<strong style="font-size:15px; color:#e9d5ff;">${escapeHtml(guildData.emblem)} [${escapeHtml(guildData.tag)}] ${escapeHtml(guildData.name)}</strong>` +
          `<span class="inv-count-pill">LVL ${guildData.level} · ${guildData.members.length}/${guildData.maxMembers}</span>` +
          `</div>` +
          `<p style="margin:6px 0 0; font-size:11.5px; color:#cbd5e1;">📢 ${escapeHtml(guildData.announcement || 'No announcement.')}</p>`;
        socialTabContentEl.appendChild(head);

        if (canManage) {
          const ctrl = document.createElement('div');
          ctrl.className = 'social-controls-row';
          ctrl.style.marginTop = '8px';
          ctrl.innerHTML =
            `<input id="g-inv-in" type="text" maxlength="20" placeholder="Invite username to guild..." />` +
            `<button type="button" id="g-inv-btn" class="hud-btn primary" style="flex:0 0 auto;">Invite</button>`;
          socialTabContentEl.appendChild(ctrl);
          ctrl.querySelector('#g-inv-btn').onclick = () => {
            const v = ctrl.querySelector('#g-inv-in').value.trim();
            if (v) sendWs({ type: 'social_guild', action: 'invite', targetUsername: v });
            ctrl.querySelector('#g-inv-in').value = '';
          };

          const ann = document.createElement('div');
          ann.className = 'social-controls-row';
          ann.style.marginTop = '6px';
          ann.innerHTML =
            `<input id="g-ann-in" type="text" maxlength="140" placeholder="Update guild announcement..." value="${escapeHtml(guildData.announcement || '')}" />` +
            `<button type="button" id="g-ann-btn" class="hud-btn" style="flex:0 0 auto;">Post</button>`;
          socialTabContentEl.appendChild(ann);
          ann.querySelector('#g-ann-btn').onclick = () => {
            sendWs({ type: 'social_guild', action: 'announcement', text: ann.querySelector('#g-ann-in').value.trim() });
          };
        }

        const mHdr = document.createElement('div');
        mHdr.className = 'inv-section-label';
        mHdr.textContent = 'Members';
        socialTabContentEl.appendChild(mHdr);

        for (const m of guildData.members) {
          const r = document.createElement('div');
          r.className = 'social-row-card';
          const dotCol = m.status === 'online' ? '#4ade80' : m.status === 'busy' ? '#facc15' : '#64748b';
          r.innerHTML =
            `<div><span style="color:${dotCol};">●</span> <strong>${escapeHtml(m.username)}</strong> ` +
            `<span class="social-meta">[${escapeHtml(m.role)}] · LVL ${m.level} ${escapeHtml(m.serverName || '')}</span></div>`;
          const act = document.createElement('div');
          act.className = 'social-row-actions';
          if (guildData.leaderId === myAcc && m.accountId !== myAcc) {
            const pBtn = document.createElement('button');
            pBtn.className = 'inv-action-btn equip'; pBtn.textContent = m.role === 'Officer' ? 'Demote' : 'Officer';
            pBtn.onclick = () => sendWs({ type: 'social_guild', action: 'promote', targetAccountId: m.accountId });
            act.appendChild(pBtn);
          }
          if (canManage && m.accountId !== myAcc && m.accountId !== guildData.leaderId) {
            const kBtn = document.createElement('button');
            kBtn.className = 'inv-action-btn drop'; kBtn.textContent = 'Kick';
            kBtn.onclick = () => sendWs({ type: 'social_guild', action: 'kick', targetAccountId: m.accountId });
            act.appendChild(kBtn);
          }
          r.appendChild(act);
          socialTabContentEl.appendChild(r);
        }

        const leaveBtn = document.createElement('button');
        leaveBtn.className = 'hud-btn danger-primary';
        leaveBtn.style.marginTop = '10px';
        leaveBtn.textContent = 'Leave Guild';
        leaveBtn.onclick = () => sendWs({ type: 'social_guild', action: 'leave' });
        socialTabContentEl.appendChild(leaveBtn);
      }
    } else if (activeTab === 'search') {
      const top = document.createElement('div');
      top.className = 'social-controls-row';
      top.innerHTML =
        `<input id="search-player-in" type="text" maxlength="20" placeholder="Search any player by username..." />` +
        `<button type="button" id="search-player-btn" class="hud-btn primary" style="flex:0 0 auto;">View Profile</button>`;
      socialTabContentEl.appendChild(top);
      const submitSearch = () => {
        const v = top.querySelector('#search-player-in').value.trim();
        if (v) openProfileByQuery({ username: v });
      };
      top.querySelector('#search-player-btn').onclick = submitSearch;
      top.querySelector('#search-player-in').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); submitSearch(); }
      });

      const nearHdr = document.createElement('div');
      nearHdr.className = 'inv-section-label';
      nearHdr.textContent = 'Players On Your Server';
      socialTabContentEl.appendChild(nearHdr);

      const remotes = getRemotePlayers ? [...getRemotePlayers().values()] : [];
      if (!remotes.length) {
        appendEmptyNote('No other players currently on this server.');
      } else {
        for (const rp of remotes) {
          const r = document.createElement('div');
          r.className = 'social-row-card';
          r.innerHTML = `<div><strong>${escapeHtml(rp.username)}</strong> <span class="social-meta">LVL ${rp.level || 1} ${escapeHtml(CLASSES[rp.classId]?.shortName || '')}</span></div>`;
          const act = document.createElement('div');
          act.className = 'social-row-actions';
          const pBtn = document.createElement('button');
          pBtn.className = 'inv-action-btn'; pBtn.textContent = 'Profile';
          pBtn.onclick = () => openProfileByQuery({ targetAccountId: rp.accountId, username: rp.username });
          const tBtn = document.createElement('button');
          tBtn.className = 'inv-action-btn use'; tBtn.textContent = 'Trade';
          tBtn.onclick = () => { closeSocialMenu(); onTradeRequest?.(rp.id); };
          act.append(pBtn, tBtn);
          r.appendChild(act);
          socialTabContentEl.appendChild(r);
        }
      }
    }
  }

  document.querySelectorAll('#social-tabs .social-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTab = btn.dataset.tab || 'friends';
      if (activeTab === 'friends') sendWs({ type: 'social_friends', action: 'list' });
      else if (activeTab === 'party') sendWs({ type: 'social_party', action: 'info' });
      else if (activeTab === 'finder') sendWs({ type: 'social_party', action: 'finder_list' });
      else if (activeTab === 'guild') sendWs({ type: 'social_guild', action: 'info' });
      renderSocialTab();
    });
  });

  function renderProfileModal(p) {
    if (!p) return;
    const myAcc = getMyProfile()?.accountId;
    const isMe = p.accountId === myAcc;
    const dotCol = p.status === 'online' ? '#4ade80' : p.status === 'busy' ? '#facc15' : '#64748b';
    const clsName = CLASSES[p.classId]?.name || p.classId;
    const wDef = p.equipped?.weaponId ? ITEM_DEFS[p.equipped.weaponId] : null;
    const aDef = p.equipped?.armorId ? ITEM_DEFS[p.equipped.armorId] : null;
    const wRarity = RARITY_META[wDef?.rarity || 'common'] || RARITY_META.common;
    const aRarity = RARITY_META[aDef?.rarity || 'common'] || RARITY_META.common;
    const ts = p.tradeStats || { completed: 0, cancelled: 0, restrictions: 'None' };

    profUsernameEl.innerHTML = `${escapeHtml(p.username)}${p.title ? ` <span class="profile-title-tag">«${escapeHtml(p.title)}»</span>` : ''}`;
    profSubtitleEl.innerHTML = `<span style="color:${dotCol};">● ${escapeHtml((p.status || 'offline').toUpperCase())}</span> · Level ${p.level} · ${escapeHtml(clsName)}${p.serverName ? ` · ${escapeHtml(p.serverName)}` : ''}`;

    const isMuted = mutedUsers.has((p.username || '').toLowerCase());
    const isBlocked = (friendsData.blocked || []).includes(p.accountId);
    const remotes = getRemotePlayers ? [...getRemotePlayers().values()] : [];
    const sameServerRp = remotes.find((r) => r.accountId === p.accountId);

    profBodyEl.innerHTML = `
      <div class="prof-stats-grid">
        <div class="prof-stat-box"><span>Guild</span><strong>${p.guildName ? `${escapeHtml(p.guildEmblem || '')} ${escapeHtml(p.guildName)}` : 'None'}</strong></div>
        <div class="prof-stat-box"><span>Playtime</span><strong>${p.playtimeHours || 0}h ${p.playtimeMin || 0}m</strong></div>
        <div class="prof-stat-box"><span>Guardians Defeated</span><strong>${(p.guardiansDefeated || []).length} / 5</strong></div>
        <div class="prof-stat-box"><span>Boss Victories</span><strong>${p.bossVictories || 0}</strong></div>
      </div>

      <div class="inv-section-label">Equipped Gear (Inspect)</div>
      <div class="prof-gear-row">
        <div class="prof-gear-slot" style="border-color:${wRarity.color};">
          ${getItemSvg(wDef?.id || '', 28)}
          <div><div class="slot-kind">Weapon</div><strong style="color:${wRarity.color};">${escapeHtml(wDef?.name || 'Fists')}</strong></div>
        </div>
        <div class="prof-gear-slot" style="border-color:${aRarity.color};">
          ${getItemSvg(aDef?.id || '', 28)}
          <div><div class="slot-kind">Armor</div><strong style="color:${aRarity.color};">${escapeHtml(aDef?.name || 'None')}</strong></div>
        </div>
      </div>

      <div class="inv-section-label">Verified Trade History</div>
      <div class="prof-stats-grid">
        <div class="prof-stat-box"><span>Completed Trades</span><strong style="color:#4ade80;">${ts.completed || 0}</strong></div>
        <div class="prof-stat-box"><span>Cancelled Trades</span><strong style="color:#fbbf24;">${ts.cancelled || 0}</strong></div>
        <div class="prof-stat-box" style="grid-column:span 2;"><span>Trade Restrictions</span><strong>${escapeHtml(ts.restrictions || 'None')}</strong></div>
      </div>

      <div id="prof-actions" class="prof-actions"></div>
    `;

    const act = profBodyEl.querySelector('#prof-actions');
    if (!isMe) {
      const addBtn = document.createElement('button');
      addBtn.className = 'hud-btn primary'; addBtn.textContent = 'Add Friend';
      addBtn.onclick = () => sendWs({ type: 'social_friends', action: 'request', targetAccountId: p.accountId });

      const ptyBtn = document.createElement('button');
      ptyBtn.className = 'hud-btn'; ptyBtn.textContent = 'Invite Party';
      ptyBtn.onclick = () => sendWs({ type: 'social_party', action: 'invite', targetAccountId: p.accountId });

      const pmBtn = document.createElement('button');
      pmBtn.className = 'hud-btn'; pmBtn.textContent = 'Whisper';
      pmBtn.onclick = () => { closeProfileModal(); closeSocialMenu(); startWhisper(p.username); };

      act.append(addBtn, ptyBtn, pmBtn);

      if (sameServerRp) {
        const trdBtn = document.createElement('button');
        trdBtn.className = 'hud-btn unready'; trdBtn.textContent = 'Direct Trade';
        trdBtn.onclick = () => { closeProfileModal(); closeSocialMenu(); onTradeRequest?.(sameServerRp.id); };
        act.appendChild(trdBtn);
      }

      const muteBtn = document.createElement('button');
      muteBtn.className = 'hud-btn'; muteBtn.textContent = isMuted ? 'Unmute Chat' : 'Mute Chat';
      muteBtn.onclick = () => {
        const key = (p.username || '').toLowerCase();
        if (mutedUsers.has(key)) mutedUsers.delete(key); else mutedUsers.add(key);
        saveMutedSet(mutedUsers);
        renderProfileModal(p);
      };

      const blkBtn = document.createElement('button');
      blkBtn.className = 'hud-btn'; blkBtn.textContent = isBlocked ? 'Unblock' : 'Block';
      blkBtn.onclick = () => {
        sendWs({ type: 'social_friends', action: isBlocked ? 'unblock' : 'block', targetAccountId: p.accountId });
        closeProfileModal();
      };

      const repBtn = document.createElement('button');
      repBtn.className = 'hud-btn'; repBtn.textContent = 'Report';
      repBtn.onclick = () => {
        sendWs({ type: 'chat_report', targetUsername: p.username });
        onToast?.(`Reported ${p.username}.`, '#f87171');
      };

      act.append(muteBtn, blkBtn, repBtn);
    }

    profileOpen = true;
    profileMenuEl.classList.remove('hidden');
    onModalChange?.();
  }

  function openProfileByQuery({ targetAccountId = '', username = '' }) {
    sendWs({ type: 'social_profile', targetAccountId, username });
  }

  function closeProfileModal() {
    profileOpen = false;
    profileMenuEl.classList.add('hidden');
    onModalChange?.();
  }

  function openSocialMenu(tab = 'friends') {
    activeTab = tab;
    socialOpen = true;
    socialMenuEl.classList.remove('hidden');
    setSocialMsg('');
    sendWs({ type: 'social_friends', action: 'list' });
    sendWs({ type: 'social_party', action: 'info' });
    sendWs({ type: 'social_guild', action: 'info' });
    if (tab === 'finder') sendWs({ type: 'social_party', action: 'finder_list' });
    renderSocialTab();
    onModalChange?.();
  }

  function closeSocialMenu() {
    socialOpen = false;
    socialMenuEl.classList.add('hidden');
    onModalChange?.();
  }

  closeSocialBtn.addEventListener('click', closeSocialMenu);
  closeProfileBtn.addEventListener('click', closeProfileModal);

  function handleServerMessage(msg) {
    if (!msg?.type) return false;

    if (msg.type === 'social_init') {
      if (msg.friends) friendsData = msg.friends;
      partyData = msg.party || null;
      guildData = msg.guild || null;
      renderPartyHUD();
      if (socialOpen) renderSocialTab();
      return true;
    }
    if (msg.type === 'chat_msg') {
      appendChatLine(msg);
      return true;
    }
    if (msg.type === 'chat_system') {
      appendChatLine({ system: true, text: msg.text, color: '#fbbf24' });
      return true;
    }
    if (msg.type === 'world_announce') {
      appendChatLine({ system: true, text: `★ ${msg.text}`, color: msg.color || '#fde047' });
      pushToast(`<strong style="color:${msg.color || '#fde047'};">★ ${escapeHtml(msg.text)}</strong>`, msg.color || '#fde047', 8500);
      return true;
    }
    if (msg.type === 'friends_sync') {
      if (msg.friends) friendsData = msg.friends;
      if (msg.error) setSocialMsg(msg.error, true);
      else if (msg.message || msg.notice) {
        setSocialMsg(msg.message || msg.notice, false);
        if (msg.notice) pushToast(escapeHtml(msg.notice), '#4ade80', 5500);
      }
      if (socialOpen) renderSocialTab();
      return true;
    }
    if (msg.type === 'friend_request') {
      if (msg.friends) friendsData = msg.friends;
      const t = pushToast(
        `<strong>Friend Request</strong> from <strong>${escapeHtml(msg.fromUsername)}</strong>` +
        `<div class="toast-btn-row"><button class="inv-action-btn use t-acc">Accept</button><button class="inv-action-btn drop t-dec">Decline</button></div>`,
        '#38bdf8',
        15000
      );
      t.el.querySelector('.t-acc').onclick = () => { sendWs({ type: 'social_friends', action: 'accept', targetAccountId: msg.fromAccountId }); t.remove(); };
      t.el.querySelector('.t-dec').onclick = () => { sendWs({ type: 'social_friends', action: 'decline', targetAccountId: msg.fromAccountId }); t.remove(); };
      if (socialOpen) renderSocialTab();
      return true;
    }
    if (msg.type === 'friend_online') {
      pushToast(`<span style="color:#4ade80;">●</span> Friend <strong>${escapeHtml(msg.username)}</strong> is online (${escapeHtml(msg.serverName || 'Online')})`, '#4ade80', 5500);
      return true;
    }
    if (msg.type === 'party_sync' || msg.type === 'party_response') {
      if (msg.party !== undefined) partyData = msg.party;
      if (Array.isArray(msg.listings)) finderListings = msg.listings;
      if (msg.error) setSocialMsg(msg.error, true);
      else if (msg.message) setSocialMsg(msg.message, false);
      if (msg.reason) appendChatLine({ system: true, text: msg.reason, color: '#60a5fa' });
      renderPartyHUD();
      if (socialOpen) renderSocialTab();
      return true;
    }
    if (msg.type === 'party_invite') {
      const t = pushToast(
        `<strong>Party Invite</strong> from <strong>${escapeHtml(msg.fromUsername)}</strong>${msg.goal ? ` (${escapeHtml(msg.goal)})` : ''}` +
        `<div class="toast-btn-row"><button class="inv-action-btn use t-acc">Join Party</button><button class="inv-action-btn drop t-dec">Decline</button></div>`,
        '#60a5fa',
        16000
      );
      t.el.querySelector('.t-acc').onclick = () => { sendWs({ type: 'social_party', action: 'accept', partyId: msg.partyId }); t.remove(); };
      t.el.querySelector('.t-dec').onclick = () => t.remove();
      return true;
    }
    if (msg.type === 'guild_sync' || msg.type === 'guild_response') {
      if (msg.guild !== undefined) guildData = msg.guild;
      if (msg.error) setSocialMsg(msg.error, true);
      else if (msg.message) setSocialMsg(msg.message, false);
      if (socialOpen) renderSocialTab();
      return true;
    }
    if (msg.type === 'guild_invite') {
      const t = pushToast(
        `<strong>Guild Invite:</strong> [${escapeHtml(msg.guildTag)}] ${escapeHtml(msg.guildName)} (from ${escapeHtml(msg.fromUsername)})` +
        `<div class="toast-btn-row"><button class="inv-action-btn use t-acc">Join Guild</button><button class="inv-action-btn drop t-dec">Decline</button></div>`,
        '#c084fc',
        16000
      );
      t.el.querySelector('.t-acc').onclick = () => { sendWs({ type: 'social_guild', action: 'accept', guildId: msg.guildId }); t.remove(); };
      t.el.querySelector('.t-dec').onclick = () => t.remove();
      return true;
    }
    if (msg.type === 'profile_data') {
      if (msg.ok && msg.profile) renderProfileModal(msg.profile);
      else setSocialMsg(msg.error || 'Player not found.', true);
      return true;
    }
    return false;
  }

  function setHudVisible(visible) {
    chatShellEl.classList.toggle('hidden', !visible);
    if (!visible) {
      partyHudEl.classList.add('hidden');
    } else {
      syncChatUIState();
      renderPartyHUD();
    }
  }

  function focusChatInput() {
    if (chatDisabled) return false;
    chatCollapsed = false;
    unreadMentions = 0;
    syncChatUIState();
    chatInputEl.focus();
    return true;
  }

  return {
    openSocialMenu,
    closeSocialMenu,
    closeProfileModal,
    openProfileByQuery,
    handleServerMessage,
    setHudVisible,
    renderPartyHUD,
    focusChatInput,
    pushToast,
    appendSystemMsg: (text, color = '#fbbf24') => appendChatLine({ system: true, text, color }),
    isChatFocused: () => document.activeElement === chatInputEl,
    isModalOpen: () => socialOpen || profileOpen,
    getParty: () => partyData,
    getGuildTag: () => guildData?.tag || '',
  };
}
