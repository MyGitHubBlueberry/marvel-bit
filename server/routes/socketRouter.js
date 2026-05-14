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

        setupLobbyController(io, socket, session);
        setupGameController(io, socket, session);

        socket.on('disconnect', _ => {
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
