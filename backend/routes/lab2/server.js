const express = require("express");
const router = express.Router();
const MD5 = require("./md5");

router.post("/hash", async (req, res) => {
  try {
    const { text } = req.body;

    if (!text && text !== "") {
      return res.status(400).json({ error: "Text is required" });
    }

    const md5 = new MD5();
    const hash = md5.hashString(text);

    res.json({
      message: "Hash calculated successfully",
      hash: hash,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
