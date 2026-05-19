CREATE DATABASE IF NOT EXISTS db;
-- CREATE USER IF NOT EXISTS 'user'@'localhost' IDENTIFIED BY 'pass';
-- GRANT ALL PRIVILEGES ON db.* TO 'user'@'localhost';

USE db;

CREATE TABLE IF NOT EXISTS users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    login VARCHAR(30) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    avatar_path VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS cards (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(30) UNIQUE NOT NULL,
    description TEXT,
    picture_path VARCHAR(255),
    hp INT UNSIGNED,
    atk INT UNSIGNED,
    def INT UNSIGNED,
    cost INT UNSIGNED
);

DROP TABLE IF EXISTS active_abilities;
CREATE TABLE IF NOT EXISTS active_abilities (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(30) UNIQUE NOT NULL,
    description TEXT,
    turn_cooldown INT UNSIGNED NOT NULL DEFAULT 0,
    cost INT UNSIGNED NOT NULL DEFAULT 0,
    target_type ENUM('NONE', 'ENEMY_CARD', 'YOUR_CARD', 'ANY_CARD') DEFAULT 'NONE'
);

CREATE TABLE IF NOT EXISTS passive_abilities (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(30) UNIQUE NOT NULL,
    description TEXT
);

INSERT INTO cards (name, description, picture_path, hp, atk, def, cost)
VALUES
    ('Ant-Man', 'Cheap utility fighter.', 'ant-man.png', 2, 2, 0, 1),
    ('Black Panther', 'Agile fighter with sharp claws.', 'black-panther.png', 3, 4, 1, 3),
    ('Black Widow', 'Fast assassin with burst damage.', 'black-widow.png', 2, 4, 0, 3),
    ('Captain America', 'Frontline leader with solid defense.', 'captain-america.png', 6, 3, 2, 5),
    ('Dr. Strange', 'Master of the mystic arts with strong defenses.', 'dr-strange.png', 4, 5, 2, 5),
    ('Gamora', 'Fierce assassin with deadly strikes.', 'gamora.png', 3, 4, 0, 3),
    ('Groot', 'Heavy protector with high survivability.', 'groot.png', 8, 2, 3, 4),
    ('Hulk', 'Unstoppable behemoth with massive power.', 'hulk.png', 10, 8, 1, 7),
    ('Iron Man', 'High tech finisher with strong attack.', 'iron-man.png', 5, 6, 1, 6),
    ('Loki', 'Tricky attacker with balanced stats.', 'loki.png', 4, 3, 1, 4),
    ('Nick Fury', 'Tactical commander with stable body.', 'nick-fury.png', 5, 3, 1, 5),
    ('Rocket', 'Low cost glass cannon.', 'rocket.png', 1, 4, 0, 2),
    ('Scarlet Witch', 'Powerful magic user with reality-bending attacks.', 'scarlet-witch.png', 4, 8, 1, 6),
    ('Spider-Man 2099', 'Aggressive midgame striker.', 'spider-man-2099.png', 4, 5, 1, 4),
    ('Spider-Man Casual', 'Reliable early game unit.', 'spider-man-casual.png', 3, 2, 1, 2),
    ('Spider-Man Noir', 'Defensive control style fighter.', 'spider-man-noir.png', 4, 2, 2, 3),
    ('Star-Lord', 'Resourceful tactician with varied gadgets.', 'star-lord.png', 4, 3, 1, 4),
    ('Thanos', 'Inevitable conqueror with universe-altering power.', 'thanos.png', 12, 10, 3, 9),
    ('Thor', 'God of Thunder with devastating strikes.', 'thor.png', 7, 6, 2, 6),
    ('Vision', 'Premium all-round late game card.', 'vision.png', 6, 5, 2, 5)
ON DUPLICATE KEY UPDATE
    description = VALUES(description),
    picture_path = VALUES(picture_path),
    hp = VALUES(hp),
    atk = VALUES(atk),
    def = VALUES(def),
    cost = VALUES(cost);

INSERT INTO passive_abilities (name, description)
VALUES
    ('Invested', 'Double your income. Recive +3 coins each turn instead of +2.'),
    ('Prepared', 'Start with your coins fully regenerated.'),
    ('Resistant', 'Permanently increase defenses of your cards by 1.'),
    ('Dodgy', 'Gain a 50% chance to avoid direct hit by your opponet.'),
    ('Spacious', 'Gives you ability to have 1 more card on the table than usual.'),
    ('Big handed', 'Gives you ability to have 1 more card in the hand than usual.'),
    ('Beefy', 'Increase your life by 50%.'),
    ('Tactical', 'Gives you ability to attack immidiately after playing a card.'),
    ('Spiky', 'Hitting your cards causes them to deal 50% of recived damage back, assuming they live after impact.'),
    ('Open-minded', 'You see your opponet cards'),
    ('Greedy', 'Allows you to draw cards until your hand is full, not just 1 at a time')
ON DUPLICATE KEY UPDATE
    description = VALUES(description);

INSERT INTO active_abilities (name, description, turn_cooldown, cost, target_type)
VALUES
    ('Healer', 'Heal one of your cards to full hp.', 1, 2, 'YOUR_CARD'),
    ('Cleric', 'Heal all of your cards by 1 hp.', 0, 1, 'NONE'),
    ('Alchemist', "Heal yourself by 50% of your max hp. Can't exceed your max hp.", 3, 4, 'NONE'),
    ('Brute', 'All of your played cards can attack ignoring shields for this turn.', 2, 5, 'NONE'),
    ('Barbarian', 'All of your played cards have increase in attack by 50%.', 2, 5, 'NONE'), -- WORKING
    ('Banshee', "Break the spirit of one of the opponent's cards and leave it with only 1 attack power.", 2, 3, 'ENEMY_CARD'),
    ('Berserker', "Selected card can attack 2 times this turn.", 1, 3, 'YOUR_CARD'),
    ('Merchant', "Get a 50% discount for all of your cards in hand.", 3, 3, 'NONE'), -- WORKING
    ('Assassin', "Gain ability to attack your opponent directly with this card for one turn.", 3, 5, 'YOUR_CARD'), -- WORKING
    ('Illusionist', 'Swap the current Attack and HP of any target card.', 1, 2, 'ANY_CARD'), -- WORKING
    ('Cryomancer', 'Freeze an enemy card in ice. It cannot attack next turn.', 2, 3, 'ENEMY_CARD'),
    ('Cultist', 'Destroy one of your own active cards to deal its remaining HP as direct damage to the opponent.', 3, 4, 'YOUR_CARD'),
    ('Windmage', 'Return an enemy card from the board back into their hand.', 3, 4, 'ENEMY_CARD')
ON DUPLICATE KEY UPDATE
    description = VALUES(description),
    turn_cooldown = VALUES(turn_cooldown),
    cost = VALUES(cost),
    target_type = VALUES(target_type);
