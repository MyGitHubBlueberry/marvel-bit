import { gameState } from './state.js';

let currentTimerId = null;

export const elements = {
    oppAvatar: document.getElementById('opp-avatar'),
    oppHp: document.getElementById('opp-hp'),
    oppHand: document.getElementById('opp-hand'),
    oppDesk: document.getElementById('opp-desk'),
    oppZone: document.getElementById('opp-zone'),
    selfAvatar: document.getElementById('self-avatar'),
    selfDesk: document.getElementById('self-desk'),
    selfHand: document.getElementById('self-hand'),
    selfHp: document.getElementById('self-hp'),
    selfMana: document.getElementById('self-mana'),
    deckCount: document.getElementById('deck-count'),
    deckSelected: document.getElementById('deck-selected'),
    deckPile: document.querySelector('.deck-pile'),
    turnStatus: document.getElementById('turn-status'),
    timerEl: document.getElementById('timer'),
    endTurnBtn: document.getElementById('end-turn-btn'),
    overlay: document.getElementById('game-overlay'),
    overlayTitle: document.getElementById('overlay-title'),
    overlayMsg: document.getElementById('overlay-msg'),
    statusMsg: document.getElementById('status-msg'),
    backBtn: document.getElementById('back-to-menu-btn'),
    oppName: document.getElementById('opp-name'),
    abilityName: document.getElementById('ability-name'),
    abilityCost: document.getElementById('ability-cost'),
    abilityBtn: document.getElementById('ability-btn'),
    abilityCooldown: document.getElementById('ability-cooldown'),
    pauseOverlay: document.getElementById('pause-overlay')
};

export function togglePauseOverlay(isPaused) {
    if (elements.pauseOverlay) elements.pauseOverlay.hidden = !isPaused;
}

const COIN_TOSS_DURATION = 3000;
const CARD_DRAW_STAGGER = 200;

function getDrawDelay(index) {
    let delay = index * CARD_DRAW_STAGGER;
    if (gameState.justTossedCoin) delay += COIN_TOSS_DURATION;
    return delay;
}

function isReplaceAvailable(state) {
    return Boolean(state?.myTurn && state?.me?.canReplaceCard);
}

function syncReplaceSelection(state) {
    const cards = Array.from(elements.selfHand.querySelectorAll('.battle-card'));
    const canReplace = isReplaceAvailable(state);

    if (!canReplace || gameState.selectedCardId === null) {
        if (!canReplace) gameState.selectedCardId = null;
        cards.forEach(card => card.classList.remove('battle-card--replace-selected'));
        return;
    }

    let selectedExists = false;
    cards.forEach(card => {
        const isSelected = Number(card.dataset.cardId) === gameState.selectedCardId;
        card.classList.toggle('battle-card--replace-selected', isSelected);
        if (isSelected) selectedExists = true;
    });

    if (!selectedExists) {
        gameState.selectedCardId = null;
        cards.forEach(card => card.classList.remove('battle-card--replace-selected'));
    }
}

export function updateReplaceUi(state) {
    const canReplace = isReplaceAvailable(state);
    elements.deckPile.classList.toggle('deck-card-back--replaceable', canReplace);
    elements.deckPile.classList.toggle('deck-pile--replace-mode', canReplace && gameState.isReplaceMode);
    syncReplaceSelection(state);

    let replaceHint = '';
    if (canReplace && !gameState.isReplaceMode) {
        replaceHint = 'CLICK TO REPLACE';
    } else if (canReplace && gameState.isReplaceMode && gameState.selectedCardId === null) {
        replaceHint = 'CLICK A CARD';
    } else if (canReplace && gameState.isReplaceMode) {
        replaceHint = 'CLICK DECK AGAIN';
    }

    const selectedCardName = elements.selfHand
        .querySelector('.battle-card--replace-selected .debug-card-name')
        ?.textContent
        ?.trim() ?? '';

    elements.deckPile.dataset.replaceHint = replaceHint;
    elements.deckSelected.textContent = selectedCardName ? `SELECTED: ${selectedCardName}` : '';
    elements.deckPile.classList.toggle('deck-pile--has-selected', Boolean(selectedCardName));

    if (!canReplace) {
        elements.deckPile.title = 'Replacement is unavailable right now.';
    } else if (!gameState.isReplaceMode) {
        elements.deckPile.title = 'Click to enter replace mode.';
    } else if (gameState.selectedCardId === null) {
        elements.deckPile.title = 'Select a hand card first, then click deck again. Click deck now to cancel.';
    } else {
        elements.deckPile.title = 'Card selected. Click deck again to replace it.';
    }

    return canReplace;
}

