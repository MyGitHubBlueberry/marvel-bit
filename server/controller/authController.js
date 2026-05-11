const bcrypt = require('bcrypt');
const db = require('../database/db');

const authController = {
    getLogin: (req, res) => {
        if (req.session.userId) {
            return res.redirect('/');
        }

        res.render('login', { error: null });
    },

    postLogin: async (req, res) => {
        const { login, password } = req.body;

        try {
            const [users] = await db.query('SELECT * FROM users WHERE login = ?', [login]);
            const user = users[0];

            if (user) {
                const isMatch = await bcrypt.compare(password, user.password_hash);

                if (isMatch) {
                    req.session.userId = user.id;
                    req.session.user = {
                        login: user.login,
                        avatar: user.avatar_path
                    };

                    return res.redirect('/');
                }
            }

            res.render('login', { error: 'INVALID LOGIN OR PASSWORD' });

        } catch (err) {
            console.error('Login Error:', err);
            res.render('login', { error: 'SERVER ERROR. TRY AGAIN LATER' });
        }
    },
};

module.exports = authController;