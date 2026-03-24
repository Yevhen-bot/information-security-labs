const express = require("express");
const router = express.Router();
const { encryptBuffer, decryptBuffer } = require("./rc5");

router.post("/cipher", async (req, res) => {
  try {
    console.log("Cipher request received");
    
    const { file: fileBase64, password, filename } = req.body;

    if (!fileBase64) {
      return res.status(400).json({ error: "Файл не завантажено" });
    }

    if (!password) {
      return res.status(400).json({ error: "Пароль обов'язковий" });
    }

    console.log("File size:", fileBase64.length, "bytes");
    console.log("Filename:", filename);

    const fileBuffer = Buffer.from(fileBase64, "base64");
    const encryptedBuffer = await encryptBuffer(fileBuffer, password);

    const resultBase64 = encryptedBuffer.toString("base64");

    res.json({
      file: resultBase64,
      filename: `encrypted_${filename || "file"}.rc5`
    });
  } catch (error) {
    console.error("Cipher error:", error);
    res.status(500).json({ error: error.message });
  }
});

router.post("/decipher", async (req, res) => {
  try {
    const { file: fileBase64, password, filename } = req.body;

    if (!fileBase64) {
      return res.status(400).json({ error: "Файл не завантажено" });
    }

    if (!password) {
      return res.status(400).json({ error: "Пароль обов'язковий" });
    }

    const fileBuffer = Buffer.from(fileBase64, "base64");
    const decryptedBuffer = await decryptBuffer(fileBuffer, password);

    const resultBase64 = decryptedBuffer.toString("base64");

    const originalName = filename ? filename.replace(".rc5", "") : "decrypted";

    res.json({
      file: resultBase64,
      filename: originalName
    });
  } catch (error) {
    console.error("Decipher error:", error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;