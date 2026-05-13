const { Server } = require('socket.io');

const activeRooms = new Map();
const activePlayers = new Map();

module.exports = function(server, sessionMiddleware) {
    const io = new Server(server, {
        connectionStateRecovery: {}
    });

    io.engine.use(sessionMiddleware);

    io.on('connection', socket => {
        console.log('a user connected');
        const session = socket.request.session;

        if (!session || !session.userId) {
            console.log("Unauthorized socket connection rejected.");
            socket.disconnect(true);
            return;
        }

        if (socket.recovered) {
            const playerData = activePlayers.get(session.userId);
            if (playerData) {
                const roomData = activeRooms.get(playerData.roomCode);

                if (roomData && roomData.status === 'PLAYING') {
                    console.log(`User ${session.userId} reconnected!`);

                    if (roomData.disconnectTimer) {
                        clearTimeout(roomData.disconnectTimer);
                        roomData.disconnectTimer = null;
                    }

                    socket.to(playerData.roomCode).emit('opponent_returned',
                        'Opponent returned.');
                }
            }
        }

        socket.on('check_status', () => {
            const playerData = activePlayers.get(session.userId);
            if (!playerData) return socket.emit('no_session');

            const roomData = activeRooms.get(playerData.roomCode);
            if (!roomData) return;

            if (roomData.disconnectTimer) {
                clearTimeout(roomData.disconnectTimer);
                roomData.disconnectTimer = null;
            }

            socket.join(playerData.roomCode);

            if (roomData.status === 'LOBBY') {
                console.log('restoring lobby');
                socket.emit('restore_lobby', {
                    code: playerData.roomCode,
                    isHost: playerData.isHost,
                    isFull: roomData.guestId !== null
                });
            } else if (roomData.status === 'PLAYING') {
                //todo:
                // socket.emit('restore_game');
            }
        });

        socket.on('create_room', _ => {
            if (!checkExistingPlayer(socket, session.userId, io))
                return;

            let code;
            do {
                code = crypto.randomUUID().split('-')[0];
            } while (io.sockets.adapter.rooms.get(code)); // regenerate if room exists

            activeRooms.set(code, {
                hostId: session.userId,
                guestId: null,
                status: 'LOBBY'
            });

            activePlayers.set(session.userId, {
                roomCode: code,
                isHost: true
            });

            socket.join(code);
            socket.emit('room_created', code);
        });

        socket.on('leave_room', () => {
            const playerData = activePlayers.get(session.userId);
            if (!playerData) return;

            const roomData = activeRooms.get(playerData.roomCode);
            if (roomData && roomData.status === 'PLAYING') {
                return socket.emit('error_msg', 'You cannot leave during an active match.');
            }

            socket.leave(playerData.roomCode);
            activePlayers.delete(session.userId);

            if (playerData.isHost) {
                activeRooms.delete(playerData.roomCode);
                io.to(playerData.roomCode).emit('room_error', 'The host left the lobby.');
            } else if (roomData) {
                roomData.guestId = null;
                io.to(playerData.roomCode).emit('guest_left');
            }
        });

        socket.on('join_room', code => {
            if (!checkExistingPlayer(socket, session.userId, io))
                return;

            const roomData = activeRooms.get(code);

            if (!roomData)
                return socket.emit('join_error', "Room doesn't exist");
            if (roomData.status === 'PLAYING')
                return socket.emit('join_error', "This match is already in progress!");
            if (roomData.guestId)
                return socket.emit('join_error', "Room is full");

            roomData.guestId = session.userId;
            activePlayers.set(session.userId, { roomCode: code, isHost: false });

            socket.join(code);
            io.to(code).emit('lobby_full');
        });

        socket.on('disconnect', () => {
            const playerData = activePlayers.get(session.userId);
            if (!playerData) return;
            const roomData = activeRooms.get(playerData.roomCode);

            if (roomData && roomData.status === 'PLAYING') {
                console.log(`User ${session.userId} disconnected. Starting 30s grace period...`);

                io.to(playerData.roomCode).emit('opponent_disconnected',
                    'Opponent lost connection. Waiting for them to return...');

                roomData.disconnectTimer = setTimeout(() => {
                    console.log(`User ${session.userId} failed to return. Forfeiting match.`);

                    io.to(playerData.roomCode).emit('match_forfeited',
                        'Opponent abandoned the match.');

                    activeRooms.delete(playerData.roomCode);
                    activePlayers.delete(session.userId);
                }, 30000);
            } else {
                console.log(`User ${session.userId} disconnected from lobby. Waiting 5s...`);

                if (!roomData) {
                    activePlayers.delete(session.userId);
                    return;
                }
                roomData.disconnectTimer = setTimeout(() => {
                    activePlayers.delete(session.userId);
                    if (playerData.isHost) {
                        activeRooms.delete(playerData.roomCode);
                        io.to(playerData.roomCode).emit('room_error', 'The host left the lobby.');
                    } else if (roomData) {
                        roomData.guestId = null;
                        io.to(playerData.roomCode).emit('guest_left');
                    }
                }, 5000);
            }
        });
    });
}

function checkExistingPlayer(socket, userId, io) {
    console.log('id ', userId);
    if (!activePlayers.has(userId))
        return true;

    const playerData = activePlayers.get(userId);
    const roomData = activeRooms.get(playerData.roomCode);

    if (roomData && roomData.status === 'PLAYING') {
        socket.emit('error_msg', 'You are already in an active match in another tab!');
        return false;
    }

    socket.leave(playerData.roomCode);
    activePlayers.delete(userId);

    if (playerData.isHost) {
        activeRooms.delete(playerData.roomCode);
        io.to(playerData.roomCode).emit('room_error', 'The host left the lobby.');
    } else if (roomData) {
        io.to(playerData.roomCode).emit('guest_left');
        roomData.guestId = null;
    }
    return true;
}
