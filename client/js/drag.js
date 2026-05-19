import { gameState } from './state.js';
import { socket } from './api.js';
import { elements, showStatusMsg, applyHandRotation } from './ui.js';

export function initDragAndDrop() {
    let dragOrigin = null;
    let dragType = null;

    const svgNS = "http://www.w3.org/2000/svg";
    const dragSvg = document.createElementNS(svgNS, 'svg');
    dragSvg.style.cssText = 'position:fixed; top:0; left:0; width:100%; height:100%; pointer-events:none; z-index:999; display:none;';
    dragSvg.innerHTML = `
        <defs>
            <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
                <polygon points="0 0, 10 3.5, 0 7" fill="#f87171"/>
            </marker>
        </defs>
        <path id="drag-arrow-path" stroke="#f87171" stroke-width="4" fill="none" marker-end="url(#arrowhead)"/>
    `;
    document.body.appendChild(dragSvg);
    const dragPath = dragSvg.querySelector('#drag-arrow-path');

    document.addEventListener('pointerdown', (e) => {
        if (gameState.isTargetingAbility) {
            const validTarget = e.target.closest('.battle-card--valid-target');
            if (validTarget) {
                socket.emit('activate_ability', { targetId: Number(validTarget.dataset.cardId) });
                gameState.isTargetingAbility = false;
                import('./ui.js').then(ui => ui.renderState(gameState.current));
                return;
            }
            if (!e.target.closest('#ability-btn')) {
                gameState.isTargetingAbility = false;
                import('./ui.js').then(ui => ui.renderState(gameState.current));
            }
            return;
        }

        if (!gameState.current || !gameState.current.myTurn) return;
        if (gameState.isReplaceMode) return;

        const cardEl = e.target.closest('.battle-card');
        if (!cardEl) return;

        if (cardEl.classList.contains('battle-card--exhausted')) return;

        if (cardEl.closest('#self-hand')) {
            const cost = Number(cardEl.dataset.cost);
            if (!isNaN(cost) && cost > gameState.current.me.mana) return;
            dragType = 'hand';
        } else if (cardEl.closest('#self-desk')) {
            dragType = 'attack';
        } else {
            return;
        }

        gameState.draggedCardEl = cardEl;
        dragOrigin = { x: e.clientX, y: e.clientY };

        if (dragType === 'hand') {
            const rect = cardEl.getBoundingClientRect();
            cardEl.style.position = 'fixed';
            cardEl.style.zIndex = '1000';
            cardEl.style.left = rect.left + 'px';
            cardEl.style.top = rect.top + 'px';
            cardEl.style.margin = '0';
            cardEl.style.transform = 'none';
            cardEl.classList.add('battle-card--hand--drag');

            dragOrigin.offsetX = e.clientX - rect.left;
            dragOrigin.offsetY = e.clientY - rect.top;
        } else if (dragType === 'attack') {
            const rect = cardEl.getBoundingClientRect();
            dragOrigin.centerX = rect.left + rect.width / 2;
            dragOrigin.centerY = rect.top + rect.height / 2;
            dragSvg.style.display = 'block';
            updateArrow(e.clientX, e.clientY);
            cardEl.classList.add('battle-card--active');

            if (elements.oppZone) elements.oppZone.classList.remove('battle-zone--waiting');
        }
    });

    document.addEventListener('pointermove', (e) => {
        if (!gameState.draggedCardEl) return;

        if (dragType === 'hand') {
            gameState.draggedCardEl.style.left = (e.clientX - dragOrigin.offsetX) + 'px';
            gameState.draggedCardEl.style.top = (e.clientY - dragOrigin.offsetY) + 'px';
        } else if (dragType === 'attack') {
            updateArrow(e.clientX, e.clientY);

            document.querySelectorAll('.battle-card--target, .opp-zone--targetable').forEach(el => {
                el.classList.remove('battle-card--target', 'opp-zone--targetable');
            });

            const elemBelow = document.elementFromPoint(e.clientX, e.clientY);
            if (elemBelow) {
                const oppCard = elemBelow.closest('#opp-desk .battle-card');
                const oppZoneArea = elemBelow.closest('#opp-zone');

                if (oppCard) {
                    oppCard.classList.add('battle-card--target');
                } else if (oppZoneArea && gameState.current.opponent.desk.length === 0) {
                    oppZoneArea.classList.add('opp-zone--targetable');
                }
            }
        }
    });

    document.addEventListener('pointerup', (e) => {
        if (!gameState.draggedCardEl) return;

        document.querySelectorAll('.battle-card--target, .opp-zone--targetable').forEach(el => {
            el.classList.remove('battle-card--target', 'opp-zone--targetable');
        });

        if (dragType === 'hand') {
            const elemBelow = document.elementFromPoint(e.clientX, e.clientY);

            if (elemBelow && elemBelow.closest('#self-desk')) {
                socket.emit('play_card', { cardId: Number(gameState.draggedCardEl.dataset.cardId) });
                gameState.draggedCardEl.style.position = '';
                gameState.draggedCardEl.style.left = '';
                gameState.draggedCardEl.style.top = '';
                gameState.draggedCardEl.style.zIndex = '';
                gameState.draggedCardEl.style.margin = '';
            } else {
                gameState.draggedCardEl.style.position = '';
                gameState.draggedCardEl.style.left = '';
                gameState.draggedCardEl.style.top = '';
                gameState.draggedCardEl.style.zIndex = '';
                gameState.draggedCardEl.style.margin = '';
                gameState.draggedCardEl.style.transform = '';

                const hand = elements.selfHand;
                const cards = Array.from(hand.querySelectorAll('.battle-card'));
                const idx = cards.indexOf(gameState.draggedCardEl);
                if (idx !== -1) applyHandRotation(gameState.draggedCardEl, idx, cards.length);
            }
            gameState.draggedCardEl.classList.remove('battle-card--hand--drag');
        } else if (dragType === 'attack') {
            dragSvg.style.display = 'none';
            gameState.draggedCardEl.classList.remove('battle-card--active');

            if (elements.oppZone && gameState.current.myTurn) {
                elements.oppZone.classList.add('battle-zone--waiting');
            }

            const elemBelow = document.elementFromPoint(e.clientX, e.clientY);
            if (elemBelow) {
                const oppCard = elemBelow.closest('#opp-desk .battle-card');
                const oppZoneArea = elemBelow.closest('#opp-zone');

                if (oppCard) {
                    socket.emit('attack_card', {
                        attackerCardId: Number(gameState.draggedCardEl.dataset.cardId),
                        targetCardId: Number(oppCard.dataset.cardId)
                    });
                } else if (oppZoneArea) {
                    socket.emit('attack_opponent', { attackerCardId: Number(gameState.draggedCardEl.dataset.cardId) });
                }
            }
        }

        gameState.draggedCardEl = null;
        dragType = null;
    });

    function updateArrow(x, y) {
        const startX = dragOrigin.centerX;
        const startY = dragOrigin.centerY;
        const cpX = startX + (x - startX) * 0.5;
        const cpY = startY + (y - startY) * 0.5 - 100;
        dragPath.setAttribute('d', `M ${startX} ${startY} Q ${cpX} ${cpY} ${x} ${y}`);
    }
}
