const express = require('express');
const router = express.Router();
const authController = require('../controller/authController');
const userController = require('../controller/userController');
const cardController = require('../controller/cardController');
const AssetManager = require('../utils/assetManager');
const multer = require('multer');

const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
        cb(null, AssetManager.avatarDir); 
    },
    filename: (_req, _file, cb) => {
        cb(null, crypto.randomUUID());
    },
});

const upload = multer({ storage: storage });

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

router.get('/', isAuth, userController.getMainPage);
router.get('/game', isAuth, userController.getGamePage);
router.get('/debug/cards', isAuth, cardController.getDebugPage);
router.get('/api/cards', isAuth, cardController.getCardsApi);

router.get('/login', isGuest, authController.getLogin);
router.post('/login', isGuest, authController.postLogin);
router.get('/registration', isGuest, authController.getRegistration);
router.post('/registration', isGuest, upload.single('avatar'), authController.postRegistration);

router.post('/logout', isAuth, userController.postLogout);

router.use((req, res) => {
    res.status(404).render('404');
});

module.exports = router;
