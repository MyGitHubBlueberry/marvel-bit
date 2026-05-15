import { socket } from './api.js';
import { gameState } from './state.js';
import { renderState, handleGameEvent, resetTimer, showOverlay, showStatusMsg, hideStatusMsg, elements } from './ui.js';
import { initDragAndDrop } from './drag.js';

socket.on('connect', () => {
    socket.emit('check_status');
});

socket.on('restore_game', (state) => {
    renderState(state);
    resetTimer();
});

socket.on('game_update', (data) => {
    if (data.state) {
        renderState(data.state);
        resetTimer();
    }
    if (data.event) handleGameEvent(data.event);
});

socket.on('match_forfeited', (msg) => {
    clearInterval(gameState.timerInterval);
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

elements.endTurnBtn.addEventListener('click', () => {
    if (elements.endTurnBtn.disabled) return;
    socket.emit('end_turn');
    elements.endTurnBtn.disabled = true;
});

elements.backBtn.addEventListener('click', () => {
    socket.emit('leave_game');
    window.location.href = '/';
});

document.addEventListener('DOMContentLoaded', () => {
    initDragAndDrop();
});