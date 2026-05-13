const User = require('../models/user');
const { ValidationError } = require('../model');

const userController = {
    getMainPage: async (req, res) => {
        if (!req.session.userId) {
            return res.redirect('/');
        }

        try {
            const user = await User.find(req.session.userId);
            res.render('main', {
                userAvatarFilename: user.avatar_path,
                userName: user.login,
                userCode: 'CHANGEME'
            });
        } catch (err) {
            console.error('Login Error:', err);
            res.render('login', { error: 'SERVER ERROR. TRY AGAIN LATER' });
        }
    },

    postLogout: (req, res) => {
        req.session.destroy(err => {
            if (err) {
                console.error('Logout Error:', err);
                return res.status(500).send('SERVER ERROR. TRY AGAIN LATER');
            }
            res.clearCookie('connect.sid');
            res.redirect('/login');
        });
    }
}

module.exports = userController;
