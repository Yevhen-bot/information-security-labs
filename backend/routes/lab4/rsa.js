const crypto = require("node:crypto");
const path = require("node:path");
const { saveKeys, loadKeys } = require("../shared/keyUtils");

const KEYS_DIR = path.join(__dirname, "keys");

const KEY_SIZE = 2048;
const KEY_BYTES = KEY_SIZE / 8;
const OAEP_HASH = "sha256";
const CHUNK_SIZE = KEY_BYTES - 2 * 32 - 2;
const ENCRYPTED_BLOCK_SIZE = KEY_BYTES;

function generateKeyPair() {
  return new Promise((resolve, reject) => {
    crypto.generateKeyPair(
      "rsa",
      {
        modulusLength: KEY_SIZE,
        publicKeyEncoding: {
          type: "spki",
          format: "pem",
        },
        privateKeyEncoding: {
          type: "pkcs8",
          format: "pem",
        },
      },
      (err, publicKey, privateKey) => {
        if (err) reject(err);
        else resolve({ publicKey, privateKey });
      },
    );
  });
}

function encryptPureRSA(plaintextBuffer, publicKey) {
  const chunks = [];
  let offset = 0;

  while (offset < plaintextBuffer.length) {
    const chunk = plaintextBuffer.subarray(offset, offset + CHUNK_SIZE);
    const encryptedChunk = crypto.publicEncrypt(
      {
        key: publicKey,
        padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
        oaepHash: OAEP_HASH,
      },
      chunk,
    );
    chunks.push(encryptedChunk);
    offset += CHUNK_SIZE;
  }

  return Buffer.concat(chunks);
}

function decryptPureRSA(encryptedBuffer, privateKey) {
  const chunks = [];
  let offset = 0;

  while (offset < encryptedBuffer.length) {
    const block = encryptedBuffer.subarray(
      offset,
      offset + ENCRYPTED_BLOCK_SIZE,
    );
    const decryptedChunk = crypto.privateDecrypt(
      {
        key: privateKey,
        padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
        oaepHash: OAEP_HASH,
      },
      block,
    );
    chunks.push(decryptedChunk);
    offset += ENCRYPTED_BLOCK_SIZE;
  }

  return Buffer.concat(chunks);
}

function encryptChunked(plaintext, publicKey) {
  const encrypted = encryptPureRSA(plaintext, publicKey);
  return {
    encryptedData: encrypted.toString("base64"),
    chunkSize: CHUNK_SIZE,
    totalChunks: Math.ceil(plaintext.length / CHUNK_SIZE),
  };
}

function decryptChunked(encryptedPayload, privateKey) {
  const { encryptedData } = encryptedPayload;
  const encryptedBuffer = Buffer.from(encryptedData, "base64");
  return decryptPureRSA(encryptedBuffer, privateKey);
}

module.exports = {
  generateKeyPair,
  saveKeys: (publicKey, privateKey) =>
    saveKeys(KEYS_DIR, publicKey, privateKey),
  loadKeys: () => loadKeys(KEYS_DIR),
  encryptChunked,
  decryptChunked,
};
