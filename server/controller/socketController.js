const { Server } = require('socket.io');

module.exports = function(server) {
    const io = new Server(server);
    io.on('connection', socket => {
        console.log('a user connected');
        socket.on('join', code => {
            console.log(code);
        });
        socket.on('disconnect', _ => {
            console.log('user disconnected');
        });
    });
}
