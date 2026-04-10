const express = require('express');
const router = express.Router();

// 产品路由
router.get('/', (req, res) => {
  res.json({ message: 'Products endpoint' });
});

router.post('/create', (req, res) => {
  res.json({ message: 'Create product endpoint' });
});

module.exports = router;