module.exports = class Player {

    constructor(user, passive, active) {
        this.userId = user.id;
        this.name = user.login;
        this.avatarFilename = user.avatar_path;
        this.passive = passive;
        this.active = active;
        this.max_hp = 20;
        this.max_hand = 4;
        this.max_desk = 3;
        this.max_mana = 10;
        this.hp = this.max_hp;
        this.income = 2;
        this.mana = 3;
        this.hand = [];
        this.desk = [];
        this.tunrsSinceAbilityActivated = 0;
        this.usedAbilityThisTurn = false;
        this.playedCardThisTurn = false;
        this.attackedThisTurn = false;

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

    drawFromBeginning(deck) {
        if (deck.length !== 0
            && this.hand.length < this.max_hand) {
            let card = deck.shift();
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

    takeDamage(damage, _ignoreShields) {
        let random = Math.random();
        if (this.dodgeChance && random > this.dodgeChance) {
            this.lastHitDodged = true;
            return 0; //dodged
        }
        this.lastHitDodged = false;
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
        if (this.usedAbilityThisTurn) {
            throw new Error("Can't play ability: you have used it this turn already.")
        }

        this.mana -= this.active.cost;
        this.tunrsSinceAbilityActivated = 0;
        this.usedAbilityThisTurn = true;

        switch (this.active.name) {
            case 'Healer': {
                const card = this.desk.find(card => card.id === targetId);
                if (!card) {
                    console.error("Healer: Couldn't find played card by id");
                    throw new Error('Invalid data');
                }
                card.hp = card.baseHp;
                break;
            }
            case 'Cleric':
                this.desk.forEach(card =>
                    card.hp = Math.min(card.baseHp, card.hp + 1));
                break;
            case 'Alchemist':
                this.hp = Math.min(this.max_hp, Math.trunc(this.hp * 1.5));
                break;
            case 'Banshee': {
                const card = opponent.desk.find(card => card.id === targetId);
                if (!card) {
                    console.error("Banshee: Couldn't find enemy's played this card by id");
                    throw new Error('Invalid data');
                }
                card.atk = 1;
                break;
            }
            case 'Merchant':
                this.hand.forEach(card => card.cost = Math.floor(card.cost / 2));
                break;
            case 'Assassin': {
                const card = this.desk.find(card => card.id === targetId);
                if (!card) throw new Error('Invalid data');
                card.canAttackOpponentDirectly = true;
                break;
            }
            case 'Berserker': {
                const card = this.desk.find(card => card.id === targetId);
                if (!card) throw new Error('Invalid data');
                card.hasAdditionalAttack = true;
                break;
            }
            case 'Barbarian':
                this.desk.forEach(card => card.attackBonus = 0.5);
                break;
            case 'Brute':
                this.desk.forEach(card => card.ignoreShields = true);
                break;
            case 'Illusionist': {
                const card = opponent.desk.find(card => card.id === targetId)
                    || this.desk.find(card => card.id === targetId);
                if (!card) {
                    console.error("Illusionist: Couldn't find played card with this id");
                    throw new Error('Invalid data');
                }
                let temp = card.atk;
                card.atk = card.hp;
                card.hp = temp;
                break;
            }
            case 'Cultist': {
                const card = this.desk.find(card => card.id === targetId);
                if (!card) {
                    console.error("Cultist: Couldn't find played card with this id");
                    throw new Error('Invalid data');
                }
                this.desk = this.desk.filter(c => c != card);
                opponent.takeDamage(card.hp);
                break;
            }
            case 'Windmage': {
                const card = opponent.desk.find(card => card.id === targetId);
                if (!card) {
                    console.error("Windmage: Couldn't find opponet played card with this id");
                    throw new Error('Invalid data');
                }
                opponent.desk = opponent.desk.filter(c => c != card);
                opponent.hand.push(card);
                break;
            }
            case 'Cryomancer': {
                const card = opponent.desk.find(card => card.id === targetId);
                if (!card) {
                    console.error("Cryomancer: Couldn't find opponet played card with this id");
                    throw new Error('Invalid data');
                }
                card.isFrozen = true;
                break;
            }
        }
    }
}
