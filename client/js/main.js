import { socket } from './api.js';
import { spawnMessage } from './ui.js';

const options = document.getElementById("options");
const join = document.getElementById("join");
const host = document.getElementById("host");
const lobby = document.getElementById("lobby");
const customization = document.getElementById("customization");
const startGameBtn = document.getElementById('start-game-btn');

const crumbMenu = document.getElementById('crumb-menu');
const crumbSep = document.getElementById('crumb-separator');
const crumbCurrent = document.getElementById('crumb-current');

const gamePanel = document.getElementById("game-panel");

document.getElementById("avatar").addEventListener('click', _ => {
    showCustomization();
});

document.getElementById("library-btn").addEventListener('click', _ => {
    window.location.href = '/library';
});

document.getElementById("settings-btn").addEventListener('click', _ => {
    showCustomization();
});

crumbMenu.addEventListener('click', () => {
    if (crumbMenu.classList.contains('breadcrumb-link')) {
        socket.emit('leave_room');
        showMainMenu();
    }
});

document.querySelector('form[action="/logout"]')?.addEventListener('submit', () => {
    sessionStorage.clear();
});

function setBreadcrumb(screen) {
    if (screen) {
        crumbMenu.classList.add('breadcrumb-link');
        crumbSep.hidden = false;
        crumbCurrent.hidden = false;
        crumbCurrent.textContent = screen;
    } else {
        crumbMenu.classList.remove('breadcrumb-link');
        crumbSep.hidden = true;
        crumbCurrent.hidden = true;
    }
}

let isHost = false;
let roomCode = null;
let wasDisconnected = false;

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
    wasDisconnected = true;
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
    showMainMenu();
});

socket.on('restore_lobby', data => {
    isHost = data.isHost;
    roomCode = data.code;
    if (isHost) {
        showHostScreen(roomCode);
        if (data.isFull && data.opponentInfo) {
            showOpponentOnHostScreen(data.opponentInfo);
        }
    } else {
        showLobby(data.opponentInfo);
    }
});

socket.on('restore_game', () => {
    window.location.href = '/game';
});

document.getElementById("host-btn").addEventListener('click', _ => {
    socket.emit('create_room');
});

socket.on('room_created', (code) => {
    showHostScreen(code);
});

document.getElementById("join-btn").addEventListener('click', _ => {
    showJoinScreen();
});

join.addEventListener('submit', event => {
    event.preventDefault();
    const codeInput = document.getElementById('code-input');
    const code = codeInput.value.trim();
    if (!code) return;
    isHost = false;
    roomCode = code;

    socket.emit('join_room', code);
    codeInput.value = '';
});

startGameBtn.addEventListener('click', _ => {
    socket.emit('get_passive_abilities');
});

socket.on('match_started', _ => {
    window.location.href = '/game';
});

socket.on('lobby_full', data => {
    if (isHost) {
        showOpponentOnHostScreen(data.guest);
    } else {
        showLobby(data.host);
    }
});

socket.on('guest_left', () => {
    const passiveScreen = document.getElementById('passive-screen');
    if (passiveScreen && !passiveScreen.hidden) {
        passiveScreen.hidden = true;
        socket.emit('leave_room');
        const mainContainer = document.getElementById('main-container');
        if (mainContainer) mainContainer.hidden = false;
        showMainMenu();
        return;
    }

    const opponentSlot = document.getElementById('opponent-slot');
    opponentSlot.innerHTML = '';
    opponentSlot.hidden = true;
    startGameBtn.hidden = true;
    const waitingText = document.getElementById('host-waiting-text');
    waitingText.hidden = false;
    waitingText.removeAttribute('hidden');

    const mainContainer = document.getElementById('main-container');
    if (mainContainer) mainContainer.hidden = false;
});

socket.on('join_error', async error => {
    await spawnMessage('Join error', error);
});

socket.on('error_msg', async error => {
    await spawnMessage('Server error', error);
});

socket.on('room_error', async error => {
    if (!isHost) {
        await spawnMessage('Room error', error);
    }

    const passiveScreen = document.getElementById('passive-screen');
    if (passiveScreen) passiveScreen.hidden = true;
    const mainContainer = document.getElementById('main-container');
    if (mainContainer) mainContainer.hidden = false;

    showMainMenu();
});

function showMainMenu() {
    host.hidden = true;
    join.hidden = true;
    lobby.hidden = true;
    customization.hidden = true;

    isHost = false;

    options.hidden = false;
    options.removeAttribute('hidden');
    setBreadcrumb(null);
    sessionStorage.removeItem('screen');
}

function showHostScreen(code) {
    join.hidden = true;
    lobby.hidden = true;
    options.hidden = true;
    customization.hidden = true;

    host.hidden = false;
    host.removeAttribute('hidden');

    setBreadcrumb('CREATE LOBBY');
    isHost = true;
    const codeEl = document.getElementById("code");
    roomCode = code;
    codeEl.textContent = code;

    const opponentSlot = document.getElementById('opponent-slot');
    opponentSlot.innerHTML = '';
    opponentSlot.hidden = true;
    document.getElementById('host-waiting-text').hidden = false;
    document.getElementById('host-waiting-text').removeAttribute('hidden');
    startGameBtn.hidden = true;
}

