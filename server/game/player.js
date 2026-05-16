const assert = require('node:assert');

module.exports = class Player {
    static MAX_HP = 20;
    static MAX_HAND = 5;
    static MAX_DESK = 5;
    static MAX_MANA = 10;

    constructor(user, passive) {
        this.userId = user.id;
        this.name = user.login;
        this.avatarFilename = user.avatar_path;
        this.passive = passive;
        this.hp = Player.MAX_HP;
        this.mana = 3;
        this.hand = [];
        this.desk = [];
    }

    draw(deck) {
        if (deck.length !== 0
            && this.hand.length < Player.MAX_HAND) {
            let card = deck.pop();
            this.hand.push(card);
            return card;
        }
        return null;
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
