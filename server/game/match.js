const { getKillRewardByTier } = require('./cardTier');

module.exports = class Match {
    static MAX_TIMER = 30000;

    constructor(player1, player2, deck, onStateUpdate) {
        this.player1 = player1;
        this.player2 = player2;
        this.deck = deck;
        this.activePlayerId = Date.now() % 2
            ? this.player1.userId : this.player2.userId;
        this.status = 'ONGOING';
        this.turnTimer = null;
        this.winnerId = null;
        this.onStateUpdate = onStateUpdate;
        this.isPaused = false;
        this.pausedTimeRemaining = null;
        this.turnCount = 0;
    }

    startTurn() {
        this.turnCount++;
        const activePlayer = this.getActivePlayer();
        activePlayer.playedCardThisTurn = false;
        activePlayer.attackedThisTurn = false;
        activePlayer.mana = Math.min(activePlayer.mana + activePlayer.income,
            activePlayer.max_mana);
        activePlayer.desk.forEach(card => card.resetTurn());

        const firstCardId = activePlayer.draw(this.deck)?.baseId;
        const drawnCardIds = firstCardId != null ? [firstCardId] : null;

        if (activePlayer.passive.name === 'Greedy') {
            let card;

            while ((card = activePlayer.draw(this.deck))) {
                drawnCardIds.push(card.baseId);
            }
        }

        this.turnStartedAt = Date.now();
        clearTimeout(this.turnTimer);
        this.turnTimer = setTimeout(_ => {
            this.endTurn();
            this.onStateUpdate({
                action: 'TURN_ENDED',
                animationData: {
                    newActivePlayerId: this.activePlayerId,
                    isTurnTimeEnded: true
                }
            });
        }, Match.MAX_TIMER);

        if (!drawnCardIds)
            return;

        this.onStateUpdate({
            action: 'CARD_DRAWN',
            animationData: {
                drawerId: this.activePlayerId,
                drawnCardIds: drawnCardIds
            }
        });
    }

    pause() {
        if (this.isPaused || this.status !== 'ONGOING') return;
        this.isPaused = true;
        clearTimeout(this.turnTimer);
        this.turnTimer = null;
        this.pausedTimeRemaining = Math.max(0, Match.MAX_TIMER - (Date.now() - this.turnStartedAt));
    }

    resume() {
        if (!this.isPaused || this.status !== 'ONGOING') return;
        this.isPaused = false;
        const remaining = this.pausedTimeRemaining ?? Match.MAX_TIMER;
        this.pausedTimeRemaining = null;
        this.turnStartedAt = Date.now() - (Match.MAX_TIMER - remaining);
        this.turnTimer = setTimeout(() => {
            this.endTurn();
            this.onStateUpdate({
                action: 'TURN_ENDED',
                animationData: {
                    newActivePlayerId: this.activePlayerId,
                    isTurnTimeEnded: true
                }
            });
        }, remaining);
        this.onStateUpdate({ action: 'GAME_RESUMED', animationData: null });
    }

    handlePlayerAction(userId, actionType, payload) {
        if (this.status !== 'ONGOING') return false;
        if (this.isPaused) throw new Error('Game is paused while opponent reconnects.');
        if (userId !== this.activePlayerId) throw new Error("It is not your turn!");

        const player = this.getActivePlayer();
        const opponent = this.getOpponent();

        let eventData = null;

        if (actionType === 'PLAY_CARD') {
            player.playCardToDesk(payload.cardId);
            player.playedCardThisTurn = true;
            eventData = {
                action: 'CARD_PLAYED',
                animation_data: {
                    ownerId: userId,
                    cardId: payload.cardId
                }
            };
        }
        else if (actionType === 'ATTACK_CARD') {
            const yourCard = player.getCardFromDesk(payload.attackerCardId);
            const targetCard = opponent.getCardFromDesk(payload.targetCardId);
            const [dealt, received] = yourCard.attack(targetCard,
                player.usedAbilityThisTurn
                    ? player.active.name
                    : null);
            player.attackedThisTurn = true;
            eventData = {
                action: 'CARD_ATTACKED',
                animationData: {
                    attackerCardId: payload.attackerCardId,
                    targetCardId: payload.targetCardId,
                    isTargetDead: targetCard.isDead,
                    dealtDmg: dealt,
                    receivedDmg: received
                }
            };

            if (targetCard.isDead) {
                player.mana = Math.min(player.max_mana,
                    player.mana + getKillRewardByTier(targetCard));
            }
            if (yourCard.isDead) {
                opponent.mana = Math.min(opponent.max_mana,
                    opponent.mana + getKillRewardByTier(yourCard));
            }

            opponent.desk = opponent.desk.filter(card => !card.isDead);
            player.desk = player.desk.filter(card => !card.isDead);
        } else if (actionType === 'ATTACK_OPPONENT') {
            const yourCard = player.getCardFromDesk(payload.attackerCardId);
            const canAttackDirectly = player.usedAbilityThisTurn
                && player.active.name === 'Assassin'
                && yourCard.canAttackOpponentDirectly

            if (opponent.desk.length > 0 && !canAttackDirectly) {
                throw new Error("You must attack enemy cards first!");
            }
            const [dealt, received] = yourCard.attack(opponent);
            player.attackedThisTurn = true;
            eventData = {
                action: 'OPPONENT_ATTACKED',
                animationData: {
                    attackerCardId: payload.attackerCardId,
                    attackerId: userId,
                    targetId: opponent.userId,
                    isTargetDead: opponent.hp === 0,
                    dealtDmg: dealt,
                    receivedDmg: received,
                    dodged: !!opponent.lastHitDodged,
                }
            };
        } else if (actionType === 'ACTIVATE_ABILITY') {
            const player = this.getActivePlayer();
            player.useAbility(this.getOpponent(), payload?.targetId);
            eventData = {
                action: 'ABILITY_ACTIVATED',
                animationData: {
                    userId,
                    abilityName: player.active.name,
                    targetId: payload?.targetId
                }
            };
        } else if (actionType === 'REPLACE_CARD') {
            if (!this.canReplaceCard(player)) {
                throw new Error('Card replacement is no longer available.');
            }

            const cardIdToReplace = Number(payload?.cardId);
            if (!Number.isInteger(cardIdToReplace)) {
                throw new Error('Invalid card selected for replacement.');
            }

            const cardIndex = player.hand.findIndex(c => c.id === cardIdToReplace);
            if (cardIndex === -1) {
                throw new Error('Card not found in hand.');
            }

            const [oldCard] = player.hand.splice(cardIndex, 1);
            this.deck.push(oldCard);

            const newCard = player.drawFromBeginning(this.deck);
            if (!newCard) {
                this.deck.pop();
                player.hand.splice(cardIndex, 0, oldCard);
                throw new Error('Deck is empty, cannot replace.');
            }

            eventData = {
                action: 'CARD_REPLACED',
                animationData: {
                    userId
                }
            };

            this.endTurn();
        } else if (actionType === 'END_TURN') {
            this.endTurn();
            eventData = {
                action: 'TURN_ENDED',
                animationData: {
                    newActivePlayerId: this.activePlayerId,
                    isTurnTimeEnded: false
                }
            };
        }

        this.checkWinCondition();

        return eventData;
    }

    endTurn() {
        const player = this.getActivePlayer();
        player.tunrsSinceAbilityActivated++;
        player.usedAbilityThisTurn = false;
        player.desk.forEach(card => card.unfreeze());
        this.activePlayerId = this.activePlayerId === this.player1.userId
            ? this.player2.userId
            : this.player1.userId;

        this.startTurn();
    }

    checkWinCondition() {
        const player1HasNoMoves = this.player1.hand.length === 0
            && this.player1.desk.length === 0;
        const player2HasNoMoves = this.player2.hand.length === 0
            && this.player2.desk.length === 0;
        const someoneHasNoCardsLeft = this.deck.length === 0
            && (player1HasNoMoves || player2HasNoMoves);
        if (this.player1.hp <= 0
            || this.player2.hp <= 0
            || someoneHasNoCardsLeft) {
            this.status = 'FINISHED';
            clearTimeout(this.turnTimer);

            this.winnerId = someoneHasNoCardsLeft
                ? (player1HasNoMoves ? this.player1.userId : this.player2.userId)
                : (this.player1.hp > 0 ? this.player1.userId : this.player2.userId);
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

    canReplaceCard(player) {
        return !player.playedCardThisTurn
            && !player.attackedThisTurn
            && player.hand.length > 0
            && this.deck.length > 0;
    }

    getPublicState(requestingUserId) {
        const isPlayer1 = this.player1.userId === requestingUserId;
        const me = isPlayer1 ? this.player1 : this.player2;
        const opponent = isPlayer1 ? this.player2 : this.player1;
        const { id: _activeId, ...active } = me.active;
        const { id: _passiveId, ...passive } = me.passive;
        const canReplaceCard = this.activePlayerId === requestingUserId && this.canReplaceCard(me);

        return {
            status: this.status,
            winnerId: this.winnerId,
            activePlayerId: this.activePlayerId,
            myTurn: this.activePlayerId === requestingUserId,

            me: {
                userId: me.userId,
                name: me.name,
                avatarFilename: me.avatarFilename,
                hp: me.hp,
                mana: me.mana,
                maxMana: me.max_mana,
                hand: me.hand,
                handSize: me.hand.length,
                desk: me.desk,
                isActiveAbilityUsed: me.usedAbilityThisTurn,
                turnsTillActiveAbility: me.active.turn_cooldown - me.tunrsSinceAbilityActivated,
                active: active,
                passive: passive,
                canReplaceCard: canReplaceCard
            },

            opponent: {
                userId: opponent.userId,
                name: opponent.name,
                avatarFilename: opponent.avatarFilename,
                hp: opponent.hp,
                desk: opponent.desk,
                handSize: opponent.hand ? opponent.hand.length : 0,
                hand: me.passive.name === 'Open-minded' ? opponent.hand : null
            },

            cardsLeftInDeck: this.deck.length,
            isPaused: this.isPaused,
            turnCount: this.turnCount,
            timerSecondsLeft: this.isPaused
                ? Math.ceil(this.pausedTimeRemaining / 1000)
                : (this.turnStartedAt
                    ? Math.max(0, Math.ceil((Match.MAX_TIMER - (Date.now() - this.turnStartedAt)) / 1000))
                    : Math.ceil(Match.MAX_TIMER / 1000))
        };
    }
}
