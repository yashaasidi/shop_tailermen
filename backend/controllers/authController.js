const User = require('../models/User');
const generateToken = require('../utils/generateToken');

// @desc    Auth user & get token
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res) => {
    const { username, password } = req.body;
    console.log(`[AUTH] Login attempt for: ${username}`);

    try {
        const user = await User.findOne({ username });

        if (user) {
            console.log(`[AUTH] User found: ${user.username}`);
            if (await user.matchPassword(password)) {
                console.log(`[AUTH] Password match for: ${username}`);
                res.json({
                    _id: user._id,
                    username: user.username,
                    role: user.role,
                    token: generateToken(user._id),
                });
                return;
            } else {
                console.log(`[AUTH] Password mismatch for: ${username}`);
            }
        } else {
            console.log(`[AUTH] User not found: ${username}`);
        }

        res.status(401).json({ message: 'Invalid username or password' });
    } catch (error) {
        console.error(`[AUTH] Error: ${error.message}`);
        res.status(500).json({ message: 'Server error during login' });
    }
};

module.exports = { loginUser };
