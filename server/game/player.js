const assert = require('node:assert');

module.exports = class Player {
    static MAX_HP = 20;
    static MAX_HAND = 5;
    static MAX_DESK = 5;
    static MAX_MANA = 10;

    constructor(userId, name = '', avatarFilename = null) {
        assert.equal(typeof userId, 'number', "userId should be 'number'");
        this.userId = userId;
        this.name = name;
        this.avatarFilename = avatarFilename;
        this.hp = Player.MAX_HP;
        this.maxMana = 0;
        this.mana = 0;
        this.hand = [];
        this.desk = [];
    }

    draw(deck) {
        let cards = [];
        while (deck.length !== 0
            && this.hand.length < Player.MAX_HAND) {
            let card = deck.pop()
            cards.push(card)
            this.hand.push(card);
        }
        return cards;
    }

    playCardToDesk(cardId) {
        let card = this.hand.find(card => card.id === cardId);
        if (!card)
            throw new Error("Can't play card you don't have on your hand.");
        if (this.desk.length >= Player.MAX_DESK)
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
        this.hp = Math.max(this.hp - damage, 0);
    }
}
