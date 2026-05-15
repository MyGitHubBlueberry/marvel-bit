const { Model, ValidationError } = require('../model');

class Card extends Model {
    static table = 'cards';

    constructor(attrs) {
        super(attrs);

        this.id = this.id || null;
        if (this.id && (typeof this.id !== 'number'
            || this.id < 0
            || !Number.isInteger(this.id)
            || !Number.isFinite(this.id))) {
            throw new ValidationError('Id is invalid.');
        }

        this.name = this.name || null;
        if (!this.name
            || typeof this.name !== 'string'
            || this.name.length > 30) {
            throw new ValidationError('Name is invalid');
        }

        this.description = this.description || null;
        if (this.description
            && typeof this.description !== 'string') {
            throw new ValidationError('Description is invalid');
        }

        this.picture_path = this.picture_path || null;
        if (this.picture_path
            && (typeof this.picture_path !== 'string'
                || this.picture_path.length > 255)) {
            throw new ValidationError('Picture path is invalid');
        }

        this.hp = this.hp || null;
        if (!this.hp
            || typeof this.hp !== 'number'
            || this.hp <= 0) {
            throw new ValidationError('Hp is invalid');
        }

        this.atk = this.atk || null;
        if (this.atk === null
            || typeof this.atk !== 'number'
            || this.atk < 0) {
            throw new ValidationError('Atk is invalid');
        }

        this.def = this.def || null;
        if (this.def === null
            || typeof this.def !== 'number'
            || this.def < 0) {
            throw new ValidationError('Def is invalid');
        }

        this.cost = this.cost || null;
        if (this.cost === null
            || typeof this.cost !== 'number'
            || this.cost < 0) {
            throw new ValidationError('cost is invalid');
        }
    }
}

module.exports = Card;
