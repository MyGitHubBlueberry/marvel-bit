import { buildCard } from './ui.js';

const grid = document.getElementById('cards-grid');
const statusEl = document.getElementById('cards-status');

async function loadCards() {
    try {
        const response = await fetch('/api/cards');

        if (!response.ok) {
            throw new Error('Request failed');
        }

        const payload = await response.json();
        const cards = payload.cards || [];

        statusEl.textContent = `${cards.length} cards loaded`;
        grid.innerHTML = '';
        
        cards.forEach(card => {
            grid.appendChild(buildCard(card, 'debug'));
        });

        if (!cards.length) {
            statusEl.textContent = 'No cards found in database';
        }
    } catch (error) {
        console.error(error);
        statusEl.textContent = 'Failed to load cards';
    }
}

loadCards();

document.getElementById('back-btn').addEventListener('click', () => {
    window.location.href = '/';
});
