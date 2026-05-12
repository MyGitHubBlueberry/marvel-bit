const path = require('path');
const fs = require('fs');

//files should be apploaded with multer to assets/avatars
module.exports = class AssetManager {
    static assetsDir = path.join(__dirname, '..', 'assets', 'dynamic');
    static avatarDir = path.join(this.assetsDir, 'avatars');
    static cardDir = path.join(this.assetsDir, 'cards');

    static avatarExistsSync(fileName) {
        return fs.existsSync(path.join(this.avatarDir, fileName));
    }

    static cardExistsSync(fileName) {
        return fs.existsSync(path.join(this.cardDir, fileName));
    }

    static async removeAvatar(fileName) {
        return fs.rm(path.join(this.avatarDir, fileName));
    }

    static async removeCard(fileName) {
        return fs.rm(path.join(this.cardDir, fileName));
    }

    static getAvatarPath(fileName) {
        return path.join(this.avatarDir, fileName);
    }

    static getCardPath(fileName) {
        return path.join(this.cardDir, fileName);
    }
}
