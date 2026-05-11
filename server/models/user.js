const db = require('../database/db');
const Model = require('../model');

class User extends Model {
    constructor(attributes = {}) {
        super(attributes);
    }

    async save() {
        
    }

    async delete() {
        // Implement delete logic for User
    }

    async find(id) {
        // Implement find logic for User
    }
}

module.exports = User;