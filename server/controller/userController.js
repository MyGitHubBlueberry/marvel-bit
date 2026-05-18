const User = require('../models/user');
const { ValidationError } = require('../model');
const { activeRooms, activePlayers } = require('../state');
const { getIO } = require('../io');

const userController = {
    getMainPage: async (req, res) => {
        if (!req.session.userId) {
            return res.redirect('/');
        }

        try {
            const user = await User.find(req.session.userId);
            res.render('main', {
                error: null,
                userAvatarFilename: user.avatar_path,
                userName: user.login,
            });
        } catch (err) {
            console.error('Login Error:', err);
            res.render('login', { error: 'SERVER ERROR. TRY AGAIN LATER' });
        }
    },

    getGamePage: async (req, res) => {
        try {
            const user = await User.find(req.session.userId);
            res.render('game', {
                userName: user.login,
                userAvatarFilename: user.avatar_path
            });
        } catch (err) {
            console.error('Game page error:', err);
            res.redirect('/');
        }
    },

    postLogout: (req, res) => {
        const userId = req.session.userId;

        if (userId) {
            const playerData = activePlayers.get(userId);
            if (playerData) {
                const io = getIO();
                const roomData = activeRooms.get(playerData.roomCode);

                if (playerData.disconnectTimer) {
                    clearTimeout(playerData.disconnectTimer);
                    playerData.disconnectTimer = null;
                }

                if (roomData && roomData.status === 'LOBBY' && io) {
                    if (playerData.isHost) {
                        activeRooms.delete(playerData.roomCode);
                        io.to(playerData.roomCode).emit('room_error', 'The host left the lobby.');
                    } else {
                        roomData.guestId = null;
                        io.to(playerData.roomCode).emit('guest_left');
                    }
                }

                activePlayers.delete(userId);

                if (io) {
                    io.to(`user:${userId}`).disconnectSockets(true);
                }
            }
        }

        req.session.destroy(err => {
            if (err) {
                console.error('Logout Error:', err);
                return res.status(500).send('SERVER ERROR. TRY AGAIN LATER');
            }
            res.clearCookie('connect.sid');
            res.redirect('/login');
        });
    },

    changeAvatar: async (req, res) => {
        try {
            const user = await User.find(req.session.userId);
            if (req.fileValidationError) {
                return res.status(400).json({
                    error: true,
                    message: req.fileValidationError
                });
            }

            user.avatar_path = req.file?.filename;
            await User.updateAvatar(req.session.userId, user.avatar_path);

            res.status(200).json({
                error: false,
                message: "Avatar updated successfully!",
                newAvatarPath: user.avatar_path
            });

        } catch (err) {
            console.error('Failed to update the avatar: ', err);
            res.status(500).json({
                error: true,
                message: "A server error occurred while updating the avatar."
            });
        }
    }
}

module.exports = userController;
