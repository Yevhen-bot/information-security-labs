const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const KEYS_DIR = path.join(__dirname, "keys");
const KEY_SIZE = 2048;

function ensureKeysDir() {
  if (!fs.existsSync(KEYS_DIR)) {
    fs.mkdirSync(KEYS_DIR, { recursive: true });
  }
}

function generateKeyPair() {
  return new Promise((resolve, reject) => {
    crypto.generateKeyPair(
      "dsa",
      {
        modulusLength: KEY_SIZE,
        divisorLength: 256,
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
      }
    );
  });
}

function saveKeys(publicKey, privateKey) {
  ensureKeysDir();
  fs.writeFileSync(path.join(KEYS_DIR, "public.pem"), publicKey);
  fs.writeFileSync(path.join(KEYS_DIR, "private.pem"), privateKey);
}

function loadKeys() {
  ensureKeysDir();
  const publicKeyPath = path.join(KEYS_DIR, "public.pem");
  const privateKeyPath = path.join(KEYS_DIR, "private.pem");

  if (!fs.existsSync(publicKeyPath) || !fs.existsSync(privateKeyPath)) {
    return null;
  }

  return {
    publicKey: fs.readFileSync(publicKeyPath, "utf8"),
    privateKey: fs.readFileSync(privateKeyPath, "utf8"),
  };
}

function signData(dataBuffer, privateKey) {
  return new Promise((resolve, reject) => {
    try {
      const sign = crypto.createSign("SHA256");
      sign.update(dataBuffer);
      const signature = sign.sign(privateKey);

      const hexSignature = signature.toString("hex");
      resolve(hexSignature);
    } catch (err) {
      reject(err);
    }
  });
}

function signString(text, privateKey) {
  return signData(Buffer.from(text, "utf8"), privateKey);
}

function signFile(filePath, privateKey) {
  return new Promise((resolve, reject) => {
    try {
      const fileBuffer = fs.readFileSync(filePath);
      signData(fileBuffer, privateKey)
        .then(resolve)
        .catch(reject);
    } catch (err) {
      reject(err);
    }
  });
}

function verifySignature(dataBuffer, hexSignature, publicKey) {
  return new Promise((resolve, reject) => {
    try {
      const signature = Buffer.from(hexSignature, "hex");

      const verify = crypto.createVerify("SHA256");
      verify.update(dataBuffer);
      const isValid = verify.verify(publicKey, signature);

      resolve(isValid);
    } catch (err) {
      reject(err);
    }
  });
}

function verifyFile(filePath, hexSignature, publicKey) {
  return new Promise((resolve, reject) => {
    try {
      const fileBuffer = fs.readFileSync(filePath);
      verifySignature(fileBuffer, hexSignature, publicKey)
        .then(resolve)
        .catch(reject);
    } catch (err) {
      reject(err);
    }
  });
}

module.exports = {
  generateKeyPair,
  saveKeys,
  loadKeys,
  signData,
  signString,
  signFile,
  verifySignature,
  verifyFile,
};
