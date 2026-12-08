/**
 * Auth routes: register a customer account and log in.
 * Mounted at /api/auth in index.js.
 */
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { validate } = require('class-validator');
const { AppDataSource } = require('../data-source');
const { User, UserSchema } = require('../entity/User');

const MIN_PASSWORD_LENGTH = 8;
const PASSWORD_HASH_ROUNDS = 10;
const TOKEN_LIFETIME = '8h';

// Stop at startup, with a clear message, if the signing secret is missing from api/.env
if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is missing from api/.env');
}

const router = express.Router();

/** Trims text values and leaves anything else untouched, so validation can reject it. */
function cleanText(value) {
    return typeof value === 'string' ? value.trim() : value;
}

/** Emails are stored trimmed and lowercase so Sam@x.com and sam@x.com are the same account. */
function cleanEmail(email) {
    return typeof email === 'string' ? email.trim().toLowerCase() : email;
}

/** The user fields that are safe to send to the client (never the password hash). */
function toPublicUser(user) {
    return {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role
    };
}

// POST /api/auth/register - create a customer account
router.post('/register', async (req, res) => {
    const { firstName, lastName, email, password } = req.body;

    // The role is always customer. Store accounts are created directly in the database.
    const newUser = Object.assign(new User(), {
        firstName: cleanText(firstName),
        lastName: cleanText(lastName),
        email: cleanEmail(email),
        role: 'customer'
    });

    // Check the class-validator rules from the entity, then the password rule
    const validationErrors = await validate(newUser);
    const errors = validationErrors.flatMap((error) => Object.values(error.constraints));
    if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
        errors.push(`Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
    }
    if (errors.length > 0) {
        return res.status(400).json({ errors });
    }

    // Only the hash is stored, never the password itself
    newUser.passwordHash = await bcrypt.hash(password, PASSWORD_HASH_ROUNDS);

    try {
        const savedUser = await AppDataSource.getRepository(UserSchema).save(newUser);
        res.status(201).json(toPublicUser(savedUser));
    } catch (error) {
        // The email column is unique, so MySQL rejects duplicates
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ errors: ['An account with that email already exists'] });
        }
        throw error;
    }
});

// POST /api/auth/login - check the email and password, then return a token
router.post('/login', async (req, res) => {
    const email = cleanEmail(req.body.email);
    const { password } = req.body;

    if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
        return res.status(400).json({ errors: ['Email and password are required'] });
    }

    const user = await AppDataSource.getRepository(UserSchema).findOneBy({ email });
    const passwordMatches = user ? await bcrypt.compare(password, user.passwordHash) : false;

    // Same message for an unknown email and a wrong password, so neither is revealed
    if (!passwordMatches) {
        return res.status(401).json({ error: 'Email or password is incorrect' });
    }

    const token = jwt.sign(
        { id: user.id, firstName: user.firstName, role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: TOKEN_LIFETIME }
    );
    res.json({ token, user: toPublicUser(user) });
});

module.exports = router;