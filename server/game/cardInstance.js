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
    }

    takeDamage(rawDamage) {
        const actualDamage = Math.max(0, rawDamage - this.def);

        this.hp -= actualDamage;

        if (this.hp <= 0) {
            this.hp = 0;
            this.isDead = true;
        }

        return actualDamage;
    }

    attack(target) {
        if (this.hasAttackedThisTurn) {
            throw new Error(`${this.name} has already attacked this turn.`);
        }
        if (this.isDead) {
            throw new Error(`Dead cards cannot attack.`);
        }

        let dealt = target.takeDamage(this.atk);
        let recieved = 0;
        if (target.isSpiky && !target.isDead) {
            recieved = this.takeDamage(Math.trunc(dealt * 0.5));
        }

        this.hasAttackedThisTurn = true;
        return [dealt, recieved];
    }

    resetTurn() {
        this.hasAttackedThisTurn = false;
    }
}
