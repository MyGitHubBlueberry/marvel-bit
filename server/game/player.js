const assert = require('node:assert');

module.exports = class Player {

    constructor(user, passive, active) {
        this.userId = user.id;
        this.name = user.login;
        this.avatarFilename = user.avatar_path;
        this.passive = passive;
        this.active = active;
        this.max_hp = 20;
        this.max_hand = 5;
        this.max_desk = 5;
        this.max_mana = 10;
        this.hp = this.max_hp;
        this.income = 1;
        this.mana = 3;
        this.hand = [];
        this.desk = [];
        this.tunrsSinceAbilityActivated = 0;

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
                this.max_hp *= 1.5;
                this.hp = this.max_hp;
                break;
        }

    }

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

    useAbility(opponent, targetId) {
        if (this.mana < this.active.cost) {
            throw new Error("Can't play ability: not enough mana.")
        }
        if (this.tunrsSinceAbilityActivated < this.active.turn_cooldown) {
            throw new Error("Can't play ability: cooldown haven't finished yet.")
        }

        this.mana -= this.active.cost;
        this.tunrsSinceAbilityActivated--;
        
        switch (this.active.name) {
            case 'Healer':
                const card = this.desk.find(card => card.id === targetId);
                if (!card) {
                    console.error("Couldn't find played this card by id");
                    throw new Error('Invalid data');
                }
                card.hp = card.baseHp;
                break;
            case 'Cleric':
                this.desk.forEach(card => 
                    card.hp = Math.min(card.baseHp, card.hp + 1));
                break;
            case 'Alchemist':
                this.hp = Math.min(player.max_hp, Math.trunc(player.hp * 1.5));
                break;
            case 'Brute':
                // 'All of your played cards can attack ignoring shields for this.active.turn.', 2, 5, false
                // todo
                break;
            case 'Barbarian':
                // 'All of your played cards have increase in attack by 50%.', 2, 5, false
                break;
            case 'Banshee':
                // 's cards and leave it with only 1 attack power.", 2, 3, true
                break;
            case 'Berserker':
                // "Selected card can attack 2 times this.active.turn.", 1, 3, true,
                break;
            case 'Merchant':
                // "Get a 50% discount for all of your cards in hand.", 3, 3, false),
                break;
            case 'Assassin':
                // "Gain ability to attack your opponent directly with this.active.card for one turn.", 3, 5, true),
                break;
            case 'Illusionist':
                // 'Swap the current Attack and HP of any target card.', 1, 2, true
                break;
            case 'Cryomancer':
                // 'Freeze an enemy card in ice. It cannot attack or use abilities next turn.', 2, 3, true
                break;
            case 'Cultist':
                // 'Destroy one of your own active cards to deal its remaining HP as direct damage to the opponent.', 3, 4, true
                break;
            case 'Windmage':
                // 'Return an enemy card from the board back into their hand.', 3, 4, true
                break;
        }
    }
}
