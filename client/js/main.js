const socket = io();
const options = document.getElementById("options");

document.getElementById("host-btn").addEventListener('click', _ => {
    options.hidden = true;
    document.getElementById("host").hidden = false;
    const codeEl = document.getElementById("code");
    const code = "CHANGEME";
    codeEl.textContent = code;
    socket.join(code); //creates room
    codeEl.addEventListener('click', _ =>
        navigator.clipboard.writeText(code).then(_ => {
            //todo: display message with timeout
            console.log('Text copied to clipboard');
        }).catch(err => {
            //todo: display message with timeout
            console.error('Failed to copy: ', err);
        }));
    socket.on('join', code => {
        if (code !== code.textContent) return;
        //else, codes match and we need to create a room
    });
});

document.getElementById("join-btn").addEventListener('click', _ => {
    options.hidden = true;
    const join = document.getElementById("join");
    join.hidden = false;
    join.addEventListener('submit', event => {
        event.preventDefault();
        const input = document.getElementById('code-input');
        socket.join(roomCode); //todo: check if the new room was created; if so, exit;
        socket.to(roomCode).emit('join', 'user joined');
        input.value = '';
        //TODO: display message that you sent an invite with setTimeout
    });
});

