const socket = io();
const options = document.getElementById("options");
const join = document.getElementById("join");
const host = document.getElementById("host");
const lobby = document.getElementById("lobby");

let isHost = false;
let roomCode = null;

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
            //todo: display message with timeout
            console.log('Text copied to clipboard');
        }).catch(err => {
            //todo: display message with timeout
            console.error('Failed to copy: ', err);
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

socket.on('join_error', error => {
    alert(error);
});

socket.on('ready_to_start', _ => {
    host.hidden = true;
    join.hidden = true;
    lobby.hidden = false;
    if (isHost) {
        document.getElementById("start-game-btn").hidden = false;
    } else {
        document.getElementById("waiting-msg").hidden = false;
    }
});
