const express = require("express");
const router = express.Router();
const fs = require("node:fs");
const path = require("node:path");
const { loadKeys } = require("../shared/keyUtils");
const {
  generateKeyPair,
  saveKeys,
  signString,
  signFile,
  verifyFile,
} = require("./dsa");

router.post("/keys/generate", async (req, res) => {
  try {
    const { publicKey, privateKey } = await generateKeyPair();
    saveKeys(publicKey, privateKey);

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

router.post("/sign/string", async (req, res) => {
  try {
    const { text, privateKey } = req.body;

    if (!text) {
      return res.status(400).json({ error: "Text is required" });
    }

    const keys = getKeys(req.body.publicKey, privateKey);
    if (!keys) {
      return res
        .status(400)
        .json({ error: "Keys not available. Generate or upload keys first." });
    }

    const hexSignature = await signString(text, keys.privateKey);

    res.json({
      signature: hexSignature,
      message: "String signed successfully",
    });
  } catch (error) {
    console.error("Sign string error:", error);
    res.status(500).json({ error: error.message });
  }
});

router.post("/sign/file", async (req, res) => {
  try {
    const { file: fileBase64, privateKey } = req.body;

    if (!fileBase64) {
      return res.status(400).json({ error: "Файл не завантажено" });
    }

    const keys = getKeys(req.body.publicKey, privateKey);
    if (!keys) {
      return res
        .status(400)
        .json({ error: "Keys not available. Generate or upload keys first." });
    }

    const tempDir = path.join(__dirname, "temp");
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }

    const tempFilePath = path.join(tempDir, "tempfile");
    const fileBuffer = Buffer.from(fileBase64, "base64");
    fs.writeFileSync(tempFilePath, fileBuffer);

    const hexSignature = await signFile(tempFilePath, keys.privateKey);

    fs.unlinkSync(tempFilePath);

    res.json({
      signature: hexSignature,
      message: "File signed successfully",
    });
  } catch (error) {
    console.error("Sign file error:", error);
    res.status(500).json({ error: error.message });
  }
});

router.post("/verify", async (req, res) => {
  try {
    const { file: fileBase64, signature, publicKey, privateKey } = req.body;

    if (!fileBase64) {
      return res.status(400).json({ error: "Файл не завантажено" });
    }

    if (!signature) {
      return res.status(400).json({ error: "Signature is required" });
    }

    const keys = getKeys(publicKey, privateKey);
    if (!keys) {
      return res
        .status(400)
        .json({ error: "Keys not available. Generate or upload keys first." });
    }

    const tempDir = path.join(__dirname, "temp");
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }

    const tempFilePath = path.join(tempDir, "verify_tempfile");
    const fileBuffer = Buffer.from(fileBase64, "base64");
    fs.writeFileSync(tempFilePath, fileBuffer);

    const isValid = await verifyFile(tempFilePath, signature, keys.publicKey);

    fs.unlinkSync(tempFilePath);

    res.json({
      valid: isValid,
      message: isValid ? "Signature is VALID" : "Signature is INVALID",
    });
  } catch (error) {
    console.error("Verify error:", error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
