/**
 * Product routes: list or search, view one, create, update, and delete.
 * Mounted at /api/products in index.js.
 *
 * Create and update accept either JSON or a multipart form. A form can include a
 * picture file in a field named "image"; it is saved and used as the product's imageUrl.
 */
const express = require('express');
const { validate } = require('class-validator');
const { Like } = require('typeorm');
const { AppDataSource } = require('../data-source');
const { CategorySchema } = require('../entity/Category');
const { Product, ProductSchema } = require('../entity/Product');
const { authenticate, requireRole } = require('../middleware/auth');
const { uploadProductImage, uploadedImagePath, deleteUploadedImage } = require('../middleware/upload');

const router = express.Router();

// Reject any :id in the URL that is not a whole number, before a route runs
router.param('id', (req, res, next, id) => {
    if (!Number.isInteger(Number(id))) {
        return res.status(400).json({ errors: ['Product id must be a whole number'] });
    }
    next();
});

/**
 * Cleans an optional text field from a request body. Missing or blank means null,
 * and anything that isn't text is passed along so the validation rules can reject it.
 */
function cleanOptionalText(value) {
    if (value === undefined || value === null) return null;
    if (typeof value !== 'string') return value;
    return value.trim() || null;
}

/**
 * Multipart forms send every field as text, so "4.99" is turned into 4.99.
 * Blank or non-numeric text is passed along unchanged so the validation rules reject it.
 */
function toNumber(value) {
    if (typeof value !== 'string' || value.trim() === '') return value;
    const number = Number(value);
    return Number.isNaN(number) ? value : number;
}

/**
 * Builds a Product from a request body and checks it.
 * An uploaded picture's path, when given, replaces any imageUrl in the body.
 * Returns { product } when valid, or { errors } with a list of messages.
 */
async function buildProductFromBody(body, uploadedImage) {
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
        description: cleanOptionalText(description),
        imageUrl: uploadedImage ?? cleanOptionalText(imageUrl),
        price: toNumber(price),
        quantityAvailable: toNumber(quantityAvailable ?? 0),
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
 * If the save fails, a picture uploaded with this request is deleted so no unused file is left.
 * Returns true when the product was saved.
 */
async function saveAndRespond(product, res, statusCode, uploadedImage) {
    try {
        const savedProduct = await AppDataSource.getRepository(ProductSchema).save(product);
        res.status(statusCode).json(savedProduct);
        return true;
    } catch (error) {
        await deleteUploadedImage(uploadedImage);
        if (error.code === 'ER_DUP_ENTRY') {
            res.status(409).json({ errors: ['That product code is already used'] });
            return false;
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

// POST /api/products - create a product (JSON, or a form with an optional "image" file)
// The upload runs after the login checks, so nobody else can put files on the server.
router.post('/', authenticate, requireRole('store'), uploadProductImage, async (req, res) => {
    const newImage = uploadedImagePath(req.file);

    const { product, errors } = await buildProductFromBody(req.body, newImage);
    if (errors) {
        await deleteUploadedImage(newImage);
        return res.status(400).json({ errors });
    }
    await saveAndRespond(product, res, 201, newImage);
});

// PUT /api/products/:id - replace a product's details (send every field, like POST).
// To keep the current picture, send its imageUrl back. A new "image" file replaces it,
// and a blank imageUrl with no file removes it.
router.put('/:id', authenticate, requireRole('store'), uploadProductImage, async (req, res) => {
    const productId = Number(req.params.id);
    const newImage = uploadedImagePath(req.file);

    const existingProduct = await AppDataSource.getRepository(ProductSchema).findOneBy({ id: productId });
    if (!existingProduct) {
        await deleteUploadedImage(newImage);
        return res.status(404).json({ error: 'Product not found' });
    }

    const { product, errors } = await buildProductFromBody(req.body, newImage);
    if (errors) {
        await deleteUploadedImage(newImage);
        return res.status(400).json({ errors });
    }

    // Keeping the same id makes save() update the row instead of inserting a new one
    product.id = productId;
    const saved = await saveAndRespond(product, res, 200, newImage);

    // The old picture is only deleted once the new details are safely saved
    if (saved && existingProduct.imageUrl !== product.imageUrl) {
        await deleteUploadedImage(existingProduct.imageUrl);
    }
});

// PUT /api/products/:id/image - replace only the picture, from a form with an "image" file.
// Every other field stays as it is, so nothing else needs to be sent.
router.put('/:id/image', authenticate, requireRole('store'), uploadProductImage, async (req, res) => {
    const newImage = uploadedImagePath(req.file);
    if (!newImage) {
        return res.status(400).json({ errors: ['Choose a picture to upload in a form field named "image"'] });
    }

    const productRepository = AppDataSource.getRepository(ProductSchema);
    const product = await productRepository.findOne({
        where: { id: Number(req.params.id) },
        relations: { category: true }
    });
    if (!product) {
        await deleteUploadedImage(newImage);
        return res.status(404).json({ error: 'Product not found' });
    }

    // update() changes just this one column. The path was built by the server, so it needs no validation.
    const oldImage = product.imageUrl;
    try {
        await productRepository.update({ id: product.id }, { imageUrl: newImage });
    } catch (error) {
        await deleteUploadedImage(newImage);
        throw error;
    }

    // The old picture is only deleted once the new one is saved (outside links are left alone)
    await deleteUploadedImage(oldImage);

    product.imageUrl = newImage;
    res.json(product);
});

// DELETE /api/products/:id - remove a product and its uploaded picture
router.delete('/:id', authenticate, requireRole('store'), async (req, res) => {
    const productRepository = AppDataSource.getRepository(ProductSchema);

    // Found first so the picture's file name is known after the row is gone
    const product = await productRepository.findOneBy({ id: Number(req.params.id) });
    if (!product) {
        return res.status(404).json({ error: 'Product not found' });
    }

    await productRepository.delete({ id: product.id });
    await deleteUploadedImage(product.imageUrl);
    // 204 means success with no response body
    res.status(204).send();
});

module.exports = router;