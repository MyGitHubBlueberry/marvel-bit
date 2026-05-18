const { activeRooms, activePlayers } = require('../state');
const crypto = require('crypto');
const User = require('../models/user');

module.exports = function(io, socket, session) {
    socket.on('check_status', async _ => {
        const playerData = activePlayers.get(session.userId);
        if (!playerData) return socket.emit('restore_menu');

        const roomData = activeRooms.get(playerData.roomCode);
        if (!roomData) {
            activePlayers.delete(session.userId);
            return socket.emit('restore_menu');
        }

        if (playerData.disconnectTimer) {
            clearTimeout(playerData.disconnectTimer);
            playerData.disconnectTimer = null;
        }

        socket.join(playerData.roomCode);

        if (roomData.status === 'LOBBY') {
            console.log('restoring lobby');

            const toPlayerInfo = row => row ? { name: row.login, avatarFilename: row.avatar_path } : null;

            let opponentInfo = null;
            if (playerData.isHost && roomData.guestId) {
                const guestRow = await User.findById(roomData.guestId);
                opponentInfo = toPlayerInfo(guestRow);
            } else if (!playerData.isHost) {
                const hostRow = await User.findById(roomData.hostId);
                opponentInfo = toPlayerInfo(hostRow);
            }

            socket.emit('restore_lobby', {
                code: playerData.roomCode,
                isHost: playerData.isHost,
                isFull: roomData.guestId !== null,
                opponentInfo
            });
        } else if (roomData.status === 'PLAYING') {
            if (playerData.disconnectTimer) {
                clearTimeout(playerData.disconnectTimer);
                playerData.disconnectTimer = null;
            }

            if (roomData.match) {
                if (roomData.match.isPaused) roomData.match.resume();
                socket.to(playerData.roomCode).emit('opponent_returned', 'Opponent returned.');
                socket.emit('restore_game',
                    roomData.match.getPublicState(session.userId));
            } else {
                socket.emit('room_error',
                    'Game state lost. Please create a new room.');
            }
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

    socket.on('leave_room', _ => {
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
            if (roomData.status === 'SELECTING_PASSIVE') {
                roomData.status = 'LOBBY';
            }
            io.to(playerData.roomCode).emit('guest_left');
        }
    });

    socket.on('join_room', async code => {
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

        const [hostRow, guestRow] = await Promise.all([
            User.findById(roomData.hostId),
            User.findById(session.userId)
        ]);

        const toPlayerInfo = row => row ? { name: row.login, avatarFilename: row.avatar_path } : null;

        io.to(code).emit('lobby_full', {
            host: toPlayerInfo(hostRow),
            guest: toPlayerInfo(guestRow)
        });
    });


};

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
