const fs = require("node:fs");
const path = require("node:path");

function ensureKeysDir(keysDir) {
  if (!fs.existsSync(keysDir)) {
    fs.mkdirSync(keysDir, { recursive: true });
  }
}

function saveKeys(keysDir, publicKey, privateKey) {
  ensureKeysDir(keysDir);
  fs.writeFileSync(path.join(keysDir, "public.pem"), publicKey);
  fs.writeFileSync(path.join(keysDir, "private.pem"), privateKey);
}

function loadKeys(keysDir) {
  ensureKeysDir(keysDir);
  const publicKeyPath = path.join(keysDir, "public.pem");
  const privateKeyPath = path.join(keysDir, "private.pem");

  if (!fs.existsSync(publicKeyPath) || !fs.existsSync(privateKeyPath)) {
    return null;
  }

  return {
    publicKey: fs.readFileSync(publicKeyPath, "utf8"),
    privateKey: fs.readFileSync(privateKeyPath, "utf8"),
  };
}

module.exports = {
  ensureKeysDir,
  saveKeys,
  loadKeys,
};
