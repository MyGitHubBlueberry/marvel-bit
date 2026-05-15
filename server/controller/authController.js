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

            return res.redirect('/');
        } catch (err) {
            if (err instanceof ValidationError) {
                return res.render('login', { error: err.message });
            }

            console.error('Login Error:', err);
            res.render('login', { error: 'SERVER ERROR. TRY AGAIN LATER' });
        }
    },

    getRegistration: (req, res) => {
        if (req.session.userId) {
            return res.redirect('/');
        }

        res.render('registration', { error: null });
    },

    postRegistration: async (req, res) => {
        const { login, password, password_confirm } = req.body || {};

        try {
            if (!login || !password) {
                throw new ValidationError('Login and password are required.');
            }

            if (await User.isExistsByLogin(login)) {
                throw new ValidationError('User with this login already exists.');
            }

            if (password !== password_confirm) {
                throw new ValidationError('Passwords do not match.');
            }

            if (req.fileValidationError) {
                return res.render('registration', { error: req.fileValidationError });
            }

            const avatar_path = req.file?.filename;
            const user = new User({ login, password, avatar_path });
            await user.hashed();
            await user.save();

            req.session.userId = user.id;
            return res.redirect('/');
        } catch (err) {
            if (err instanceof ValidationError) {
                return res.render('registration', { error: err.message });
            }

            console.error('Registration Error:', err);
            res.render('registration', { error: 'SERVER ERROR. TRY AGAIN LATER' });
        }
    }
};

module.exports = authController;
