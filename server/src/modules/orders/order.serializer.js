import { roundMoney } from '../../utils/helpers.js';

/** Converts an Order document/lean object into the API representation. */
export function serializeOrder(order) {
  const o = typeof order.toObject === 'function' ? order.toObject() : order;
  const user = o.user && o.user.name
    ? { id: o.user._id, name: o.user.name, email: o.user.email, phone: o.user.phone || '' }
    : { id: o.user };

  return {
    id: o._id,
    orderNumber: o.orderNumber,
    user,
    items: (o.items || []).map((item) => ({
      productId: item.product,
      name: item.name,
      slug: item.slug || '',
      image: item.image || '',
      variantId: item.variantId,
      variantLabel: item.variantLabel || '',
      sku: item.sku || '',
      unitPrice: item.unitPrice,
      quantity: item.quantity,
      lineTotal: roundMoney(item.unitPrice * item.quantity),
    })),
    itemsTotal: o.itemsTotal,
    shippingFee: o.shippingFee,
    discount: o.discount || 0,
    total: o.total,
    currency: o.currency || 'NGN',
    couponCode: o.coupon?.code || '',
    shippingAddress: o.shippingAddress,
    customerNote: o.customerNote || '',
    payment: {
      provider: o.payment?.provider || 'paystack',
      reference: o.payment?.reference || '',
      status: o.payment?.status || 'pending',
      channel: o.payment?.channel || '',
      paidAt: o.payment?.paidAt || null,
      gatewayResponse: o.payment?.gatewayResponse || '',
      amountPaid: o.payment?.amountPaid ?? 0,
      authorizationUrl: o.payment?.authorizationUrl || '',
    },
    status: o.status,
    tracking: {
      carrier: o.tracking?.carrier || '',
      number: o.tracking?.number || '',
      shippedAt: o.tracking?.shippedAt || null,
      deliveredAt: o.tracking?.deliveredAt || null,
    },
    timeline: (o.timeline || []).map((entry) => ({ status: entry.status, note: entry.note, at: entry.at })),
    expiresAt: o.expiresAt || null,
    createdAt: o.createdAt,
    updatedAt: o.updatedAt,
  };
}

/** Minimal, privacy-conscious order view for the public "Track Order" page. */
export function serializeTrackedOrder(order) {
  const o = typeof order.toObject === 'function' ? order.toObject() : order;
  return {
    orderNumber: o.orderNumber,
    status: o.status,
    paymentStatus: o.payment?.status || 'pending',
    createdAt: o.createdAt,
    itemsTotal: o.itemsTotal,
    shippingFee: o.shippingFee,
    discount: o.discount || 0,
    total: o.total,
    currency: o.currency || 'NGN',
    items: (o.items || []).map((item) => ({
      name: item.name,
      image: item.image || '',
      variantLabel: item.variantLabel || '',
      quantity: item.quantity,
      unitPrice: item.unitPrice,
    })),
    tracking: {
      carrier: o.tracking?.carrier || '',
      number: o.tracking?.number || '',
      shippedAt: o.tracking?.shippedAt || null,
      deliveredAt: o.tracking?.deliveredAt || null,
    },
    timeline: (o.timeline || []).map((entry) => ({ status: entry.status, note: entry.note, at: entry.at })),
    destination: o.shippingAddress ? `${o.shippingAddress.city}, ${o.shippingAddress.state}` : '',
  };
}
