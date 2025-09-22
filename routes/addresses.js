const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const Address = require('../models/Address');
const Customer = require('../models/Customer');

// CREATE a new address for a customer
router.post('/', [
  body('customer_id').notEmpty().withMessage('Customer ID is required'),
  body('address_details').notEmpty().withMessage('Address details are required'),
  body('city').notEmpty().withMessage('City is required'),
  body('state').notEmpty().withMessage('State is required'),
  body('pin_code').notEmpty().withMessage('PIN code is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    
    const { customer_id, address_details, city, state, pin_code } = req.body;
    
    // Check if customer exists
    const customer = await Customer.findById(customer_id);
    if (!customer) {
      return res.status(404).json({ message: 'Customer not found' });
    }
    
    const address = new Address({
      customer_id,
      address_details,
      city,
      state,
      pin_code
    });
    
    const newAddress = await address.save();
    res.status(201).json(newAddress);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// UPDATE an address
router.put('/:id', async (req, res) => {
  try {
    const address = await Address.findById(req.params.id);
    if (!address) {
      return res.status(404).json({ message: 'Address not found' });
    }
    
    if (req.body.address_details != null) {
      address.address_details = req.body.address_details;
    }
    if (req.body.city != null) {
      address.city = req.body.city;
    }
    if (req.body.state != null) {
      address.state = req.body.state;
    }
    if (req.body.pin_code != null) {
      address.pin_code = req.body.pin_code;
    }
    
    const updatedAddress = await address.save();
    res.json(updatedAddress);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// DELETE an address
router.delete('/:id', async (req, res) => {
  try {
    const address = await Address.findById(req.params.id);
    if (!address) {
      return res.status(404).json({ message: 'Address not found' });
    }
    
    await Address.deleteOne({ _id: req.params.id });
    res.json({ message: 'Address deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Search addresses by city, state, or pin code
router.get('/search', async (req, res) => {
  try {
    const { city, state, pin_code, page = 1, limit = 10 } = req.query;
    
    const query = {};
    if (city) query.city = { $regex: city, $options: 'i' };
    if (state) query.state = { $regex: state, $options: 'i' };
    if (pin_code) query.pin_code = { $regex: pin_code, $options: 'i' };
    
    const addresses = await Address.find(query)
      .populate('customer_id', 'first_name last_name phone_number')
      .limit(limit * 1)
      .skip((page - 1) * limit);
    
    const total = await Address.countDocuments(query);
    
    res.json({
      addresses,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      total
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;