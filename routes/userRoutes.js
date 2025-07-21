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
const verifyJWT = require('../middlewares/verifyJWT');
const verifyAdmin = require('../middlewares/verifyAdmin');

// GET all users (admin only)
router.get('/users', verifyJWT, verifyAdmin, getAllUsers);

// GET user by email 
router.get('/users/:email', verifyJWT, getUserByEmail);

// GET user role by email
router.get('/users/:email/role', getUserRole);

// PATCH: update user role (admin only)
router.patch('/users/:id/role', verifyJWT, verifyAdmin, updateUserRole);

// DELETE: delete user (admin only)
router.delete('/users/:id', verifyJWT, verifyAdmin, deleteUser);

module.exports = router;
