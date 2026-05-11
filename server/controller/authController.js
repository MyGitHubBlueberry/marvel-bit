const User = require('../models/user');
const { ValidationError } = require('../model');

const authController = {
    getLogin: (req, res) => {
        if (req.session.userId) {
            return res.redirect('/');
        }

        res.render('login', { error: null });
    },

    postLogin: async (req, res) => {
        const { login, password } = req.body || {};

        try {
            const user = await User.login(login, password);

            req.session.userId = user.id;
            req.session.user = {
                login: user.login,
                avatar: user.avatar_path
            };

            return res.redirect('/');
        } catch (err) {
            if (err instanceof ValidationError) {
                return res.render('login', { error: err.message });
            }

            console.error('Login Error:', err);
            res.render('login', { error: 'SERVER ERROR. TRY AGAIN LATER' });
        }
    },
};

module.exports = authController;