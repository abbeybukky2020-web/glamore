import mongoose from 'mongoose';
import User from '../../models/User.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { badRequest, notFound } from '../../utils/ApiError.js';
import { sanitizeUser } from '../../utils/helpers.js';

const MAX_ADDRESSES = 10;

export const updateMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) throw notFound('Account not found.');
  if (req.body.name !== undefined) user.name = req.body.name;
  if (req.body.phone !== undefined) user.phone = req.body.phone;
  await user.save();
  res.json({ success: true, message: 'Profile updated.', data: { user: sanitizeUser(user) } });
});

export const addAddress = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) throw notFound('Account not found.');
  if (user.addresses.length >= MAX_ADDRESSES) {
    throw badRequest(`You can save up to ${MAX_ADDRESSES} addresses. Please remove one before adding another.`);
  }
  const makeDefault = req.body.isDefault || user.addresses.length === 0;
  if (makeDefault) user.addresses.forEach((address) => { address.isDefault = false; });
  user.addresses.push({ ...req.body, isDefault: makeDefault });
  await user.save();
  res.status(201).json({ success: true, message: 'Address saved.', data: { user: sanitizeUser(user) } });
});

export const updateAddress = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) throw notFound('Account not found.');
  const address = user.addresses.id(req.params.addressId);
  if (!address) throw notFound('Address not found.');

  const fields = ['label', 'fullName', 'phone', 'line1', 'line2', 'city', 'state', 'country'];
  for (const field of fields) {
    if (req.body[field] !== undefined) address[field] = req.body[field];
  }
  if (req.body.isDefault === true) {
    user.addresses.forEach((a) => { a.isDefault = String(a._id) === String(address._id); });
  } else if (req.body.isDefault === false && address.isDefault) {
    const fallback = user.addresses.find((a) => String(a._id) !== String(address._id));
    address.isDefault = false;
    if (fallback) fallback.isDefault = true;
  }
  await user.save();
  res.json({ success: true, message: 'Address updated.', data: { user: sanitizeUser(user) } });
});

export const deleteAddress = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.addressId)) throw badRequest('Invalid address identifier.');
  const user = await User.findById(req.user._id);
  if (!user) throw notFound('Account not found.');
  const address = user.addresses.id(req.params.addressId);
  if (!address) throw notFound('Address not found.');
  const wasDefault = address.isDefault;
  address.deleteOne();
  if (wasDefault && user.addresses.length) user.addresses[0].isDefault = true;
  await user.save();
  res.json({ success: true, message: 'Address removed.', data: { user: sanitizeUser(user) } });
});