function showJoinScreen() {
    lobby.hidden = true;
    options.hidden = true;
    host.hidden = true;
    customization.hidden = true;

    join.hidden = false;
    join.removeAttribute('hidden');
    setBreadcrumb('JOIN');
    sessionStorage.setItem('screen', 'join');
}

function showLobby(hostInfo) {
    options.hidden = true;
    host.hidden = true;
    join.hidden = true;
    customization.hidden = true;

    lobby.hidden = false;
    lobby.removeAttribute('hidden');

    setBreadcrumb('LOBBY');

    if (hostInfo) {
        const hostSlot = document.getElementById('host-slot');
        hostSlot.innerHTML = '';
        hostSlot.appendChild(buildPlayerPanel(hostInfo.name, hostInfo.avatarFilename));
    }

    document.getElementById('waiting-msg').hidden = false;
    document.getElementById('waiting-msg').removeAttribute('hidden');
}

function showCustomization() {
    options.hidden = true;
    host.hidden = true;
    join.hidden = true;
    lobby.hidden = true;

    customization.hidden = false;

    const toggle = document.getElementById('music-toggle');
    if (toggle) toggle.checked = localStorage.getItem('musicEnabled') !== 'false';

    setBreadcrumb('CUSTOMIZATION');
}

function buildPlayerPanel(name, avatarFilename) {
    const panel = document.createElement('div');
    panel.className = 'user-panel opponent-panel';

    const avatarDiv = document.createElement('div');
    avatarDiv.className = 'user-panel__avatar';
    if (avatarFilename) {
        const img = document.createElement('img');
        img.src = `/public/dynamic/avatars/${avatarFilename}`;
        img.alt = `${name}'s avatar`;
        avatarDiv.appendChild(img);
    } else {
        const placeholder = document.createElement('div');
        placeholder.className = 'user-panel__avatar--placeholder';
        placeholder.textContent = name && name.length ? name[0].toUpperCase() : '?';
        avatarDiv.appendChild(placeholder);
    }

    const infoDiv = document.createElement('div');
    infoDiv.className = 'user-panel__info';
    const nameEl = document.createElement('h3');
    nameEl.className = 'user-panel__name';
    nameEl.textContent = name;
    infoDiv.appendChild(nameEl);

    panel.appendChild(avatarDiv);
    panel.appendChild(infoDiv);
    return panel;
}

function showOpponentOnHostScreen(guestInfo) {
    const opponentSlot = document.getElementById('opponent-slot');
    opponentSlot.innerHTML = '';
    opponentSlot.appendChild(buildPlayerPanel(guestInfo.name, guestInfo.avatarFilename));
    opponentSlot.hidden = false;
    document.getElementById('host-waiting-text').hidden = true;
    document.getElementById('start-game-btn').hidden = false;
}

document.getElementById("code").addEventListener('click', _ => {
    navigator.clipboard.writeText(document.getElementById("code").textContent).then(async _ => {
        await spawnMessage('Info', 'Text copied to clipboard', 3000);
    }).catch(async err => {
        await spawnMessage('Failed to copy', err);
    });
});

document.getElementById('music-toggle').addEventListener('change', function() {
    setBgMusicEnabled(this.checked);
});

document.getElementById('avatar-upload').addEventListener('change', function() {
    const file = this.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    const wrap = document.querySelector('#customization .user-panel__avatar.big');
    if (wrap) wrap.innerHTML = `<img src="${url}" alt="preview">`;
});

document.getElementById('avatar-form').addEventListener('submit', async (event) => {
    event.preventDefault();

    const formData = new FormData(event.target);
    try {
        console.log('sent request');
        const response = await fetch('/avatar', {
            method: 'POST',
            body: formData 
        });

        const data = await response.json();
        console.log('parsed json');
        if (data.error) {
            console.log('success');
            await spawnMessage("Upload Failed", data.message);
        } else {
            console.log('err');
            await spawnMessage("Success!", data.message, 3000);
            
            document.getElementById("avatar-img").src = `/public/dynamic/avatars/${data.newAvatarPath}`;
        }
    } catch (err) {
        console.log('network err');
        await spawnMessage("Network Error", "Could not connect to the server.");
    }
});


document.addEventListener('DOMContentLoaded', () => {
    const waitingEl1 = document.getElementById('host-waiting-text');
    const waitingEl2 = document.getElementById('waiting-msg');

    if (!waitingEl1 || !waitingEl2) return;

    const original1 = waitingEl1.textContent.replace(/\.+$/, '');
    const original2 = waitingEl2.textContent.replace(/\.+$/, '');
    let dots = 0;
    const maxDots = 3;
    const interval = 400;

    const timer = setInterval(() => {
        if (waitingEl1.hidden && waitingEl2.hidden) return;
        dots = (dots + 1) % (maxDots + 1);
        waitingEl1.textContent = original1 + '.'.repeat(dots);
        waitingEl2.textContent = original2 + '.'.repeat(dots);
    }, interval);

    const observer = new MutationObserver(() => {
        if (!document.body.contains(waitingEl1) && !document.body.contains(waitingEl2)) {
            clearInterval(timer);
            observer.disconnect();
        }
    });

    observer.observe(document.body, { childList: true, subtree: true });
});
