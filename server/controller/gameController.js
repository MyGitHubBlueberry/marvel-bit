const Card = require('../models/card');
const User = require('../models/user');
const PassiveAbility = require('../models/passiveAbility');
const ActiveAbility = require('../models/activeAbility');
const CardInstance = require('../game/cardInstance');
const Match = require('../game/match');
const { activeRooms, activePlayers } = require('../state');
const Player = require('../game/player');

module.exports = function (io, socket, session) {
    socket.on('get_passive_abilities', async _ => {
        const playerData = activePlayers.get(session.userId);
        if (!playerData || !playerData.isHost) return;
        const roomData = activeRooms.get(playerData.roomCode);
        if (!roomData || roomData.status === 'PLAYING' || roomData.status === 'SELECTING_ABILITIES') return;
        if (!roomData.guestId) {
            return socket.emit('error_msg', 'Cannot start the game without an opponent!');
        }

        try {
            roomData.status = 'SELECTING_ABILITIES';

            const hostData = activePlayers.get(roomData.hostId);
            const guestData = activePlayers.get(roomData.guestId);

            const hostPassives = await PassiveAbility.getThreeRandomOnes();
            const guestPassives = await PassiveAbility.getThreeRandomOnes();

            hostData.passiveAbilityNames = hostPassives.map(ability => ability.name);
            guestData.passiveAbilityNames = guestPassives.map(ability => ability.name);

            io.to(`user:${roomData.hostId}`).emit('passive_abilities', hostPassives);
            io.to(`user:${roomData.guestId}`).emit('passive_abilities', guestPassives);
        } catch (err) {
            console.error(err.message);
            return socket.emit('error_msg', 'Server error. Failed to get passive abilities.');
        }
    });

    socket.on('set_abilities', async ability => {
        const playerData = activePlayers.get(session.userId);
        if (!playerData) return;
        const roomData = activeRooms.get(playerData.roomCode);
        if (!roomData || roomData.status !== 'SELECTING_ABILITIES') return;

        if (!playerData.passiveAbilityNames.includes(ability.name)) {
            return socket.emit('error_msg', 'Invalid passive ability.');
        }

        try {
            playerData.active = await ActiveAbility.getRandom();
        } catch (err) {
            console.log(err.message);
            return socket.emit('error_msg', 'Server error');
        }

        playerData.passive = ability;

        socket.emit('abilities_set');

        const hostData = activePlayers.get(roomData.hostId);
        const guestData = activePlayers.get(roomData.guestId);

        if (!hostData || !guestData) {
            return;
        }

        if (hostData.passive && guestData.passive && hostData.active && guestData.active) {
            try {
                roomData.match = await initializeMatch(roomData.hostId, roomData.guestId,
                    eventData => broadcastGameState(io, playerData.roomCode, eventData));
                roomData.status = 'PLAYING';
                io.to(playerData.roomCode).emit('match_started');
                broadcastGameState(io, playerData.roomCode);
            } catch (err) {
                console.error(err.message);
                io.to(playerData.roomCode).emit('error_msg', 'Server error. Failed to start the game.');
            }
        }
    });

    socket.on('play_card', data => handlePlayerAction('PLAY_CARD', data));
    socket.on('attack_card', data => handlePlayerAction('ATTACK_CARD', data));
    socket.on('attack_opponent', data => handlePlayerAction('ATTACK_OPPONENT', data));
    socket.on('end_turn', () => handlePlayerAction('END_TURN'));
    socket.on('activate_ability', data => handlePlayerAction('ACTIVATE_ABILITY', data));
    socket.on('replace_card', data => handlePlayerAction('REPLACE_CARD', data));

    socket.on('send_laugh', () => {
        const playerData = activePlayers.get(session.userId);
        if (!playerData) return;
        socket.to(playerData.roomCode).emit('opponent_laughed');
    });

    socket.on('leave_game', () => {
        const playerData = activePlayers.get(session.userId);
        if (!playerData) return;

        const roomData = activeRooms.get(playerData.roomCode);
        if (roomData) {
            if (roomData.match && roomData.match.status === 'ONGOING') {
                io.to(playerData.roomCode).emit('match_forfeited', 'Opponent left the game.');
            }
            activeRooms.delete(playerData.roomCode);

            const otherUserId = playerData.isHost ? roomData.guestId : roomData.hostId;
            if (otherUserId) activePlayers.delete(otherUserId);
        }

        activePlayers.delete(session.userId);
    });

    function handlePlayerAction(actionType, payload = {}) {
        const playerData = activePlayers.get(session.userId);
        if (!playerData) return;

        const roomData = activeRooms.get(playerData.roomCode);
        if (!roomData || !roomData.match) return;

        try {
            const eventData = roomData.match.handlePlayerAction(session.userId, actionType, payload);

            broadcastGameState(io, playerData.roomCode, eventData);
        } catch (err) {
            socket.emit('error_msg', err.message);
        }
    }
};

async function initializeMatch(user1Id, user2Id, callback) {
    const [dbCards, user1, user2] = await Promise.all([
        Card.findAll(),
        User.findById(user1Id),
        User.findById(user2Id)
    ]);

    const sharedDeck = dbCards.map(dbCard => new CardInstance(dbCard));
    sharedDeck.sort(() => Math.random() - 0.5);

    const data1 = activePlayers.get(user1Id);
    const data2 = activePlayers.get(user2Id);

    const player1 = new Player(user1, data1.passive, data1.active);
    const player2 = new Player(user2, data2.passive, data2.active);

    const match = new Match(player1, player2, sharedDeck, callback);

    for (let i = 0; i < match.player1.max_hand; i++) {
        match.player1.draw(match.deck);
    }

    for (let i = 0; i < match.player2.max_hand; i++) {
        match.player2.draw(match.deck);
    }
    match.startTurn();

    return match;
}

function broadcastGameState(io, roomCode, eventData = null) {
    const roomData = activeRooms.get(roomCode);
    if (!roomData || !roomData.match) return;

    const socketsInRoom = io.sockets.adapter.rooms.get(roomCode);
    if (!socketsInRoom) return;

    for (const socketId of socketsInRoom) {
        const clientSocket = io.sockets.sockets.get(socketId);
        if (clientSocket && clientSocket.request.session.userId) {
            const userId = clientSocket.request.session.userId;

            const personalizedState = getGameStateByUserId(userId);

            clientSocket.emit('game_update', {
                event: eventData,
                state: personalizedState
            });
        }
    }
}

function getGameStateByUserId(userId) {
    const playerData = activePlayers.get(userId);
    if (!playerData) return null;

    const roomData = activeRooms.get(playerData.roomCode);
    if (!roomData || !roomData.match) return null;

    return roomData.match.getPublicState(userId);
}