export async function renderState(state) {
    const turnChanged = gameState.current && gameState.current.myTurn !== state.myTurn;
    gameState.current = state;
    togglePauseOverlay(state.isPaused);

    if (state.turnCount === 1 && !gameState.initialAnimationPlayed) {
        gameState.initialAnimationPlayed = true;
        gameState.justTossedCoin = true;
        try {

            await spawnMessage('COIN TOSS', state.myTurn ? 'YOU GO FIRST' : 'OPPONENT GOES FIRST', COIN_TOSS_DURATION);
        } catch (err) {
            console.error(err.message);
        }
        setTimeout(() => { gameState.justTossedCoin = false; }, COIN_TOSS_DURATION);
    }

    if (turnChanged) {
        playAnim(elements.turnStatus, 'anim-turn-change');
    }

    renderAvatar(elements.oppAvatar, state.opponent.name, state.opponent.avatarFilename);
    elements.oppName.textContent = state.opponent.name;
    elements.oppHp.textContent = `❤ ${state.opponent.hp}`;
    renderOppHand(state.opponent.handSize, state.opponent.hand);
    renderDesk(elements.oppDesk, state.opponent.desk, false);

    elements.selfHp.textContent = `❤ ${state.me.hp}`;
    elements.selfMana.textContent = `🪙 ${state.me.mana}/${state.me.maxMana}`;
    renderDesk(elements.selfDesk, state.me.desk, true);
    renderHand(elements.selfHand, state.me.hand);

    elements.deckCount.textContent = `${state.cardsLeftInDeck} cards left`;
    const canReplace = updateReplaceUi(state);
    const canPlayCardsFromHand = !gameState.isReplaceMode;

    elements.selfHand.querySelectorAll('.battle-card').forEach(el => {
        const cost = Number(el.dataset.cost);
        el.classList.toggle('battle-card--playable', canPlayCardsFromHand && state.myTurn && cost <= state.me.mana);
        el.classList.toggle('battle-card--replace-pickable', canReplace && gameState.isReplaceMode);
    });

    elements.turnStatus.textContent = state.myTurn ? 'YOUR TURN' : "OPP. TURN";
    elements.turnStatus.className = `battle-status ${state.myTurn ? 'battle-status--yours' : 'battle-status--theirs'}`;
    elements.endTurnBtn.disabled = !state.myTurn;

    const ability = state.me.active;
    elements.abilityName.textContent = ability.name;
    elements.abilityCost.textContent = `🪙 ${ability.cost}`;

    const cd = state.me.turnsTillActiveAbility;
    const canUse = state.myTurn && !state.me.isActiveAbilityUsed && cd <= 0 && state.me.mana >= ability.cost;

    elements.abilityBtn.disabled = !canUse && !gameState.isTargetingAbility;
    elements.abilityBtn.classList.toggle('ability-btn--ready', canUse && !gameState.isTargetingAbility);
    elements.abilityBtn.classList.toggle('ability-btn--targeting', gameState.isTargetingAbility);
    elements.abilityBtn.textContent = gameState.isTargetingAbility ? 'Cancel' : 'Activate';

    if (cd > 0) {
        elements.abilityCooldown.textContent = `Cooldown: ${cd} turns`;
    } else if (state.me.isActiveAbilityUsed) {
        elements.abilityCooldown.textContent = 'Used this turn';
    } else {
        elements.abilityCooldown.textContent = 'Ready';
    }

    if (gameState.isTargetingAbility) {
        const type = ability.target_type;
        const allCards = document.querySelectorAll('.battle-desk .battle-card');
        allCards.forEach(card => {
            const isOpponent = card.closest('.battle-desk--opponent');
            let valid = false;
            if (type === 'ENEMY_CARD' && isOpponent) valid = true;
            if (type === 'YOUR_CARD' && !isOpponent) valid = true;
            if (type === 'ANY_CARD') valid = true;
            card.classList.toggle('battle-card--valid-target', valid);
        });
    } else {
        document.querySelectorAll('.battle-card--valid-target').forEach(el => el.classList.remove('battle-card--valid-target'));
    }

    const oppZone = document.querySelector('.battle-zone--opponent');
    const selfZone = document.querySelector('.battle-zone--self');

    const isTargetingEnemy = gameState.isTargetingAbility && (ability.target_type === 'ENEMY_CARD' || ability.target_type === 'ANY_CARD');
    const oppWaiting = state.myTurn && !isTargetingEnemy;

    if (oppZone) oppZone.classList.toggle('battle-zone--waiting', oppWaiting);
    if (selfZone) selfZone.classList.toggle('battle-zone--waiting', !state.myTurn);

    if (state.status === 'FINISHED') {
        clearInterval(gameState.timerInterval);
        const won = state.winnerId === state.me.userId;
        showOverlay(won ? 'YOU WIN!' : 'YOU LOSE!');
    }

    const tooltipPassiveName = document.getElementById('tooltip-passive-name');
    const tooltipPassiveDesc = document.getElementById('tooltip-passive-desc');
    const tooltipActiveName = document.getElementById('tooltip-active-name');
    const tooltipActiveDesc = document.getElementById('tooltip-active-desc');
    if (tooltipPassiveName) tooltipPassiveName.textContent = state.me.passive.name;
    if (tooltipPassiveDesc) tooltipPassiveDesc.textContent = state.me.passive.description ?? '';
    if (tooltipActiveName) tooltipActiveName.textContent = state.me.active.name;
    if (tooltipActiveDesc) tooltipActiveDesc.textContent = state.me.active.description ?? '';
}

