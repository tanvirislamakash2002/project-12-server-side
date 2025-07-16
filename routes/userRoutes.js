const express = require('express');
const router = express.Router();

// Import controllers
const {
  getAllUsers,
  getUserByEmail,
  getUserRole,
  updateUserRole,
  deleteUser,
} = require('../controllers/userController');

// Import middlewares
const verifyFBToken = require('../middlewares/verifyFBToken');
const verifyAdmin = require('../middlewares/verifyAdmin');

// GET all users (admin only)
router.get('/users', verifyFBToken, verifyAdmin, getAllUsers);

// ✅ GET user by email 👇 (add this!)
router.get('/users/:email', getUserByEmail);

// GET user role by email
router.get('/users/:email/role', getUserRole);

// PATCH: update user role (admin only)
router.patch('/users/:id/role', verifyFBToken, verifyAdmin, updateUserRole);

// DELETE: delete user (admin only)
router.delete('/users/:id', verifyFBToken, verifyAdmin, deleteUser);

module.exports = router;
