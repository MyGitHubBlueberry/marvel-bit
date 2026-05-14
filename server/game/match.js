const Player = require('./player');
const assert = require('node:assert');

module.exports = class Match {
    static MAX_TIMER = 30000;

    constructor(userId1, userId2, deck, onStateUpdate) {
        this.player1 = new Player(userId1);
        this.player2 = new Player(userId2);
        this.deck = deck;
        this.activePlayerId = Date.now() % 2 
            ? userId1 : userId2;
        this.status = 'ONGOING';
        this.turnTimer = null;
        this.winnerId = null;
        this.onStateUpdate = onStateUpdate;
    }

    startTurn() {
        const activePlayer = this.getActivePlayer();
        activePlayer.desk.forEach(card => card.resetTurn());
        activePlayer.draw(this.deck);

        clearTimeout(this.turnTimer);
        this.turnTimer = setTimeout(_ => this.endTurn(), Match.MAX_TIMER);

        this.onStateUpdate();
    }

    handlePlayerAction(userId, actionType, payload) {
        if (this.status !== 'ONGOING') return false;
        if (userId !== this.activePlayerId) throw new Error("It is not your turn!");

        const player = this.getActivePlayer();
        const opponent = this.getOpponent();

        if (actionType === 'PLAY_CARD') {
            player.playCardToDesk(payload.cardId);
        }
        else if (actionType === 'ATTACK_CARD') {
            const yourCard = player.getCardFromDesk(payload.attackerCardId);
            const targetCard = opponent.getCardFromDesk(payload.targetCardId);
            yourCard.attack(targetCard);
            opponent.desk = opponent.desk.filter(card => !card.isDead);
        } else if (actionType === 'ATTACK_OPPONENT') {
            const yourCard = player.getCardFromDesk(payload.attackerCardId);
            yourCard.attack(opponent);
        } else if (actionType === 'END_TURN') {
            this.endTurn();
        }

        this.checkWinCondition();
    }

    endTurn() {
        this.activePlayerId = this.activePlayerId === this.player1.userId
            ? this.player2.userId
            : this.player1.userId;

        this.startTurn();
    }

    checkWinCondition() {
        if (this.player1.hp <= 0 || this.player2.hp <= 0) {
            this.status = 'FINISHED';
            clearTimeout(this.turnTimer);

            this.winnerId = this.player1.hp > 0 ? this.player1.userId : this.player2.userId;
        }
    }

    getActivePlayer() {
        return this.activePlayerId === this.player1.userId 
            ? this.player1 
            : this.player2;
    }

    getOpponent() {
        return this.activePlayerId === this.player1.userId 
            ? this.player2 
            : this.player1;
    }

    getPublicState(requestingUserId) {
        const isPlayer1 = this.player1.userId === requestingUserId;
        const me = isPlayer1 ? this.player1 : this.player2;
        const opponent = isPlayer1 ? this.player2 : this.player1;

        return {
            status: this.status,
            winnerId: this.winnerId,
            activePlayerId: this.activePlayerId,
            myTurn: this.activePlayerId === requestingUserId,
            
            me: {
                userId: me.userId,
                hp: me.hp,
                hand: me.hand, 
                desk: me.desk 
            },
            
            opponent: {
                userId: opponent.userId,
                hp: opponent.hp,
                desk: opponent.desk,
                handSize: opponent.hand ? opponent.hand.length : 0 
            },

            cardsLeftInDeck: this.deck.length 
        };
    }
}
