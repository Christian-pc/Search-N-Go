/**
 * Review entity: a customer's rating and written opinion of one product.
 * Defines the table columns (TypeORM) and the validation rules (class-validator).
 */
const { EntitySchema } = require('typeorm');
const { IsInt, IsOptional, Max, MaxLength, Min } = require('class-validator');

const MAX_REVIEW_TEXT_LENGTH = 1000;

// Plain class that TypeORM fills with row data and class-validator checks
class Review {}

// Validation rules, attached by calling each decorator as a function
IsInt({ message: 'Rating must be a whole number' })(Review.prototype, 'rating');
Min(1, { message: 'Rating must be at least 1' })(Review.prototype, 'rating');
Max(5, { message: 'Rating must be at most 5' })(Review.prototype, 'rating');

IsOptional()(Review.prototype, 'reviewText');
MaxLength(MAX_REVIEW_TEXT_LENGTH, {
    message: `Review text must be ${MAX_REVIEW_TEXT_LENGTH} characters or fewer`
})(Review.prototype, 'reviewText');

// Table definition
const ReviewSchema = new EntitySchema({
    name: 'Review',
    target: Review,
    columns: {
        id: { type: 'int', primary: true, generated: true },
        rating: { type: 'int' },
        reviewText: { type: 'text', nullable: true },
        createdAt: { type: 'datetime', createDate: true }
    },
    relations: {
        // Many reviews belong to one product (adds a productId column).
        // CASCADE means deleting a product also deletes its reviews.
        product: { type: 'many-to-one', target: 'Product', nullable: false, onDelete: 'CASCADE' },
        // Many reviews belong to one user (adds a userId column)
        user: { type: 'many-to-one', target: 'User', nullable: false, onDelete: 'CASCADE' }
    }
});

module.exports = { Review, ReviewSchema };