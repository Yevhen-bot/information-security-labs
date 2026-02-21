const express = require('express');
const router = express.Router();

router.post('/generate', (req, res) => {
    try {
        const { amount } = req.body;
        if (!amount || amount <= 0) {
            return res.status(400).json({ error: "Amount must be positive" });
        }

        const { results } = rng.generate(amount);
        res.json({
            message: "Sequence created successfully",
            data: results,
            pi: rng.testPI(results)
        });
    } catch (error) {
        res.status(500).json({ error: error.message })
    }
});

module.exports = router;