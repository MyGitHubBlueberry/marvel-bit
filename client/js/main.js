const socket = io();
const options = document.getElementById("options");
const join = document.getElementById("join");
const host = document.getElementById("host");
const lobby = document.getElementById("lobby");

let isHost = false;
let roomCode = null;

//todo: remplace alerts with timeout messages

document.getElementById("host-btn").addEventListener('click', _ => {
    socket.emit('create_room');
});

socket.on('room_created', (code) => {
    isHost = true;
    options.hidden = true;
    host.hidden = false;
    const codeEl = document.getElementById("code");
    roomCode = code;
    codeEl.textContent = code;
    codeEl.addEventListener('click', _ =>
        navigator.clipboard.writeText(code).then(_ => {
            alert('Text copied to clipboard');
        }).catch(err => {
            alert('Failed to copy: ', err);
        }));
});

document.getElementById("join-btn").addEventListener('click', _ => {
    options.hidden = true;
    join.hidden = false;
});

join.addEventListener('submit', event => {
    event.preventDefault();
    const code = document.getElementById('code-input').value;
    socket.emit('join_room', code);
    code.value = '';
});

socket.on('lobby_full', _ => {
    host.hidden = true;
    join.hidden = true;
    lobby.hidden = false;
    if (isHost) {
        document.getElementById("start-game-btn").hidden = false;
    } else {
        document.getElementById("waiting-msg").hidden = false;
    }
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
    options.hidden = false;
    join.hidden = true;
    host.hidden = true;
    lobby.hidden = true;
});
