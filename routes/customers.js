const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const Customer = require('../models/Customer');
const Address = require('../models/Address');

// GET all customers with search, sort, and pagination
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 10, search = '', sortBy = 'createdAt', sortOrder = 'desc' } = req.query;
    
    const query = {};
    if (search) {
      query.$or = [
        { first_name: { $regex: search, $options: 'i' } },
        { last_name: { $regex: search, $options: 'i' } },
        { phone_number: { $regex: search, $options: 'i' } }
      ];
    }
    
    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;
    
    const customers = await Customer.find(query)
      .sort(sortOptions)
      .limit(limit * 1)
      .skip((page - 1) * limit);
    
    const total = await Customer.countDocuments(query);
    
    res.json({
      customers,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET a single customer
router.get('/:id', async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id);
    if (!customer) {
      return res.status(404).json({ message: 'Customer not found' });
    }
    res.json(customer);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// CREATE a new customer
router.post('/', [
  body('first_name').notEmpty().withMessage('First name is required'),
  body('last_name').notEmpty().withMessage('Last name is required'),
  body('phone_number').notEmpty().withMessage('Phone number is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    
    const { first_name, last_name, phone_number } = req.body;
    
    // Check if phone number already exists
    const existingCustomer = await Customer.findOne({ phone_number });
    if (existingCustomer) {
      return res.status(400).json({ message: 'Phone number already exists' });
    }
    
    const customer = new Customer({
      first_name,
      last_name,
      phone_number
    });
    
    const newCustomer = await customer.save();
    res.status(201).json(newCustomer);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// UPDATE a customer
router.put('/:id', async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id);
    if (!customer) {
      return res.status(404).json({ message: 'Customer not found' });
    }
    
    if (req.body.first_name != null) {
      customer.first_name = req.body.first_name;
    }
    if (req.body.last_name != null) {
      customer.last_name = req.body.last_name;
    }
    if (req.body.phone_number != null) {
      // Check if new phone number already exists for another customer
      const existingCustomer = await Customer.findOne({ 
        phone_number: req.body.phone_number,
        _id: { $ne: req.params.id }
      });
      if (existingCustomer) {
        return res.status(400).json({ message: 'Phone number already exists' });
      }
      customer.phone_number = req.body.phone_number;
    }
    
    const updatedCustomer = await customer.save();
    res.json(updatedCustomer);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE a customer
router.delete('/:id', async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id);
    if (!customer) {
      return res.status(404).json({ message: 'Customer not found' });
    }
    
    // Check if customer has addresses
    const addresses = await Address.find({ customer_id: req.params.id });
    if (addresses.length > 0) {
      return res.status(400).json({ 
        message: 'Cannot delete customer with existing addresses. Delete addresses first.' 
      });
    }
    
    await Customer.deleteOne({ _id: req.params.id });
    res.json({ message: 'Customer deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET addresses for a customer
router.get('/:id/addresses', async (req, res) => {
  try {
    const addresses = await Address.find({ customer_id: req.params.id });
    res.json(addresses);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;