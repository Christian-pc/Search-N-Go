/**
 * Product routes: list or search, view one, create, update, and delete.
 * Mounted at /api/products in index.js.
 */
const express = require('express');
const { validate } = require('class-validator');
const { Like } = require('typeorm');
const { AppDataSource } = require('../data-source');
const { CategorySchema } = require('../entity/Category');
const { Product, ProductSchema } = require('../entity/Product');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

// Reject any :id in the URL that is not a whole number, before a route runs
router.param('id', (req, res, next, id) => {
    if (!Number.isInteger(Number(id))) {
        return res.status(400).json({ errors: ['Product id must be a whole number'] });
    }
    next();
});

/**
 * Cleans the image link from a request body. A missing or blank link means "no image" (null),
 * and anything that isn't text is passed along so the validation rules can reject it.
 */
function cleanImageUrl(imageUrl) {
    if (imageUrl === undefined || imageUrl === null) return null;
    if (typeof imageUrl !== 'string') return imageUrl;
    return imageUrl.trim() || null;
}

/**
 * Builds a Product from a request body and checks it.
 * Returns { product } when valid, or { errors } with a list of messages.
 */
async function buildProductFromBody(body) {
    const { productCode, name, brandName, description, imageUrl, price, quantityAvailable, categoryId } = body;

    // The product must belong to a category that exists
    const category = Number.isInteger(Number(categoryId))
        ? await AppDataSource.getRepository(CategorySchema).findOneBy({ id: Number(categoryId) })
        : null;
    if (!category) {
        return { errors: ['categoryId does not match an existing category'] };
    }

    const product = Object.assign(new Product(), {
        productCode,
        name,
        brandName,
        description,
        imageUrl: cleanImageUrl(imageUrl),
        price,
        quantityAvailable: quantityAvailable ?? 0,
        category
    });

    // Check the class-validator rules from the entity
    const validationErrors = await validate(product);
    if (validationErrors.length > 0) {
        return { errors: validationErrors.flatMap((error) => Object.values(error.constraints)) };
    }
    return { product };
}

/**
 * Saves a product and sends it back with the given status code.
 * The productCode column is unique, so MySQL rejects duplicates (409).
 */
async function saveAndRespond(product, res, statusCode) {
    try {
        const savedProduct = await AppDataSource.getRepository(ProductSchema).save(product);
        res.status(statusCode).json(savedProduct);
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ errors: ['That product code is already used'] });
        }
        throw error;
    }
}

// GET /api/products?q=milk - all products, or search by name or exact product code
router.get('/', async (req, res) => {
    const searchTerm = String(req.query.q || '').trim();

    const products = await AppDataSource.getRepository(ProductSchema).find({
        // An array means OR: the name contains the term, or the code matches exactly
        where: searchTerm ? [{ name: Like(`%${searchTerm}%`) }, { productCode: searchTerm }] : {},
        relations: { category: true },
        order: { name: 'ASC' }
    });
    res.json(products);
});

// GET /api/products/:id - one product with its category
router.get('/:id', async (req, res) => {
    const product = await AppDataSource.getRepository(ProductSchema).findOne({
        where: { id: Number(req.params.id) },
        relations: { category: true }
    });
    if (!product) {
        return res.status(404).json({ error: 'Product not found' });
    }
    res.json(product);
});

// POST /api/products - create a product
router.post('/', authenticate, requireRole('store'), async (req, res) => {
    const { product, errors } = await buildProductFromBody(req.body);
    if (errors) {
        return res.status(400).json({ errors });
    }
    await saveAndRespond(product, res, 201);
});

// PUT /api/products/:id - replace a product's details (send every field, like POST)
router.put('/:id', authenticate, requireRole('store'), async (req, res) => {
    const productId = Number(req.params.id);

    const existingProduct = await AppDataSource.getRepository(ProductSchema).findOneBy({ id: productId });
    if (!existingProduct) {
        return res.status(404).json({ error: 'Product not found' });
    }

    const { product, errors } = await buildProductFromBody(req.body);
    if (errors) {
        return res.status(400).json({ errors });
    }

    // Keeping the same id makes save() update the row instead of inserting a new one
    product.id = productId;
    await saveAndRespond(product, res, 200);
});

// DELETE /api/products/:id - remove a product
router.delete('/:id', authenticate, requireRole('store'), async (req, res) => {
    const result = await AppDataSource.getRepository(ProductSchema).delete({ id: Number(req.params.id) });
    if (result.affected === 0) {
        return res.status(404).json({ error: 'Product not found' });
    }
    // 204 means success with no response body
    res.status(204).send();
});

module.exports = router;