const { Server } = require('socket.io');

module.exports = function(server) {
    const io = new Server(server);
    io.on('connection', socket => {
        console.log('a user connected');

        socket.on('create_room', _ => {
            let code;
            do {
                code = crypto.randomUUID(); //todo: change to something simpler?
            } while (io.sockets.adapter.rooms.get(code)); // regenerate if room exists
            socket.join(code);
            socket.emit('room_created', code);
        });

        socket.on('join_room', code => {
            const room = io.sockets.adapter.rooms.get(code);
            console.log(io.sockets.adapter.rooms);
            if (!room)
                return socket.emit('join_error', "Room doesn't exist");
            if (room.size >= 2)
                return socket.emit('join_error', "Room is full");
            socket.join(code);
            io.to(code).emit('ready_to_start');
        });

        socket.on('disconnect', _ => {
            console.log('user disconnected');
        });
    });
}
