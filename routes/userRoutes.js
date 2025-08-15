// routes/userRoutes.js
const express = require('express');
const router = express.Router();
const UserController = require('../controllers/UserController');

// RESTful routes
router.get('/', UserController.index);         // GET /users
router.get('/:id', UserController.show);       // GET /users/:id
router.post('/', UserController.store);        // POST /users
router.put('/:id', UserController.update);     // PUT /users/:id
router.delete('/:id', UserController.destroy); // DELETE /users/:id

module.exports = router;