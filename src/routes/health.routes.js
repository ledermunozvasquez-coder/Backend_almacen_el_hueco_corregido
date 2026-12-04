const express = require('express');
const { consultarSalud } = require('../controllers/health.controller');

const router = express.Router();

router.get('/health', consultarSalud);

module.exports = router;
