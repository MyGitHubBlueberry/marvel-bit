import { socket } from './api.js';
import { gameState } from './state.js';
import { renderState, handleGameEvent, resetTimer, showOverlay, elements, spawnMessage, togglePauseOverlay, updateReplaceUi } from './ui.js';
import { initDragAndDrop } from './drag.js';

const _playLaugh = () => typeof playLaugh === 'function' && playLaugh();

function canReplaceCard(state) {
    return Boolean(state?.myTurn && state?.me?.canReplaceCard);
}

function setReplaceSelection(cardId) {
    gameState.selectedCardId = cardId;
    elements.selfHand.querySelectorAll('.battle-card').forEach(el => {
        const currentId = Number(el.dataset.cardId);
        el.classList.toggle('battle-card--replace-selected', currentId === cardId);
    });
}

function clearReplaceSelection() {
    gameState.selectedCardId = null;
    elements.selfHand.querySelectorAll('.battle-card--replace-selected').forEach(el => {
        el.classList.remove('battle-card--replace-selected');
    });
}

function enterReplaceMode() {
    gameState.isReplaceMode = true;
}

function exitReplaceMode() {
    gameState.isReplaceMode = false;
    clearReplaceSelection();
}

function showOfflineModal(statusText) {
    document.getElementById('server-offline-modal').hidden = false;
    const el = document.getElementById('reconnect-status');
    if (el) el.firstChild.textContent = statusText;
}

socket.on('connect', () => {
    document.getElementById('server-offline-modal').hidden = true;
    socket.emit('check_status');
});

socket.on('disconnect', () => {
    showOfflineModal('Reconnecting');
});

socket.on('connect_error', () => {
    showOfflineModal('Reconnecting');
});

socket.on('reconnect_attempt', (attempt) => {
    showOfflineModal(`Attempt ${attempt}`);
});

socket.on('no_session', () => {
    socket.disconnect();
    window.location.href = '/login';
});

socket.on('restore_menu', () => {
    socket.disconnect();
    window.location.href = '/';
});

socket.on('restore_game', (state) => {
    renderState(state);
    resetTimer(state.timerSecondsLeft, state.isPaused);
    if (!canReplaceCard(state)) {
        exitReplaceMode();
    }
});

socket.on('game_update', (data) => {
    if (data.state) {
        renderState(data.state);
        resetTimer(data.state.timerSecondsLeft, data.state.isPaused);
        if (!canReplaceCard(data.state)) {
            exitReplaceMode();
        }
    }
    if (data.event) handleGameEvent(data.event);
});

socket.on('match_forfeited', (msg) => {
    clearInterval(gameState.timerInterval);
    togglePauseOverlay(false);
    showOverlay('MATCH OVER', msg);
});

socket.on('opponent_disconnected', (msg) => {
    clearInterval(gameState.timerInterval);
    togglePauseOverlay(true);
    resetTimer(gameState.current?.timerSecondsLeft, true);
});

socket.on('opponent_returned', () => {
    togglePauseOverlay(false);
});

socket.on('error_msg', async msg => {
    await spawnMessage('Server error', msg, 3000);
});

elements.endTurnBtn.addEventListener('click', () => {
    if (elements.endTurnBtn.disabled) return;
    exitReplaceMode();
    socket.emit('end_turn');
    elements.endTurnBtn.disabled = true;
});

elements.abilityBtn.addEventListener('click', () => {
    const state = gameState.current;
    if (!state) return;

    const ability = state.me.active;
    const cd = state.me.turnsTillActiveAbility;
    const canUse = state.myTurn && !state.me.isActiveAbilityUsed && cd <= 0 && state.me.mana >= ability.cost;

    if (gameState.isTargetingAbility) {
        gameState.isTargetingAbility = false;
        renderState(state);
        return;
    }

    if (!canUse) return;

    if (ability.target_type === 'NONE') {
        socket.emit('activate_ability');
    } else {
        gameState.isTargetingAbility = true;
        gameState.abilityTargetType = ability.target_type;
        renderState(state);
    }
});

elements.deckPile.addEventListener('click', () => {
    const state = gameState.current;
    if (!state) return;

    if (!canReplaceCard(state)) {
        exitReplaceMode();
        updateReplaceUi(state);
        return;
    }

    if (!gameState.isReplaceMode) {
        enterReplaceMode();
        updateReplaceUi(state);
        return;
    }

    if (gameState.selectedCardId !== null) {
        socket.emit('replace_card', { cardId: gameState.selectedCardId });
        exitReplaceMode();
        updateReplaceUi(state);
    } else {
        exitReplaceMode();
        updateReplaceUi(state);
    }
});

elements.selfHand.addEventListener('click', event => {
    const state = gameState.current;
    if (!canReplaceCard(state) || !gameState.isReplaceMode) return;

    const cardEl = event.target.closest('.battle-card');
    if (!cardEl || !cardEl.closest('#self-hand')) return;

    const cardId = Number(cardEl.dataset.cardId);
    if (!Number.isInteger(cardId)) return;

    if (gameState.selectedCardId === cardId) {
        clearReplaceSelection();
        updateReplaceUi(state);
        return;
    }

    setReplaceSelection(cardId);
    updateReplaceUi(state);
});

const leaveConfirmModal = document.getElementById('leave-confirm-modal');

leaveConfirmModal.querySelector('.leave-confirm-yes').addEventListener('click', () => {
    socket.emit('leave_game');
    window.location.href = '/';
});

leaveConfirmModal.querySelector('.leave-confirm-no').addEventListener('click', () => {
    leaveConfirmModal.hidden = true;
});

function leaveGame() {
    const isOngoing = gameState.current?.status === 'ONGOING';
    if (isOngoing) {
        leaveConfirmModal.hidden = false;
        return;
    }
    socket.emit('leave_game');
    window.location.href = '/';
}

elements.backBtn.addEventListener('click', () => {
    socket.emit('leave_game');
    window.location.href = '/';
});

document.getElementById('leave-game-btn').addEventListener('click', leaveGame);

document.getElementById('laugh-btn').addEventListener('click', () => {
    socket.emit('send_laugh');
    _playLaugh();
});

socket.on('opponent_laughed', () => {
    _playLaugh();
});

document.addEventListener('DOMContentLoaded', () => {
    initDragAndDrop();
});
