module.exports = class CardInstance {
    constructor(card) {
        this.baseId = card.id; 
        this.name = card.name;
        this.cost = card.cost;
        
        this.baseHp = card.hp;
        this.baseAkt = card.akt;
        this.baseDef = card.def; 

        this.currentHp = card.hp;
        this.currentAkt = card.akt;
        this.currentDef = card.def;
        
        this.isDead = false;
        this.hasAttackedThisTurn = false;
    }

    takeDamage(rawDamage) {
        const actualDamage = Math.max(0, rawDamage - this.currentDef);
        
        this.currentHp -= actualDamage;
        
        if (this.currentHp <= 0) {
            this.currentHp = 0;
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
        
        target.takeDamage(this.currentAkt);
        
        this.hasAttackedThisTurn = true;
    }

    resetTurn() {
        this.hasAttackedThisTurn = false;
    }
}
