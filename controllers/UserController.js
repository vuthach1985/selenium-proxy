// controllers/UserController.js
const UserModel = require('../models/UserModel');

class UserController {
  static async index(req, res) {
    const users = await UserModel.getAll();
    res.json(users);
     res.render('users/list', { users });
  }

  static async show(req, res) {
    const user = await UserModel.getById(req.params.id);
    if (user) res.json(user);
    else res.status(404).json({ message: 'User not found' });
  }

  static async store(req, res) {
    const id = await UserModel.create(req.body);
    res.status(201).json({ message: 'User created', id });
  }

  static async update(req, res) {
    const affected = await UserModel.update(req.params.id, req.body);
    res.json({ message: 'User updated', affected });
  }

  static async destroy(req, res) {
    const affected = await UserModel.delete(req.params.id);
    res.json({ message: 'User deleted', affected });
  }
}

module.exports = UserController;
