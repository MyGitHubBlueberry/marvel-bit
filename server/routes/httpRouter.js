const express = require('express');
const router = express.Router();
const authController = require('../controller/authController');
const userController = require('../controller/userController');
const cardController = require('../controller/cardController');
const AssetManager = require('../utils/assetManager');
const { activeRooms, activePlayers } = require('../state');
const multer = require('multer');

const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
        cb(null, AssetManager.avatarDir);
    },
    filename: (_req, _file, cb) => {
        cb(null, crypto.randomUUID());
    },
});

const fileFilter = (_, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];

    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error('Invalid file type. Only JPG, PNG, GIF, and WEBP are allowed!'), false);
    }
};

const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 2 * 1024 * 1024
    }
});

const isPlaying = (req, res, next) => {
    if (!req.session.userId)
        return res.redirect('/login');

    const playerData = activePlayers.get(req.session.userId);

    if (!playerData || activeRooms.get(playerData.roomCode)?.status !== 'PLAYING')
        return res.redirect('/login');

    next();
};

const isAuth = (req, res, next) => {
    if (req.session.userId) {
        next();
    } else {
        res.redirect('/login');
    }
};

const isGuest = (req, res, next) => {
    if (!req.session.userId) {
        next();
    } else {
        res.redirect('/');
    }
};

const handleAvatarUpload = (req, res, next) => {
    const uploadMiddleware = upload.single('avatar');

    uploadMiddleware(req, res, (err) => {
        if (err) {
            req.fileValidationError = err.message;
        }

        next();
    });
};


router.get('/', isAuth, userController.getMainPage);
router.get('/game', isPlaying, userController.getGamePage);
router.post('/avatar', isAuth, handleAvatarUpload, userController.changeAvatar);
router.get('/debug/cards', isAuth, cardController.getDebugPage);
router.get('/api/cards', isAuth, cardController.getCardsApi);
router.post('/api/get-message-html', (req, res) => {
    const { headerText, bodyText } = req.body;
    console.log('receved request');
    res.render('partials/message', {
        headerText: headerText,
        bodyText: bodyText
    });
});

router.get('/login', isGuest, authController.getLogin);
router.post('/login', isGuest, authController.postLogin);
router.get('/registration', isGuest, authController.getRegistration);
router.post('/registration', isGuest, handleAvatarUpload, authController.postRegistration);


router.post('/logout', isAuth, userController.postLogout);

router.use((_, res) => {
    res.status(404).render('404');
});

module.exports = router;
