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
    }
}

module.exports = userController;
