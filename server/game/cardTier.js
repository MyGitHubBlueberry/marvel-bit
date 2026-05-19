function getCardTierPower(card) {
    return (card.baseHp ?? card.hp ?? 0)
        + (card.baseAtk ?? card.atk ?? 0)
        + (card.baseDef ?? card.def ?? 0)
        + (card.baseCost ?? card.cost ?? 0);
}

function getCardTier(card) {
    const power = getCardTierPower(card);

    if (power >= 20) return 'legendary';
    if (power >= 14) return 'epic';
    if (power >= 10) return 'rare';
    return 'common';
}

function getKillRewardByTier(card) {
    const tier = typeof card?.tier === 'string' ? card.tier : getCardTier(card);

    if (tier === 'legendary') return 2;
    if (tier === 'epic' || tier === 'rare') return 1;
    return 0;
}

module.exports = {
    getCardTierPower,
    getCardTier,
    getKillRewardByTier
};
