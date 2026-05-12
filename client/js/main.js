const socket = io();
const options = document.getElementById("options");

document.getElementById("host-btn").addEventListener('click', _ => {
    options.hidden = true;
    document.getElementById("host").hidden = false;
    const code = document.getElementById("code")
    code.textContent = "CHANGEME";
    code.addEventListener('click', _ =>
        navigator.clipboard.writeText(code.textContent).then(_ => {
            //todo: display message with timeout
            console.log('Text copied to clipboard');
        }).catch(err => {
            //todo: display message with timeout
            console.error('Failed to copy: ', err);
        }));
});

document.getElementById("join-btn").addEventListener('click', _ => {
    options.hidden = true;
    const join = document.getElementById("join");
    join.hidden = false;
    join.addEventListener('submit', event => {
        event.preventDefault();
        const input = document.getElementById('code-input');
        socket.emit('join', input.value);
        input.value = '';
        //TODO: display message that you sent an invite with setTimeout
    });
});
