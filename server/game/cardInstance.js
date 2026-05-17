module.exports = class CardInstance {
    constructor(card) {
        this.id = card.id;
        this.baseId = card.id;

        this.baseHp = card.hp;
        this.baseAtk = card.atk;
        this.baseDef = card.def;

        this.hp = card.hp;
        this.atk = card.atk;
        this.def = card.def;
        this.cost = card.cost;

        this.name = card.name;
        this.description = card.description;
        this.pictureUrl = card.picture_path
            ? `/public/static/heroes/${encodeURIComponent(card.picture_path)}`
            : null;

        this.isDead = false;
        this.hasAttackedThisTurn = true;
        this.#resetAbilityFlags();
    }

    takeDamage(damage, ignoreShields) {
        const actualDamage = Math.max(0, damage - ignoreShields ? this.def : 0);

        this.hp -= actualDamage;

        if (this.hp <= 0) {
            this.hp = 0;
            this.isDead = true;
        }

        return actualDamage;
    }

    attack(target, ability) {
        this.#activateAbility(ability);
        if (this.isFrozen) {
            throw new Error(`${this.name} is frozen. It can't attack this turn.`);
        }
        if (this.hasAttackedThisTurn && !this.hasAdditionalAttack) {
            throw new Error(`${this.name} has already attacked this turn.`);
        }
        if (this.isDead) {
            throw new Error(`Dead cards cannot attack.`);
        }

        let dealt = target.takeDamage(this.atk
            + Math.trunc((this.attackBonus ?? 0) * this.atk), this.ignoreShields);
        let received = 0;
        if (target.isSpiky && !target.isDead) {
            received = this.takeDamage(Math.trunc(dealt * 0.5));
        }

        if (this.hasAttackedThisTurn)
            this.hasAdditionalAttack = false;
        this.hasAttackedThisTurn = true;
        return [dealt, received];
    }

    #activateAbility(ability) {
        switch (ability) {
            case 'Brute':
                this.ignoreShields = true;
                break;
            case 'Barbarian':
                this.attackBonus = 0.5;
                break;
            case 'Berserker':
                this.hasAdditionalAttack = false;
                break;
        }
    }

    #resetAbilityFlags() {
        this.isFrozen = false;
        this.ignoreShields = false;
        this.hasAdditionalAttack = false;
        this.canAttackOpponentDirectly = false;
        this.attackBonus = 0;
    }

    #activateAbility(ability) {
        switch (ability) {
            case 'Brute':
                this.ignoreShields = true;
                break;
            case 'Barbarian':
                this.attackBonus = 0.5;
                break;
            case 'Berserker':
                this.hasAdditionalAttack = false;
                break;
        }
    }

    #resetAbilityFlags() {
        this.isFrozen = false;
        this.ignoreShields = false;
        this.hasAdditionalAttack = false;
        this.canAttackOpponentDirectly = false;
        this.attackBonus = 0;
    }

    resetTurn() {
        this.hasAttackedThisTurn = false;
        this.#resetAbilityFlags();
    }
}