export function handleGameEvent(event) {
    const { action, animationData } = event;
    if (action === 'CARD_ATTACKED') {
        const attacker = document.querySelector(`[data-card-id="${animationData.attackerCardId}"]`);
        const target = document.querySelector(`[data-card-id="${animationData.targetCardId}"]`);
        if (attacker) {
            playAnim(attacker, 'anim-attack-up');
            if (animationData.receivedDmg > 0) spawnDamageFloater(attacker, `-${animationData.receivedDmg}`);
        }
        if (target) {
            playAnim(target, 'anim-damage');
            if (animationData.dealtDmg > 0) spawnDamageFloater(target, `-${animationData.dealtDmg}`);
        }
    } else if (action === 'OPPONENT_ATTACKED') {
        const attacker = document.querySelector(`[data-card-id="${animationData.attackerCardId}"]`);
        const target = animationData.attackerId === gameState.current.me.userId ? elements.oppAvatar : elements.selfAvatar;
        if (attacker) {
            playAnim(attacker, 'anim-attack-up');
            if (animationData.receivedDmg > 0) spawnDamageFloater(attacker, `-${animationData.receivedDmg}`);
        }
        if (target) {
            if (animationData.dodged) {
                spawnDamageFloater(target, 'MISS', '#facc15');
            } else {
                playAnim(target, 'anim-damage');
                if (animationData.dealtDmg > 0) spawnDamageFloater(target, `-${animationData.dealtDmg}`);
            }
        }
    } else if (action === 'ABILITY_ACTIVATED') {
        const source = animationData.userId === gameState.current.me.userId ? elements.selfAvatar : elements.oppAvatar;
        spawnDamageFloater(source, animationData.abilityName, '#a78bfa');

        if (animationData.abilityName === 'Cleric') {
            const zoneSelector = animationData.userId === gameState.current.me.userId ? '.battle-desk--self' : '.battle-desk--opponent';
            document.querySelectorAll(`${zoneSelector} .battle-card`).forEach(card => {
                playAnim(card, 'anim-heal');
                spawnDamageFloater(card, '+1 HP', '#4ade80');
            });
        } else if (animationData.abilityName === 'Alchemist') {
            playAnim(source, 'anim-heal');
            spawnDamageFloater(source, '+HP', '#4ade80');
        } else if (animationData.abilityName === 'Barbarian' && animationData.userId === gameState.current.me.userId) {
            renderDesk(elements.selfDesk, gameState.current.me.desk, true);
        }

        if (animationData.targetId) {
            const target = document.querySelector(`[data-card-id="${animationData.targetId}"]`);
            if (target) {
                if (animationData.abilityName === 'Healer') {
                    playAnim(target, 'anim-heal');
                    spawnDamageFloater(target, 'Healed!', '#4ade80');
                } else if (animationData.abilityName === 'Banshee') {
                    playAnim(target, 'anim-damage');
                    spawnDamageFloater(target, 'Broken!', '#a855f7');
                } else {
                    playAnim(target, 'anim-damage');
                }
            }
        }
    }
}

