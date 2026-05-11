const pool = require('./database/db');
const assert = require('node:assert');

class ValidationError extends Error {}

class Model {
    static table = null;

    constructor(attrs) {
        Object.assign(this, attrs);
    }

    static async find(id) {
        assert.notEqual(this.table, null,
            "Can't use 'find' method on a model with undefined table");

        if (!id || typeof id !== 'number' || id < 0) {
            throw new Error("ID is invalid.");
        }

        const [rows] = await pool.query(
            `SELECT * FROM ${this.table} WHERE id = ? LIMIT 1`, [id]
        );

        if (rows.length > 0) {
            return new this(rows[0]);
        }
        return null;
    }

    async delete() {
        const tableName = this.constructor.table;
        assert.notEqual(tableName, null,
            "Can't use 'delete' method on a model with undefined table");
        if (!this.id || typeof this.id !== 'number' || this.id < 0) {
            throw new Error("ID is invalid.");
        }

        const [result] = await pool.query(
            `DELETE FROM ${tableName} WHERE id = ? LIMIT 1`, [this.id]
        );
        return result.affectedRows > 0;
    }

    async save() {
        const tableName = this.constructor.table;

        assert.notEqual(tableName, null,
            "Can't use 'save' method on a model with undefined table");

        if (this.id) {
            const [rows] = await pool.query(
                `SELECT * FROM ${tableName} WHERE id = ?`, [this.id]
            );

            if (rows.length === 0) {
                throw new Error("Cannot update: Record does not exist in the database.");
            }

            const record = rows[0];
            let data = {};

            Object.entries(this)
                .filter(([key, value]) =>
                    key !== 'id' &&
                    key !== 'table' &&
                    record[key] !== value)
                .forEach(([key, value]) => {
                    data[key] = value;
                });

            if (Object.keys(data).length === 0) {
                return this;
            }

            await pool.query(
                `UPDATE ${tableName} SET ? WHERE id = ?`, [data, this.id]
            );

            return this;
        } else {
            let data = Object.entries(this)
                .filter(([key, _]) => key !== 'id' && key !== 'table');

            const keys = data.map(([key, _]) => key);
            const values = data.map(([_, value]) => value);
            const placeholders = values.map(_ => '?').join(', ');

            const [result] = await pool.query(
                `INSERT INTO ${tableName} (${keys.join(', ')}) VALUES (${placeholders})`,
                values
            );

            this.id = result.insertId;
            return this;
        }
    }

    static async findAll() {
        assert.notEqual(this.table, null,
            "Can't use 'save' method on a model with undefined table");
        const [rows] = await pool.query(`SELECT * FROM ${this.table}`);
        return rows
            .map(row => new this(row));
    }
}

Model.ValidationError = ValidationError;

module.exports = {
    Model,
    ValidationError
}
