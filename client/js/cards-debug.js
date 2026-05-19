import { buildCard } from './ui.js';

const grid = document.getElementById('cards-grid');
const statusEl = document.getElementById('cards-status');

const modal = document.getElementById('card-modal');
const closeBtn = document.getElementById('close-modal-btn');
const modalName = document.getElementById('modal-card-name');
const modalImg = document.getElementById('modal-card-img');
const modalDesc = document.getElementById('modal-card-desc');
const modalHp = document.getElementById('modal-card-hp');
const modalAtk = document.getElementById('modal-card-atk');
const modalDef = document.getElementById('modal-card-def');
const modalCost = document.getElementById('modal-card-cost');

let allCards = [];
let lastFocusedElement = null;

function findCardById(cardId) {
    return allCards.find(card => Number(card.id) === cardId) ?? null;
}

function sanitizeImageUrl(input) {
    if (typeof input !== 'string' || input.trim() === '') {
        return '';
    }

    try {
        const resolved = new URL(input, window.location.origin);
        const isSameOrigin = resolved.origin === window.location.origin;
        const isHttps = resolved.protocol === 'https:';
        if (!isSameOrigin && !isHttps) {
            return '';
        }
        if (resolved.protocol !== 'http:' && resolved.protocol !== 'https:') {
            return '';
        }
        return resolved.toString();
    } catch {
        return '';
    }
}

async function loadCards() {
    try {
        const response = await fetch('/api/cards');

        if (!response.ok) {
            throw new Error('Request failed');
        }

        const payload = await response.json();
        allCards = payload.cards || [];

        statusEl.textContent = `${allCards.length} cards loaded`;
        grid.innerHTML = '';

        allCards.forEach(card => {
            const cardEl = buildCard(card, 'debug');
            cardEl.style.cursor = 'pointer';
            cardEl.dataset.cardId = String(card.id);
            grid.appendChild(cardEl);
        });

        if (!allCards.length) {
            statusEl.textContent = 'No cards found in database';
        }
    } catch (error) {
        console.error(error);
        statusEl.textContent = 'Failed to load cards';
    }
}

function openModal(card) {
    lastFocusedElement = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    modalName.textContent = card.name;
    const safeImageUrl = sanitizeImageUrl(card.pictureUrl);
    if (safeImageUrl) {
        modalImg.src = safeImageUrl;
    } else {
        modalImg.removeAttribute('src');
    }
    modalImg.alt = `${card.name} card artwork`;
    modalImg.referrerPolicy = 'no-referrer';
    modalImg.loading = 'lazy';
    modalDesc.textContent = card.description || 'No description available.';
    modalHp.textContent = card.hp;
    modalAtk.textContent = card.atk;
    modalDef.textContent = card.def;
    modalCost.textContent = card.cost;

    modal.hidden = false;
    closeBtn.focus();
}

function closeModal() {
    modal.hidden = true;
    if (lastFocusedElement) {
        lastFocusedElement.focus();
        lastFocusedElement = null;
    }
}

grid.addEventListener('click', event => {
    const cardEl = event.target.closest('[data-card-id]');
    if (!cardEl || !grid.contains(cardEl)) return;

    const cardId = Number(cardEl.dataset.cardId);
    if (!Number.isInteger(cardId)) return;

    const card = findCardById(cardId);
    if (!card) return;

    openModal(card);
});

closeBtn.addEventListener('click', closeModal);

modal.addEventListener('click', (e) => {
    if (e.target === modal) {
        closeModal();
    }
});

document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !modal.hidden) {
        closeModal();
    }
});

loadCards();

document.getElementById('back-btn').addEventListener('click', () => {
    window.location.href = '/';
});
