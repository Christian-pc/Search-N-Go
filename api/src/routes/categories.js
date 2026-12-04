/**
 * Category routes: list all categories and create a new one.
 * Mounted at /api/categories in index.js.
 */
const express = require('express');
const { validate } = require('class-validator');
const { AppDataSource } = require('../data-source');
const { Category, CategorySchema } = require('../entity/Category');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

// GET /api/categories - every category, sorted by name (used for dropdowns)
router.get('/', async (req, res) => {
    const categories = await AppDataSource.getRepository(CategorySchema).find({
        order: { name: 'ASC' }
    });
    res.json(categories);
});

// POST /api/categories - create a category from { "name": "Dairy" }
router.post('/', authenticate, requireRole('store'), async (req, res) => {
    const newCategory = Object.assign(new Category(), { name: req.body.name });

    // Check the class-validator rules from the entity
    const validationErrors = await validate(newCategory);
    if (validationErrors.length > 0) {
        const messages = validationErrors.flatMap((error) => Object.values(error.constraints));
        return res.status(400).json({ errors: messages });
    }

    try {
        const savedCategory = await AppDataSource.getRepository(CategorySchema).save(newCategory);
        res.status(201).json(savedCategory);
    } catch (error) {
        // The name column is unique, so MySQL rejects duplicates
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ errors: ['That category already exists'] });
        }
        throw error;
    }
});

module.exports = router;