export function spawnDamageFloater(el, text, color = null) {
    const rect = el.getBoundingClientRect();
    const floater = document.createElement('div');
    floater.className = 'damage-floater';
    if (color) floater.style.color = color;
    floater.textContent = text;
    floater.style.left = (rect.left + rect.width / 2 - 20) + 'px';
    floater.style.top = (rect.top + rect.height / 2) + 'px';
    document.body.appendChild(floater);
    floater.onanimationend = () => floater.remove();
}


export function resetTimer(secondsLeft, isPaused = false) {
    clearInterval(gameState.timerInterval);

    if (secondsLeft !== undefined && secondsLeft !== null) {
        elements.timerEl.textContent = secondsLeft;
    }

    elements.timerEl.classList.toggle('timer--paused', isPaused);

    if (isPaused) return;

    let seconds = secondsLeft ?? 75;
    gameState.timerInterval = setInterval(() => {
        seconds--;
        elements.timerEl.textContent = Math.max(seconds, 0);
        if (seconds <= 0) clearInterval(gameState.timerInterval);
    }, 1000);
}

export function showOverlay(title, msg = '') {
    elements.overlayTitle.textContent = title;
    elements.overlayMsg.textContent = msg;
    elements.overlay.hidden = false;
}

export function showStatusMsg(msg, autoDismissMs = 0) {
    if (currentTimerId) {
        clearTimeout(currentTimerId);
    }
    elements.statusMsg.textContent = msg;
    elements.statusMsg.hidden = false;
    if (autoDismissMs) {
        currentTimerId = setTimeout(() => {
            hideStatusMsg();
            currentTimerId = null;
        }, autoDismissMs);
    }
}

export function hideStatusMsg() {
    elements.statusMsg.hidden = true;
    elements.statusMsg.textContent = '';
}

