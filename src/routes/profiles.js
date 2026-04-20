const express = require('express');
const repo = require('../repo/profiles');
const { success } = require('../lib/respond');
const { normalizeListQuery, normalizeSearchQuery } = require('../lib/query');
const { parseNaturalLanguage } = require('../services/parser');

function createRouter({ profilesRepo = repo, parseSearch = parseNaturalLanguage } = {}) {
  const router = express.Router();

  router.get('/', async (req, res, next) => {
    try {
      const query = normalizeListQuery(req.query);
      const result = await profilesRepo.list(query);
      return success(res, 200, result);
    } catch (err) {
      return next(err);
    }
  });

  router.get('/search', async (req, res, next) => {
    try {
      const query = normalizeSearchQuery(req.query, parseSearch);
      const result = await profilesRepo.list(query);
      return success(res, 200, result);
    } catch (err) {
      return next(err);
    }
  });

  return router;
}

module.exports = { createRouter };

