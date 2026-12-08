/**
 * Auth middleware: checks the login token sent with a request.
 * Use authenticate first, then requireRole when a route is limited to one account type.
 */
const jwt = require('jsonwebtoken');

/**
 * Requires an "Authorization: Bearer <token>" header with a valid token.
 * On success the token's contents (id, firstName, role) are available as req.user.
 */
function authenticate(req, res, next) {
    const authorizationHeader = req.headers.authorization || '';
    const [scheme, token] = authorizationHeader.split(' ');

    if (scheme !== 'Bearer' || !token) {
        return res.status(401).json({ error: 'You need to log in to do that' });
    }

    try {
        req.user = jwt.verify(token, process.env.JWT_SECRET);
        next();
    } catch {
        res.status(401).json({ error: 'Your login is invalid or has expired' });
    }
}

/** Only lets one account type through, such as requireRole('store'). Run after authenticate. */
function requireRole(role) {
    return (req, res, next) => {
        if (req.user.role !== role) {
            return res.status(403).json({ error: 'Your account does not have permission to do that' });
        }
        next();
    };
}

module.exports = { authenticate, requireRole };