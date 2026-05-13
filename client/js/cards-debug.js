const grid = document.getElementById('cards-grid');
const statusEl = document.getElementById('cards-status');

function getTier(card) {
    const power = (card.hp || 0) + (card.atk || 0) + (card.def || 0) + (card.cost || 0);

    if (power >= 20) return 'legendary';
    if (power >= 14) return 'epic';
    if (power >= 10) return 'rare';
    return 'common';
}

function cardTemplate(card, index) {
    const tier = getTier(card);

    return `
        <article class="debug-card ${tier}">
            <div class="card-stat cost">${card.cost}</div>
            <div class="card-stat def">${card.def}</div>
            <div class="debug-card-name-wrap">
                <span class="debug-card-name">${card.name}</span>
            </div>
            <div class="debug-card-image-wrap">
                <img class="debug-card-image" src="${card.pictureUrl}" alt="${card.name}">
            </div>
            <div class="debug-card-stats">
                <div class="card-stat atk">${card.atk}</div>
                <div class="card-stat hp">${card.hp}</div>
            </div>
        </article>
    `;
}

async function loadCards() {
    try {
        const response = await fetch('/api/cards');

        if (!response.ok) {
            throw new Error('Request failed');
        }

        const payload = await response.json();
        const cards = payload.cards || [];

        statusEl.textContent = `${cards.length} cards loaded`;
        grid.innerHTML = cards.map(cardTemplate).join('');

        if (!cards.length) {
            statusEl.textContent = 'No cards found in database';
        }
    } catch (error) {
        console.error(error);
        statusEl.textContent = 'Failed to load cards';
    }
}

loadCards();
