/**
 * Review routes: list a product's reviews, and let logged-in customers add, edit,
 * and delete their own. Store accounts can also delete any review.
 * Mounted at /api/reviews in index.js.
 */
const express = require('express');
const { validate } = require('class-validator');
const { AppDataSource } = require('../data-source');
const { ProductSchema } = require('../entity/Product');
const { Review, ReviewSchema } = require('../entity/Review');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

// Reject any :id in the URL that is not a whole number, before a route runs
router.param('id', (req, res, next, id) => {
    if (!Number.isInteger(Number(id))) {
        return res.status(400).json({ errors: ['Review id must be a whole number'] });
    }
    next();
});

/** The repository is fetched inside handlers because the database connects after this file loads. */
function reviewRepository() {
    return AppDataSource.getRepository(ReviewSchema);
}

/** One review with its author and product loaded, or null if there is no such review. */
function findReviewWithRelations(reviewId) {
    return reviewRepository().findOne({
        where: { id: reviewId },
        relations: { user: true, product: true }
    });
}

/** Builds a Review from just the rating and text in a request body, and checks it. */
async function validateReviewFields(body) {
    const fields = Object.assign(new Review(), {
        rating: body.rating,
        reviewText: body.reviewText
    });
    const validationErrors = await validate(fields);
    const errors = validationErrors.flatMap((error) => Object.values(error.constraints));
    return { fields, errors };
}

/** The review fields that are safe to send to the client (no email or password hash). */
function toPublicReview(review) {
    return {
        id: review.id,
        rating: review.rating,
        reviewText: review.reviewText,
        createdAt: review.createdAt,
        productId: review.product.id,
        user: { id: review.user.id, firstName: review.user.firstName }
    };
}

// GET /api/reviews?productId=1 - every review for one product, newest first
router.get('/', async (req, res) => {
    const productId = Number(req.query.productId);
    if (!Number.isInteger(productId) || productId <= 0) {
        return res.status(400).json({ errors: ['productId is required and must be a whole number'] });
    }

    const reviews = await reviewRepository().find({
        where: { product: { id: productId } },
        // Only the author's id and first name are selected, so no email or hash is loaded
        select: { id: true, rating: true, reviewText: true, createdAt: true, user: { id: true, firstName: true } },
        relations: { user: true },
        order: { createdAt: 'DESC' }
    });
    res.json(reviews);
});

// POST /api/reviews - a customer reviews a product: { productId, rating, reviewText }
router.post('/', authenticate, requireRole('customer'), async (req, res) => {
    // The review must be for a product that exists
    const productId = Number(req.body.productId);
    const product = Number.isInteger(productId)
        ? await AppDataSource.getRepository(ProductSchema).findOneBy({ id: productId })
        : null;
    if (!product) {
        return res.status(400).json({ errors: ['productId does not match an existing product'] });
    }

    const { fields, errors } = await validateReviewFields(req.body);
    if (errors.length > 0) {
        return res.status(400).json({ errors });
    }

    // One review per customer per product
    const alreadyReviewed = await reviewRepository().existsBy({
        product: { id: product.id },
        user: { id: req.user.id }
    });
    if (alreadyReviewed) {
        return res.status(409).json({ errors: ['You have already reviewed this product'] });
    }

    fields.product = product;
    fields.user = { id: req.user.id, firstName: req.user.firstName };
    const savedReview = await reviewRepository().save(fields);
    res.status(201).json(toPublicReview(savedReview));
});

// PUT /api/reviews/:id - the author changes their own rating and text
router.put('/:id', authenticate, async (req, res) => {
    const review = await findReviewWithRelations(Number(req.params.id));
    if (!review) {
        return res.status(404).json({ error: 'Review not found' });
    }
    if (review.user.id !== req.user.id) {
        return res.status(403).json({ error: 'You can only edit your own reviews' });
    }

    const { fields, errors } = await validateReviewFields(req.body);
    if (errors.length > 0) {
        return res.status(400).json({ errors });
    }

    review.rating = fields.rating;
    review.reviewText = fields.reviewText ?? null;
    const savedReview = await reviewRepository().save(review);
    res.json(toPublicReview(savedReview));
});

// DELETE /api/reviews/:id - the author, or any store account, removes a review
router.delete('/:id', authenticate, async (req, res) => {
    const review = await findReviewWithRelations(Number(req.params.id));
    if (!review) {
        return res.status(404).json({ error: 'Review not found' });
    }

    const isAuthor = review.user.id === req.user.id;
    if (!isAuthor && req.user.role !== 'store') {
        return res.status(403).json({ error: 'You can only delete your own reviews' });
    }

    await reviewRepository().delete({ id: review.id });
    // 204 means success with no response body
    res.status(204).send();
});

module.exports = router;