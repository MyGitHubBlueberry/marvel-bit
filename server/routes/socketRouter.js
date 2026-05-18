const { Server } = require('socket.io');
const { activeRooms, activePlayers } = require('../state');
const setupLobbyController = require('../controller/lobbyController');
const setupGameController = require('../controller/gameController');
const { setIO } = require('../io');

module.exports = function(server, sessionMiddleware) {
    const io = new Server(server, {
        connectionStateRecovery: {}
    });

    setIO(io);

    io.engine.use(sessionMiddleware);

    io.on('connection', socket => {
        const session = socket.request.session;
        if (!session || !session.userId) {
            console.log("Unauthorized socket connection rejected.");
            socket.emit('no_session');
            socket.disconnect(true);
            return;
        }

        if (socket.recovered) {
            const playerData = activePlayers.get(session.userId);
            if (playerData) {
                const roomData = activeRooms.get(playerData.roomCode);

                if (roomData && roomData.status === 'PLAYING') {
                    console.log(`User ${session.userId} reconnected!`);

                    if (playerData.disconnectTimer) {
                        clearTimeout(playerData.disconnectTimer);
                        playerData.disconnectTimer = null;
                    }

                    if (roomData.match) roomData.match.resume();

                    socket.to(playerData.roomCode).emit('opponent_returned',
                        'Opponent returned.');
                }
            }
        }

        setupLobbyController(io, socket, session);
        setupGameController(io, socket, session);

        // personal room so postLogout can disconnect this socket
        socket.join(`user:${session.userId}`);

        socket.on('disconnect', _ => {
            const playerData = activePlayers.get(session.userId);
            if (!playerData) return;
            const roomData = activeRooms.get(playerData.roomCode);

            if (roomData && roomData.status === 'PLAYING') {
                console.log(`User ${session.userId} disconnected. Starting 30s grace period...`);

                if (roomData.match) roomData.match.pause();

                socket.to(playerData.roomCode).emit('opponent_disconnected',
                    'Opponent lost connection. Waiting for them to return...');

                playerData.disconnectTimer = setTimeout(() => {
                    console.log(`User ${session.userId} failed to return. Forfeiting match.`);

                    io.to(playerData.roomCode).emit('match_forfeited',
                        'Opponent abandoned the match.');

                    activeRooms.delete(playerData.roomCode);
                    activePlayers.delete(session.userId);
                }, 30000);
            } else {
                if (!roomData) {
                    activePlayers.delete(session.userId);
                    return;
                }

                if (playerData.isHost) {
                    console.log(`Host ${session.userId} disconnected from lobby. Cleaning up immediately.`);
                    activeRooms.delete(playerData.roomCode);
                    activePlayers.delete(session.userId);
                    io.to(playerData.roomCode).emit('room_error', 'The host left the lobby.');
                } else {
                    console.log(`Guest ${session.userId} disconnected from lobby. Notifying host.`);
                    roomData.guestId = null;
                    if (roomData.status === 'SELECTING_PASSIVE') {
                        roomData.status = 'LOBBY';
                    }
                    io.to(playerData.roomCode).emit('guest_left');

                    playerData.disconnectTimer = setTimeout(() => {
                        activePlayers.delete(session.userId);
                    }, 5000);
                }
            }
        });
    });
}
