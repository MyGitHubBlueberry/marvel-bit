const { Model, ValidationError } = require('../model');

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

        this.has_target = this.has_target || false;
    }
}
