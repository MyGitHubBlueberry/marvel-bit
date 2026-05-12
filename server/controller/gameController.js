const User = require('../models/user');
const Card = require('../models/card');
const CardInstance = require('../game/cardInstance');
const Match = require('../game/match');
const { ValidationError } = require('../model');

const gameController = {
    //todo;
};

async function initializeMatch(user1Id, user2Id) {
    const dbCards = await Card.findAll();
    const sharedDeck = dbCards.map(dbCard => new CardInstance(dbCard));

    sharedDeck.sort(() => Math.random() - 0.5);

    const match = new Match(user1Id, user2Id, sharedDeck);

    match.player1.draw(match.sharedDeck);
    match.player2.draw(match.sharedDeck);

    match.startTurn();
}

module.exports = gameController;
