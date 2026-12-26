import jwt from 'jsonwebtoken';

export const generateToken = (userId, role, tokenVersion = 0, sid) => {
  return jwt.sign(
    { userId, role, tokenVersion, ...(sid ? { sid } : {}) },
    process.env.JWT_SECRET,
    { expiresIn: sid ? '15m' : process.env.JWT_EXPIRES_IN || '7d' }
  );
};

export const verifyToken = (token) => {
  return jwt.verify(token, process.env.JWT_SECRET);
};
