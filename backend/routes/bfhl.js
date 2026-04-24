const express = require('express');

const { appConfig } = require('../config');
const { generateBFHLResponse } = require('../utils/bfhlProcessor');

const router = express.Router();

router.post('/', (request, response, next) => {
  try {
    const { data } = request.body || {};

    if (!Array.isArray(data)) {
      return response.status(400).json({
        error: 'Request body must include a "data" array.'
      });
    }

    const payload = generateBFHLResponse(data, {
      fullName: appConfig.fullName,
      dob: appConfig.dob,
      email: appConfig.email,
      rollNumber: appConfig.rollNumber
    });

    return response.status(200).json(payload);
  } catch (error) {
    return next(error);
  }
});

module.exports = router;

