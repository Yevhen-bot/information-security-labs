const express = require("express");
const router = express.Router();
const {
  generateKeyPair,
  saveKeys,
  loadKeys,
  encryptChunked,
  decryptChunked,
} = require("./rsa");
const {
  encryptBuffer: encryptRC5,
  decryptBuffer: decryptRC5,
} = require("../lab3/rc5");

router.post("/keys/generate", async (req, res) => {
  try {
    const { publicKey, privateKey } = await generateKeyPair();
    saveKeys(publicKey, privateKey);

    res.setHeader("Content-Type", "application/json");
    res.setHeader("Content-Disposition", "attachment; filename=keys.json");
    res.json({
      message: "Keys generated and saved to server",
      publicKey,
      privateKey,
    });
  } catch (error) {
    console.error("Keys generate error:", error);
    res.status(500).json({ error: error.message });
  }
});

router.post("/keys/upload", async (req, res) => {
  try {
    const { publicKey, privateKey } = req.body;

    if (!publicKey || !privateKey) {
      return res
        .status(400)
        .json({ error: "Both public and private keys required" });
    }

    saveKeys(publicKey, privateKey);
    res.json({ message: "Keys uploaded and saved to server" });
  } catch (error) {
    console.error("Keys upload error:", error);
    res.status(500).json({ error: error.message });
  }
});

function getKeys(publicKeyStr, privateKeyStr) {
  if (publicKeyStr && privateKeyStr) {
    return { publicKey: publicKeyStr, privateKey: privateKeyStr };
  }
  const serverKeys = loadKeys();
  if (!serverKeys) {
    return null;
  }
  return serverKeys;
}

router.post("/encrypt", async (req, res) => {
  try {
    const { file: fileBase64, publicKey } = req.body;

    if (!fileBase64) {
      return res.status(400).json({ error: "Файл не завантажено" });
    }

    const keys = getKeys(publicKey, req.body.privateKey);
    if (!keys) {
      return res
        .status(400)
        .json({ error: "Keys not available. Generate or upload keys first." });
    }

    const fileBuffer = Buffer.from(fileBase64, "base64");
    const result = encryptChunked(fileBuffer, keys.publicKey);

    res.json(result);
  } catch (error) {
    console.error("Encrypt error:", error);
    res.status(500).json({ error: error.message });
  }
});

router.post("/decrypt", async (req, res) => {
  try {
    const { encryptedData, benchmark, privateKey } = req.body;
    const doBenchmark = benchmark === true || benchmark === "true";

    if (!encryptedData) {
      return res.status(400).json({ error: "Invalid encrypted payload" });
    }

    const keys = getKeys(req.body.publicKey, privateKey);
    if (!keys) {
      return res
        .status(400)
        .json({ error: "Keys not available. Generate or upload keys first." });
    }

    const payload = { encryptedData };

    let decryptTime = 0;
    let decrypted;

    if (doBenchmark) {
      const start = performance.now();
      decrypted = decryptChunked(payload, keys.privateKey);
      decryptTime = performance.now() - start;
    } else {
      decrypted = decryptChunked(payload, keys.privateKey);
    }

    const result = {
      file: decrypted.toString("base64"),
    };

    if (doBenchmark) {
      result.benchmark = { decryptTime: String(decryptTime.toFixed(2)) };
    }

    res.json(result);
  } catch (error) {
    console.error("Decrypt error:", error);
    res.status(500).json({ error: error.message });
  }
});

router.post("/compare", async (req, res) => {
  try {
    const { file: fileBase64, password, publicKey, privateKey } = req.body;

    if (!fileBase64) {
      return res.status(400).json({ error: "Файл не завантажено" });
    }

    if (!password) {
      return res.status(400).json({ error: "Пароль RC5 обов'язковий" });
    }

    const keys = getKeys(publicKey, privateKey);
    if (!keys) {
      return res
        .status(400)
        .json({ error: "Keys not available. Generate or upload keys first." });
    }

    const fileBuffer = Buffer.from(fileBase64, "base64");

    const results = {
      fileSize: fileBuffer.length,
    };

    const startRSAEncrypt = performance.now();
    const rsaEncrypted = encryptChunked(fileBuffer, keys.publicKey);
    results.rsaEncryptTime = Number(performance.now() - startRSAEncrypt);

    const startRC5Encrypt = performance.now();
    const rc5Encrypted = await encryptRC5(fileBuffer, password);
    results.rc5EncryptTime = Number(performance.now() - startRC5Encrypt);

    const startRSADecrypt = performance.now();
    const rsaDecrypted = decryptChunked(rsaEncrypted, keys.privateKey);
    results.rsaDecryptTime = Number(performance.now() - startRSADecrypt);

    const startRC5Decrypt = performance.now();
    const rc5Decrypted = await decryptRC5(rc5Encrypted, password);
    results.rc5DecryptTime = Number(performance.now() - startRC5Decrypt);

    res.json({
      results: {
        rsaEncryptTime: results.rsaEncryptTime.toFixed(2),
        rc5EncryptTime: results.rc5EncryptTime.toFixed(2),
        rsaDecryptTime: results.rsaDecryptTime.toFixed(2),
        rc5DecryptTime: results.rc5DecryptTime.toFixed(2),
        fileSize: results.fileSize,
      },
    });
  } catch (error) {
    console.error("Compare error:", error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
