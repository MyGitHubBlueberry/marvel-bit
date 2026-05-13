const socket = io();
const options = document.getElementById("options");
const join = document.getElementById("join");
const host = document.getElementById("host");
const lobby = document.getElementById("lobby");

const crumbMenu = document.getElementById('crumb-menu');
const crumbSep = document.getElementById('crumb-separator');
const crumbCurrent = document.getElementById('crumb-current');

crumbMenu.addEventListener('click', () => {
    if (crumbMenu.classList.contains('breadcrumb-link')) {
        socket.emit('leave_room');
        showMainMenu();
    }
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

//todo: remplace alerts with timeout messages

socket.on('connect', () => {
    socket.emit('check_status');
    console.log('check_status');
});

socket.on('no_session', () => {
    const saved = sessionStorage.getItem('screen');
    if (saved === 'join') showJoinScreen();
});

socket.on('restore_lobby', data => {
    isHost = data.isHost;
    roomCode = data.code;
    if (isHost && !data.isFull) {
        showHostScreen(roomCode);
    } else {
        showLobby();
    }
});

// TODO: restore game
// socket.on('restore_game', (gameState) => {
// Hide menus, show the card table, draw the cards from gameState
// });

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
    const code = document.getElementById('code-input');
    socket.emit('join_room', code.value);
    code.value = '';
});

socket.on('lobby_full', _ => {
    showLobby();
});

socket.on('guest_left', () => {
    document.getElementById("start-game-btn").hidden = true;
    document.getElementById("waiting-msg").innerText = "Guest disconnected. Waiting for a new player...";
    document.getElementById("waiting-msg").hidden = false;
});

socket.on('join_error', error => {
    alert(error);
});

socket.on('error_msg', error => {
    alert(error);
});

socket.on('room_error', error => {
    alert(error);
    showMainMenu();
});

function showLobby() {
    options.hidden = true;
    host.hidden = true;
    join.hidden = true;

    lobby.hidden = false;

    setBreadcrumb('LOBBY');
    document.getElementById("start-game-btn").hidden = !isHost;
    document.getElementById("waiting-msg").hidden = isHost;
}

function showMainMenu() {
    host.hidden = true;
    join.hidden = true;
    lobby.hidden = true;

    options.hidden = false;
    setBreadcrumb(null);
    sessionStorage.removeItem('screen');
}

function showHostScreen(code) {
    join.hidden = true;
    lobby.hidden = true;
    options.hidden = true;

    host.hidden = false;

    setBreadcrumb('CREATE ROOM');
    isHost = true;
    const codeEl = document.getElementById("code");
    roomCode = code;
    codeEl.textContent = code;
}

function showJoinScreen() {
    lobby.hidden = true;
    options.hidden = true;
    host.hidden = true;

    join.hidden = false;
    setBreadcrumb('JOIN');
    sessionStorage.setItem('screen', 'join');
}

document.getElementById("code").addEventListener('click', _ => {
    navigator.clipboard.writeText(document.getElementById("code").textContent).then(_ => {
            alert('Text copied to clipboard');
        }).catch(err => {
            alert('Failed to copy: ', err);
    });
});
