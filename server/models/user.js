const Model = require('../model');
const pool = require('../db/db');

class ValidationError extends Error {}

//todo: handle avatar path
class User extends Model {
    static table = 'users';

    constructor(attrs) {
        super(attrs);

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

        this.password = this.password || null;
        if (!this.password 
            || typeof this.password !== 'string' 
            || this.password.length > 255) {
            throw new ValidationError('Password is invalid.');
        }
    }

    static async login(login, password) {
        const [rows] = await pool.query(
            `SELECT * FROM ${this.table} WHERE login = ?`, 
            [login]
        );

        if (rows.length === 0) {
            throw new ValidationError(`No user with login ${login} exists.`);
        }
        
        //todo: validate with encryption package
        if (rows[0]?.password !== password) {
            throw new ValidationError("Passwords don't match.");
        }

        return new User(rows[0]);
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
}

User.ValidationError = ValidationError;

module.exports = User;
