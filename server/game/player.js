const assert = require('node:assert');

module.exports = class Player {

    constructor(user, passive, active) {
        this.userId = user.id;
        this.name = user.login;
        this.avatarFilename = user.avatar_path;
        this.passive = passive;
        this.active = active;
        this.hp = 20;
        this.income = 1;
        this.mana = 3;
        this.max_hand = 5;
        this.max_desk = 5;
        this.max_mana = 10;
        this.hand = [];
        this.desk = [];
        this.#handleStatAffectingPassive();
    }

    draw(deck) {
        if (deck.length !== 0
            && this.hand.length < this.max_hand) {
            let card = deck.pop();
            this.#handleCardAffectingPassive(card);
            this.hand.push(card);
            return card;
        }
        return null;
    }

    playCardToDesk(cardId) {
        let card = this.hand.find(card => card.id === cardId);
        if (!card)
            throw new Error("Can't play card you don't have on your hand.");
        if (this.desk.length >= this.max_desk)
            throw new Error("Can't play another card on desk, you have no more space.");
        if (card.cost > this.mana)
            throw new Error("Can't play this card: not enough mana.");
        this.hand = this.hand.filter(c => c !== card);
        this.mana -= card.cost;
        this.desk.push(card);
    }

    getCardFromDesk(cardId) {
        const card = this.desk.find(c => c.id === cardId);

        if (!card) {
            throw new Error(`Card ${cardId} is not on the board.`);
        }
        return card;
    }

    takeDamage(damage) {
        let random = Math.random();
        if (this.dodgeChance && random > this.dodgeChance)
            return 0; //dodged //todo, let client know it was a dodge
        this.hp = Math.max(this.hp - damage, 0);
        return damage;
    }

    #handleStatAffectingPassive() {
        switch (this.passive.name) {
            case 'Invested':
                this.income += 1;
                break;
            case 'Prepared':
                this.mana = this.max_mana;
                break;
            case 'Dodgy':
                this.dodgeChance = 0.5;
                break;
            case 'Spacious':
                this.max_desk += 1;
                break;
            case 'Big handed':
                this.max_hand += 1;
                break;
            case 'Beefy':
                'Increase your life by 50%.';
                this.hp *= 1.5;
                break;
        }

    }

    //by ref?
    #handleCardAffectingPassive(card) {
        switch (this.passive.name) {
            case 'Tactical':
                card.hasAttackedThisTurn = false;
                break;
            case 'Resistant':
                card.def += 1;
                card.baseDef += 1;
                break;
            case 'Spiky':
                card.isSpiky = true;
                break;
        }
    }
}
