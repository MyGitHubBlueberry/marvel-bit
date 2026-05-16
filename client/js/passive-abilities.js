import { socket } from './api.js';

const passiveScreen = document.getElementById('passive-screen');
const passiveCardsContainer = document.getElementById('passive-cards');
const confirmPassiveBtn = document.getElementById('confirm-passive-btn');
const abortPassiveBtn = document.getElementById('abort-passive-btn');

let selectedPassive = null;

socket.on('passive_abilities', (abilities) => {
    const mainContainer = document.getElementById('main-container');
    if (mainContainer) {
        mainContainer.hidden = true;
    }

    passiveScreen.hidden = false;
    passiveCardsContainer.innerHTML = '';
    selectedPassive = null;
    confirmPassiveBtn.hidden = true;
    confirmPassiveBtn.disabled = false;
    confirmPassiveBtn.textContent = 'Confirm';

    abilities.forEach((ability, index) => {
        const card = document.createElement('div');
        card.className = 'passive-card drop-in';
        card.style.animationDelay = `${index * 0.2}s`;
        card.dataset.name = ability.name;

        const nameEl = document.createElement('p');
        nameEl.className = 'name';
        nameEl.textContent = ability.name;

        const descEl = document.createElement('p');
        descEl.className = 'description';
        descEl.textContent = ability.description;

        card.appendChild(nameEl);
        card.appendChild(descEl);

        card.addEventListener('click', () => {
            const allCards = document.querySelectorAll('.passive-card');
            for (let i = 0; i < allCards.length; i++) {
                allCards[i].classList.remove('selected');
                allCards[i].classList.add('unselected');
            }

            card.classList.remove('unselected');
            card.classList.add('selected');

            selectedPassive = ability;
            confirmPassiveBtn.hidden = false;
        });

        passiveCardsContainer.appendChild(card);
    });
});

confirmPassiveBtn.addEventListener('click', () => {
    if (selectedPassive) {
        socket.emit('set_passive_ability', selectedPassive);
        confirmPassiveBtn.disabled = true;
        confirmPassiveBtn.textContent = 'Waiting for opponent...';
    }
});

abortPassiveBtn.addEventListener('click', () => {
    socket.emit('leave_room');
    window.location.href = '/';
});

socket.on('passive_ability_set', () => {
});
