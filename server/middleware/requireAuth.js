import jwt from 'jsonwebtoken';

export function signAccessToken(user) {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET must be set to a random value of at least 32 characters.');
  }
  return jwt.sign({ email: user.email }, process.env.JWT_SECRET, {
    subject: String(user._id),
    issuer: 'quick-pos',
    audience: 'quick-pos-client',
    expiresIn: '12h',
    algorithm: 'HS256'
  });
}

export function requireAuth(req, res, next) {
  const authorization = req.get('authorization') || '';
  const [scheme, token] = authorization.split(' ');
  if (scheme !== 'Bearer' || !token) return res.status(401).json({ error: 'Sign in to continue.' });
  try {
    const claims = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ['HS256'], issuer: 'quick-pos', audience: 'quick-pos-client'
    });
    req.userId = claims.sub;
    req.userEmail = claims.email;
    next();
  } catch {
    return res.status(401).json({ error: 'Your session has expired. Sign in again.' });
  }
}
