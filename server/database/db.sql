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

INSERT INTO cards (name, description, picture_path, hp, atk, def, cost)
VALUES
    ('Ant-Man', 'Cheap utility fighter.', 'ant-man.png', 3, 2, 1, 1),
    ('Black Widow', 'Fast assassin with burst damage.', 'black-widow.png', 3, 4, 1, 3),
    ('Captain America', 'Frontline leader with solid defense.', 'captain-america.png', 7, 4, 3, 5),
    ('Groot', 'Heavy protector with high survivability.', 'groot.png', 9, 4, 4, 4),
    ('Iron Man', 'High tech finisher with strong attack.', 'iron-man.png', 6, 7, 2, 6),
    ('Loki', 'Tricky attacker with balanced stats.', 'loki.png', 5, 4, 2, 4),
    ('Nick Fury', 'Tactical commander with stable body.', 'nink-fury.png', 6, 3, 3, 5),
    ('Rocket', 'Low cost glass cannon.', 'rocket.png', 2, 4, 1, 2),
    ('Spider-Man 2099', 'Aggressive midgame striker.', 'spider-man-2099.png', 5, 5, 2, 4),
    ('Spider-Man Casual', 'Reliable early game unit.', 'spider-man-casual.png', 4, 2, 2, 2),
    ('Spider-Man Noir', 'Defensive control style fighter.', 'spider-man-noir.png', 5, 3, 2, 3),
    ('Vision', 'Premium all-round late game card.', 'vision.png', 7, 6, 3, 5)
ON DUPLICATE KEY UPDATE
    description = VALUES(description),
    picture_path = VALUES(picture_path),
    hp = VALUES(hp),
    atk = VALUES(atk),
    def = VALUES(def),
    cost = VALUES(cost);
