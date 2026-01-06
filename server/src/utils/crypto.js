"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.decrypt = exports.encrypt = void 0;
var crypto_1 = __importDefault(require("crypto"));
var ALGORITHM = 'aes-256-gcm';
var encrypt = function (text, password) {
    var iv = crypto_1.default.randomBytes(12);
    var key = crypto_1.default.scryptSync(password, 'salt', 32);
    var cipher = crypto_1.default.createCipheriv(ALGORITHM, key, iv);
    var encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    var authTag = cipher.getAuthTag().toString('hex');
    return {
        iv: iv.toString('hex'),
        content: encrypted,
        authTag: authTag
    };
};
exports.encrypt = encrypt;
var decrypt = function (encrypted, password) {
    var key = crypto_1.default.scryptSync(password, 'salt', 32);
    var decipher = crypto_1.default.createDecipheriv(ALGORITHM, key, Buffer.from(encrypted.iv, 'hex'));
    decipher.setAuthTag(Buffer.from(encrypted.authTag, 'hex'));
    var decrypted = decipher.update(encrypted.content, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
};
exports.decrypt = decrypt;
