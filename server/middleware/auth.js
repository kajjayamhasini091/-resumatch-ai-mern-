import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';

/**
 * Verify Bearer JWT token and attach authenticated user summary to req.user.
 */
export async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Authentication required. Please log in.' });
    }

    const token = header.slice(7).trim();
    const secret = process.env.JWT_SECRET;
    if (!secret) {
      return res.status(500).json({ message: 'Server JWT_SECRET is not configured.' });
    }

    const decoded = jwt.verify(token, secret);
    const user = await User.findById(decoded.userId).select('_id name email');
    if (!user) {
      return res.status(401).json({ message: 'Invalid or expired session.' });
    }

    req.user = user;
    return next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired authentication token.' });
  }
}
