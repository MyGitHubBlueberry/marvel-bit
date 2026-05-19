const Card = require('../models/card');
const CardInstance = require('../game/cardInstance');
const { getCardTier } = require('../game/cardTier');

const cardController = {
    getDebugPage: (req, res) => {
        res.render('cards-debug');
    },

    getCardsApi: async (req, res) => {
        try {
            const cards = await Card.findAll();
            const normalizedCards = cards.map(card => ({
                id: card.id,
                name: card.name,
                description: card.description,
                picturePath: card.picture_path,
                pictureUrl: card.picture_path
                    ? `/public/static/heroes/${encodeURIComponent(card.picture_path)}`
                    : null,
                hp: card.hp,
                atk: card.atk,
                def: card.def,
                cost: card.cost,
                tier: getCardTier(card)
            }));

            res.json({ cards: normalizedCards });
        } catch (error) {
            console.error('Cards API error:', error);
            res.status(500).json({ error: 'SERVER ERROR' });
        }
    }
};

module.exports = cardController;
