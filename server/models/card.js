const { Model, ValidationError } = require('../model');

class Card extends Model {
    static table = 'cards';

    constructor(attrs) {
        super(attrs);

        if (this.id && (typeof this.id !== 'number'
            || this.id < 0
            || !Number.isInteger(this.id)
            || !Number.isFinite(this.id))) {
            throw new ValidationError('Id is invalid.');
        }

        if (!this.name
            || typeof this.name !== 'string'
            || this.name.length > 30) {
            throw new ValidationError('Name is invalid');
        }

        if (this.description
            && typeof this.description !== 'string') {
            throw new ValidationError('Description is invalid');
        }

        if (this.picture_path
            && (typeof this.picture_path !== 'string'
                || this.picture_path.length > 255)) {
            throw new ValidationError('Picture path is invalid');
        }

        if (!this.hp
            || typeof this.hp !== 'number'
            || this.hp <= 0) {
            throw new ValidationError('Hp is invalid');
        }

        if (this.atk === null
            || typeof this.atk !== 'number'
            || this.atk < 0) {
            throw new ValidationError('Atk is invalid');
        }

        if (this.def === null
            || typeof this.def !== 'number'
            || this.def < 0) {
            throw new ValidationError('Def is invalid');
        }

        if (this.cost === null
            || typeof this.cost !== 'number'
            || this.cost < 0) {
            throw new ValidationError('cost is invalid');
        }
    }
}

module.exports = Card;
