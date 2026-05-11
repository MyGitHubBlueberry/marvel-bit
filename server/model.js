const db = require('./database/db');

class Model {
    constructor(attributes = {}) {
        Object.assign(this, attributes);
    }

    async save() {}
    async delete() {}
    async find(id) {}
}

module.exports = Model;