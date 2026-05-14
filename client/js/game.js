const socket = io();

let currentState = null;
let selectedAttackerCardId = null;
let timerInterval = null;

const oppAvatar = document.getElementById('opp-avatar');
const oppHp = document.getElementById('opp-hp');
const oppHand = document.getElementById('opp-hand');
const oppDesk = document.getElementById('opp-desk');
const oppZone = document.getElementById('opp-zone');
const selfDesk = document.getElementById('self-desk');
const selfHand = document.getElementById('self-hand');
const selfHp = document.getElementById('self-hp');
const selfMana = document.getElementById('self-mana');
const deckCount = document.getElementById('deck-count');
const turnStatus = document.getElementById('turn-status');
const timerEl = document.getElementById('timer');
const endTurnBtn = document.getElementById('end-turn-btn');
const overlay = document.getElementById('game-overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayMsg = document.getElementById('overlay-msg');
const statusMsg = document.getElementById('status-msg');
const backBtn = document.getElementById('back-to-menu-btn');

socket.on('connect', () => {
    socket.emit('check_status');
});

socket.on('restore_game', (state) => {
    renderState(state);
});

socket.on('game_update', (data) => {
    if (data.state) renderState(data.state);
});

socket.on('match_forfeited', (msg) => {
    clearInterval(timerInterval);
    showOverlay('MATCH OVER', msg);
});

socket.on('opponent_disconnected', (msg) => {
    showStatusMsg(msg);
});

socket.on('opponent_returned', () => {
    hideStatusMsg();
});

socket.on('error_msg', (msg) => {
    showStatusMsg(msg, 2500);
});

endTurnBtn.addEventListener('click', () => {
    if (endTurnBtn.disabled) return;
    socket.emit('end_turn');
    endTurnBtn.disabled = true;
});

backBtn.addEventListener('click', () => {
    socket.emit('leave_game');
    window.location.href = '/';
});

oppDesk.addEventListener('click', (e) => {
    if (!selectedAttackerCardId) return;
    const cardEl = e.target.closest('.battle-card');
    if (!cardEl) return;
    socket.emit('attack_card', {
        attackerCardId: selectedAttackerCardId,
        targetCardId: Number(cardEl.dataset.cardId)
    });
    selectedAttackerCardId = null;
});

oppZone.addEventListener('click', (e) => {
    if (!selectedAttackerCardId) return;
    if (e.target.closest('.battle-card')) return;
    socket.emit('attack_opponent', { attackerCardId: selectedAttackerCardId });
    selectedAttackerCardId = null;
});

function renderState(state) {
    currentState = state;
    selectedAttackerCardId = null;

    renderAvatar(oppAvatar, state.opponent.name, state.opponent.avatarFilename);
    oppHp.textContent = `❤ ${state.opponent.hp}`;
    renderOppHand(state.opponent.handSize);
    renderDesk(oppDesk, state.opponent.desk, false);

    selfHp.textContent = `❤ ${state.me.hp}`;
    selfMana.textContent = `🪙 ${state.me.mana}`;
    renderDesk(selfDesk, state.me.desk, true);
    renderHand(selfHand, state.me.hand);

    deckCount.textContent = `${state.cardsLeftInDeck} cards left`;
    const myTurn = state.myTurn;
    turnStatus.textContent = myTurn ? 'YOUR TURN' : "OPP. TURN";
    turnStatus.className = `battle-status ${myTurn ? 'battle-status--yours' : 'battle-status--theirs'}`;
    endTurnBtn.disabled = !myTurn;

    resetTimer();

    if (state.status === 'FINISHED') {
        clearInterval(timerInterval);
        const won = state.winnerId === state.me.userId;
        showOverlay(won ? 'YOU WIN!' : 'YOU LOSE!');
    }
}

function renderAvatar(el, name, avatarFilename) {
    el.innerHTML = '';
    if (avatarFilename) {
        const img = document.createElement('img');
        img.src = `/public/dynamic/avatars/${avatarFilename}`;
        img.alt = name || '?';
        el.appendChild(img);
    } else {
        el.textContent = name && name.length ? name[0].toUpperCase() : '?';
    }
}

function renderOppHand(handSize) {
    oppHand.innerHTML = '';
    for (let i = 0; i < handSize; i++) {
        const back = document.createElement('div');
        back.className = 'opp-card-back';
        oppHand.appendChild(back);
    }
}

function renderDesk(container, cards, isSelf) {
    container.innerHTML = '';
    if (!cards || cards.length === 0) {
        const ph = document.createElement('span');
        ph.className = 'desk-placeholder';
        ph.textContent = isSelf ? 'your field' : 'opponent field';
        container.appendChild(ph);
        return;
    }
    cards.forEach(card => {
        const el = buildCard(card, isSelf ? 'desk' : 'opp-desk');
        if (isSelf) {
            el.addEventListener('click', () => onSelfDeskCardClick(card.id));
        }
        container.appendChild(el);
    });
}

function renderHand(container, cards) {
    container.innerHTML = '';
    if (!cards) return;
    cards.forEach(card => {
        const el = buildCard(card, 'hand');
        el.addEventListener('click', () => onHandCardClick(card.id));
        container.appendChild(el);
    });
}

function getTier(card) {
    const power = (card.hp || 0) + (card.atk || 0) + (card.def || 0) + (card.cost || 0);
    if (power >= 20) return 'legendary';
    if (power >= 14) return 'epic';
    if (power >= 10) return 'rare';
    return 'common';
}

function buildCard(card, type) {
    const tier = getTier(card);
    const el = document.createElement('article');
    el.className = `debug-card battle-card ${tier}`;
    if (type === 'hand') el.classList.add('battle-card--hand');
    el.dataset.cardId = card.id;

    el.innerHTML = `
        <div class="card-stat cost">${card.cost}</div>
        <div class="card-stat def">${card.def}</div>
        <div class="debug-card-name-wrap">
            <span class="debug-card-name">${card.name}</span>
        </div>
        <div class="debug-card-image-wrap">
            ${card.pictureUrl
                ? `<img class="debug-card-image" src="${card.pictureUrl}" alt="${card.name}">`
                : `<span style="font-size:1.5rem">?</span>`
            }
        </div>
        <div class="debug-card-stats">
            <div class="card-stat atk">${card.atk}</div>
            <div class="card-stat hp">${card.hp}</div>
        </div>
    `;
    return el;
}

function onHandCardClick(cardId) {
    if (!currentState || !currentState.myTurn) return;
    socket.emit('play_card', { cardId });
}

function onSelfDeskCardClick(cardId) {
    if (!currentState || !currentState.myTurn) return;
    if (selectedAttackerCardId === cardId) {
        selectedAttackerCardId = null;
    } else {
        selectedAttackerCardId = cardId;
    }
    updateSelectionHighlight();
}

function updateSelectionHighlight() {
    selfDesk.querySelectorAll('.battle-card').forEach(el => {
        const isSelected = Number(el.dataset.cardId) === selectedAttackerCardId;
        el.classList.toggle('battle-card--active', isSelected);
    });
    const hasAttacker = selectedAttackerCardId !== null;
    oppDesk.querySelectorAll('.battle-card').forEach(el => {
        el.classList.toggle('battle-card--target', hasAttacker);
    });
    oppZone.classList.toggle('opp-zone--targetable', hasAttacker);
}

function resetTimer() {
    clearInterval(timerInterval);
    let seconds = 30;
    timerEl.textContent = seconds;
    timerInterval = setInterval(() => {
        seconds--;
        timerEl.textContent = Math.max(seconds, 0);
        if (seconds <= 0) clearInterval(timerInterval);
    }, 1000);
}

function showOverlay(title, msg = '') {
    overlayTitle.textContent = title;
    overlayMsg.textContent = msg;
    overlay.hidden = false;
}

function showStatusMsg(msg, autoDismissMs = 0) {
    statusMsg.textContent = msg;
    statusMsg.hidden = false;
    if (autoDismissMs) setTimeout(hideStatusMsg, autoDismissMs);
}

function hideStatusMsg() {
    statusMsg.hidden = true;
    statusMsg.textContent = '';
}
