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

const fileFilter = (req, file, cb) => {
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
            console.error("Upload Error:", err.message);
            
            return res.render('registration', { error: "Upload Rrror: " + err.message });
        }
        
        next();
    });
};


router.get('/', isAuth, userController.getMainPage);
router.get('/game', isAuth, userController.getGamePage);
router.get('/debug/cards', isAuth, cardController.getDebugPage);
router.get('/api/cards', isAuth, cardController.getCardsApi);

router.get('/login', isGuest, authController.getLogin);
router.post('/login', isGuest, authController.postLogin);
router.get('/registration', isGuest, authController.getRegistration);
router.post('/registration', isGuest, handleAvatarUpload, authController.postRegistration);

router.post('/logout', isAuth, userController.postLogout);

router.use((req, res) => {
    res.status(404).render('404');
});

module.exports = router;
