const { Model, ValidationError } = require('../model');
const bcrypt = require('bcrypt');
const AssetManager = require('../utils/assetManager');
const pool = require('../database/db');

//todo: handle avatar path
class User extends Model {
    static table = 'users';

    constructor(attrs) {
        const { password, ...strippedAttrs } = attrs;
        super(strippedAttrs);
        this.password_hash = password;

        this.id = this.id || null;
        if (this.id && (typeof this.id !== 'number'
            || this.id < 0
            || !Number.isInteger(this.id)
            || !Number.isFinite(this.id))) {
            throw new ValidationError('Id is invalid.');
        }

        this.login = this.login || null;
        if (!this.login
            || typeof this.login !== 'string'
            || this.login.length > 30) {
            throw new ValidationError('Login is invalid.');
        }

        this.avatar_path = this.avatar_path || null;
        if (this.avatar_path
            && (typeof this.avatar_path !== 'string'
                || !AssetManager.avatarExistsSync(this.avatar_path))) {
            throw new ValidationError('Avatar path is invalid.');
        }
    }

    async hashed() {
        this.password_hash = await bcrypt.hash(this.password_hash, 10);
        return this;
    }

    static async updateAvatar(userId, newAvatarPath) {
        const sql = "UPDATE users SET avatar_path = ? WHERE id = ?";
        await pool.query(sql, [newAvatarPath, userId]);
    }

    static async login(login, password) {
        const [rows] = await pool.query(
            `SELECT * FROM ${this.table} WHERE login = ?`,
            [login]
        );

        if (rows.length === 0) {
            throw new ValidationError(`No user with login ${login} exists.`);
        }

        const isMatch = await bcrypt.compare(password, rows[0].password_hash);

        if (!isMatch) {
            throw new ValidationError("Invalid password.");
        }

        return new User(rows[0]);
    }

    static async isExistsByLogin(login) {
        const [rows] = await pool.query(
            `SELECT id FROM ${this.table} WHERE login = ?`,
            [login]
        );

        return rows.length > 0;
    }

    static async getUserFromLogin(login) {
        const [rows] = await pool.query(
            'SELECT * FROM users WHERE login = ?',
            [login]
        );

        if (rows.length === 0) {
            throw new ValidationError(`No user with login ${login} exists.`);
        }

        return new User(rows[0]);
    }

    static async findById(id) {
        const [rows] = await pool.query(
            `SELECT id, login, avatar_path FROM ${this.table} WHERE id = ?`,
            [id]
        );
        if (rows.length === 0) return null;
        return rows[0];
    }
}

module.exports = User;
