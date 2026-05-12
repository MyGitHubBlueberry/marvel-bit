const { Server } = require('socket.io');

module.exports = function (server, sessionMiddleware) {
    const io = new Server(server);

    io.engine.use(sessionMiddleware);

    io.on('connection', socket => {
        console.log('a user connected');
        const session = socket.request.session;

        if (!session || !session.userId) {
            console.log("Unauthorized socket connection rejected.");
            socket.disconnect(true);
            return;
        }

        socket.on('create_room', _ => {
            let code;
            do {
                code = crypto.randomUUID().split('-')[0]; //todo: change to something simpler?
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
