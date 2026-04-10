const express = require('express');
const router = express.Router();

// 订单路由
router.get('/', (req, res) => {
  res.json({ message: 'Orders endpoint' });
});

router.post('/create', (req, res) => {
  res.json({ message: 'Create order endpoint' });
});

router.get('/:id', (req, res) => {
  res.json({ message: 'Order details endpoint' });
});

router.post('/webhook', (req, res) => {
  res.json({ message: 'Payment webhook endpoint' });
});

module.exports = router;