function playAnim(el, cls) {
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    el.addEventListener('animationend', () => el.classList.remove(cls), { once: true });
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

export function applyHandRotation(el, index, total) {
    const mid = (total - 1) / 2;
    const dist = index - mid;
    el.style.setProperty('--rot', `${dist * 5}deg`);
    el.style.setProperty('--ty', `${Math.abs(dist) * 4}px`);
}

function renderOppHand(handSize, hand) {
    const existing = Array.from(elements.oppHand.querySelectorAll('.battle-card'));
    const toKeep = new Set();

    if (hand) {
        let newCardCount = 0;
        hand.forEach((card, i) => {
            let el = existing.find(e => Number(e.dataset.cardId) === card.id);
            if (el) {
                toKeep.add(el);
            } else {
                el = buildCard(card, 'hand');
                el.classList.add('anim-card-draw');
                el.style.animationDelay = `${getDrawDelay(newCardCount++)}ms`;
                elements.oppHand.appendChild(el);
            }

            applyHandRotation(el, i, hand.length);
        });
    } else {
        const minHandLen = Math.min(existing.length, handSize)

        for (let i = 0; i < minHandLen; i++) {
            toKeep.add(existing[i]);
            applyHandRotation(existing[i], i, handSize);
        }

        for (let i = minHandLen; i < handSize; i++) {
            let el = document.createElement('div');
            el.className = 'opp-card-back battle-card battle-card--hand';
            el.innerHTML = `<div class="opp-card-back-inner"></div>`;
            el.classList.add('anim-card-draw');
            el.style.animationDelay = `${getDrawDelay(i - minHandLen)}ms`;
            elements.oppHand.appendChild(el);
            applyHandRotation(el, i, handSize);
        }
    }

    existing.forEach(e => {
        if (!toKeep.has(e)) e.remove();
    });
}

function renderDesk(container, cards, isSelf) {
    const existing = Array.from(container.querySelectorAll('.battle-card'));
    const toKeep = new Set();

    if (!cards || cards.length === 0) {
        container.innerHTML = '';
        const ph = document.createElement('span');
        ph.className = 'desk-placeholder';
        ph.textContent = isSelf ? 'your field' : 'opponent field';
        container.appendChild(ph);
        return;
    }

    const ph = container.querySelector('.desk-placeholder');
    if (ph) ph.remove();

    cards.forEach(card => {
        let el = existing.find(e => Number(e.dataset.cardId) === card.id);
        if (el) {
            toKeep.add(el);
            updateCardStats(el, card, isSelf);
        } else {
            el = buildCard(card, isSelf ? 'desk' : 'opp-desk');
            container.appendChild(el);
            toKeep.add(el);
        }
    });

    existing.forEach(e => {
        if (!toKeep.has(e)) e.remove();
    });
}


function updateCardStats(el, card, isSelfDesk = false) {
    const updateStat = (selector, val) => {
        const statEl = el.querySelector(selector);
        if (statEl && Number(statEl.textContent) !== val) {
            statEl.textContent = val;
            statEl.parentElement.classList.remove('stat-pulse');
            void statEl.parentElement.offsetWidth;
            statEl.parentElement.classList.add('stat-pulse');
        }
    };

    const displayAtk = card.atk + Math.trunc((card.attackBonus || 0) * card.atk);
    updateStat('.hp', card.hp);
    updateStat('.atk', displayAtk);
    updateStat('.def', card.def);
    updateStat('.cost', card.cost);
    el.dataset.cost = card.cost;

    const atkEl = el.querySelector('.atk');
    if (atkEl) atkEl.classList.toggle('stat-buffed', card.attackBonus > 0);

    const costEl = el.querySelector('.cost');
    if (costEl) costEl.classList.toggle('cost-discounted', card.cost < card.baseCost);

    if (card.isFrozen || (isSelfDesk && card.hasAttackedThisTurn && !card.hasAdditionalAttack)) {
        el.classList.add('battle-card--exhausted');
    } else {
        el.classList.remove('battle-card--exhausted');
    }

    el.classList.toggle('battle-card--frozen', !!card.isFrozen);
    el.classList.toggle('battle-card--barbarian', (card.attackBonus || 0) > 0);
    el.classList.toggle('battle-card--assassin', !!card.canAttackOpponentDirectly);
    el.classList.toggle('battle-card--brute', !!card.ignoreShields);
    el.classList.toggle('battle-card--berserker', !!card.hasAdditionalAttack);
}



function renderHand(container, cards) {
    const existing = Array.from(container.querySelectorAll('.battle-card'));
    const toKeep = new Set();
    let newCardCount = 0;

    if (!cards) cards = [];

    cards.forEach((card, i) => {
        let el = existing.find(e => Number(e.dataset.cardId) === card.id);
        if (el) {
            updateCard(el, card);
            toKeep.add(el);
        } else {
            el = buildCard(card, 'hand');
            el.classList.add('anim-card-draw');
            el.style.animationDelay = `${getDrawDelay(newCardCount++)}ms`;

            container.appendChild(el);
            toKeep.add(el);
        }

        if (gameState.draggedCardEl !== el) {
            el.style.position = '';
            el.style.left = '';
            el.style.top = '';
            el.style.zIndex = '';
            el.style.margin = '';
        }

        applyHandRotation(el, i, cards.length);
    });

    existing.forEach(e => {
        if (!toKeep.has(e)) e.remove();
    });
}

function getTier(card) {
    const power = (card.hp || 0) + (card.atk || 0) + (card.def || 0) + (card.cost || 0);
    if (power >= 20) return 'legendary';
    if (power >= 14) return 'epic';
    if (power >= 10) return 'rare';
    return 'common';
}

function updateCard(el, card) {
    el.dataset.cost = card.cost;
    const costElement = el.querySelector('.cost');
    if (costElement) {
        costElement.innerText = card.cost;
        costElement.classList.toggle('cost-discounted', card.cost < card.baseCost);
    }
    const displayAtk = card.atk + Math.trunc((card.attackBonus || 0) * card.atk);
    const atkEl = el.querySelector('.atk');
    if (atkEl) {
        atkEl.innerText = displayAtk;
        atkEl.classList.toggle('stat-buffed', (card.attackBonus || 0) > 0);
    }
    const defEl = el.querySelector('.def');
    if (defEl) defEl.textContent = card.def;

    const hpEl = el.querySelector('.hp');
    if (hpEl) hpEl.textContent = card.hp;
}

export function buildCard(card, type) {
    const tier = getTier(card);
    const el = document.createElement('article');
    el.className = `debug-card battle-card ${tier}`;
    if (type === 'hand') el.classList.add('battle-card--hand');

    if (card.isFrozen || (type === 'desk' && card.hasAttackedThisTurn && !card.hasAdditionalAttack)) {
        el.classList.add('battle-card--exhausted');
    }

    el.classList.toggle('battle-card--frozen', !!card.isFrozen);
    el.classList.toggle('battle-card--barbarian', (card.attackBonus || 0) > 0);
    el.classList.toggle('battle-card--assassin', !!card.canAttackOpponentDirectly);
    el.classList.toggle('battle-card--brute', !!card.ignoreShields);
    el.classList.toggle('battle-card--berserker', !!card.hasAdditionalAttack);

    el.dataset.cardId = card.id;
    if (type === 'hand') el.dataset.cost = card.cost;

    const displayAtk = card.atk + Math.trunc((card.attackBonus || 0) * card.atk);

    el.innerHTML = `
        ${type === 'hand' || type === 'debug' ? `<div class="card-stat cost ${card.cost < card.baseCost ? 'cost-discounted' : ''}" id="card-${card.id}-cost">${card.cost}</div>` : ''}
        <div class="card-stat def" id="card-${card.id}-def">${card.def}</div>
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
            <div class="card-stat atk ${card.attackBonus > 0 ? 'stat-buffed' : ''}" id="card-${card.id}-atk">${displayAtk}</div>
            <div class="card-stat hp" id="card-${card.id}-hp">${card.hp}</div>
        </div>
    `;
    return el;
}

export async function spawnMessage(header, body, timeoutDuration) {
    const response = await fetch('/api/get-message-html', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ headerText: header, bodyText: body })
    });

    const html = await response.text();

    const wrapper = document.getElementById('message-wrapper');
    if (!wrapper) return;
    wrapper.insertAdjacentHTML('beforeend', html);
    const message = wrapper.lastElementChild;

    const progressBarFront = message.querySelector('.front');
    const progressBar = message.querySelector('.bar');
    if (timeoutDuration == null) {
        progressBar.hidden = true;
        return;
    }

    progressBarFront.style.transitionDuration = `${timeoutDuration}ms`;
    progressBarFront.offsetHeight;
    progressBarFront.style.width = '100%';

    setTimeout(_ => {
        dismissMessage(message);
    }, timeoutDuration);
}

document.getElementById('message-wrapper')?.addEventListener('click', (event) => {
    if (event.target.classList.contains('close-btn')) {
        const message = event.target.closest('.message-container');
        if (message) {
            dismissMessage(message);
        }
    }
});

function dismissMessage(messageEl) {
    if (!messageEl || messageEl.classList.contains('fade-away')) return;

    messageEl.classList.add('fade-away');

    setTimeout(() => {
        messageEl.remove();
    }, 500);
}
