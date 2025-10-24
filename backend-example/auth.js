// Example backend implementation for SIWE authentication
// This would typically be in your Express.js or Next.js API routes

const { SiweMessage } = require('siwe');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

// POST /api/auth/login
async function loginHandler(req, res) {
  try {
    const { message, signature } = req.body;
    
    // Create SIWE message object
    const siweMessage = new SiweMessage(message);
    
    // Verify the signature
    const fields = await siweMessage.verify({ signature });
    
    if (fields.success) {
      // Create JWT token
      const token = jwt.sign(
        { 
          address: siweMessage.address,
          chainId: siweMessage.chainId,
          iat: Math.floor(Date.now() / 1000)
        },
        JWT_SECRET,
        { expiresIn: '7d' }
      );
      
      // Store user in database if needed
      // await User.findOneAndUpdate(
      //   { address: siweMessage.address },
      //   { 
      //     address: siweMessage.address,
      //     lastLogin: new Date(),
      //     chainId: siweMessage.chainId
      //   },
      //   { upsert: true }
      // );
      
      res.json({ token });
    } else {
      res.status(401).json({ error: 'Invalid signature' });
    }
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Authentication failed' });
  }
}

// GET /api/users/me
async function meHandler(req, res) {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ error: 'No token provided' });
    }
    
    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Get user from database
    // const user = await User.findOne({ address: decoded.address });
    
    // For this example, just return the decoded token data
    res.json({
      address: decoded.address,
      chainId: decoded.chainId,
      // ...user data from database
    });
  } catch (error) {
    console.error('Me endpoint error:', error);
    res.status(401).json({ error: 'Invalid token' });
  }
}

module.exports = {
  loginHandler,
  meHandler
}; 