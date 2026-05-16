const { Model, ValidationError } = require('../model');
const pool = require('../database/db');

class PassiveAbility extends Model {
    static table = 'passive_abilities';

    constructor(attrs) {
        super(attrs);

        if (this.id == null
            || typeof this.id !== 'number'
            || this.id < 0
            || !Number.isInteger(this.id)
            || !Number.isFinite(this.id)) {
            throw new ValidationError('Id is invalid.');
        }

        if (!this.name
            || typeof this.name !== 'string'
            || this.name.length > 30) {
            throw new ValidationError('Name is invalid.');
        }

        if (this.description
            && typeof this.description !== 'string') {
            throw new ValidationError('Description is invalid.');
        }
    }

    static async getThreeRandomOnes() {
        const [rows] = await pool.query(
            `SELECT * FROM ${this.table} ORDER BY RAND() LIMIT 3`
        );
        return rows.map(row => new PassiveAbility(row));
    }
}

module.exports = PassiveAbility;
