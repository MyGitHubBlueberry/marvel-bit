import { socket } from './api.js';
import { gameState } from './state.js';

const cards = Array.from(document.getElementById("cards").children);
let selectedAbility;

for (const card of cards) {
    card.addEventListener('click', _ => {
        cards.forEach(c => c.classList.remove('selected'));
        selectedAbility = card.dataset.name;
        card.classList.add('selected');
    });
}

document.getElementById("start-game-btn")
    .addEventListener('click', _ => socket.emit('start_game', selectedAbility));
