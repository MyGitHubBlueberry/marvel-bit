const { Model, ValidationError } = require('../model');
const pool = require('../database/db');
const assert = require('node:assert');

class ActiveAbility extends Model {
    static table = 'active_abilities';

    constructor(attrs) {
        super(attrs);

        if (this.id == null
            || ((typeof this.id !== 'number'
                || this.id < 0
                || !Number.isInteger(this.id)
                || !Number.isFinite(this.id)))) {
            throw new ValidationError('Id is invalid.');
        }

        if (this.name == null
            || typeof this.name !== 'string'
            || this.name.length > 30) {
            throw new ValidationError('Name is invalid');
        }

        if (this.turn_cooldown == null
            || typeof this.turn_cooldown !== 'number'
            || this.turn_cooldown < 0) {
            throw new ValidationError('Turn cooldown is invalid');
        }

        if (this.cost == null
            || typeof this.cost !== 'number'
            || this.cost < 0) {
            throw new ValidationError('Cost is invalid');
        }

        if (this.description
            && typeof this.description !== 'string') {
            throw new ValidationError('Description is invalid');
        }

        const validTargetTypes = ['NONE', 'ENEMY_CARD', 'YOUR_CARD', 'ANY_CARD'];
        if (this.target_type && !validTargetTypes.includes(this.target_type)) {
            throw new ValidationError('Target type is invalid');
        }

        this.target_type = this.target_type || 'NONE';
    }

    static async getRandom() {
        const [rows] = await pool.query(
            `SELECT * FROM ${this.table} ORDER BY RAND() LIMIT 1`
        );
        return new ActiveAbility(rows[0]);
    }

    static async findByName(name) {
        const [rows] = await pool.query(
            `SELECT * FROM ${this.table} WHERE name = ? LIMIT 1`, [name]
        );
        if (rows.length > 0) {
            return new ActiveAbility(rows[0]);
        }
        return null;
    }
}

module.exports = ActiveAbility;
