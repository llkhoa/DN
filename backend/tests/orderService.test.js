jest.mock('../src/config/database', () => ({
  sequelize: {
    define: jest.fn(() => ({
      hasMany: jest.fn(),
      belongsTo: jest.fn(),
      hasOne: jest.fn(),
    })),
    transaction: jest.fn(),
  },
}));

jest.mock('../src/models/Order', () => ({
  Order: {},
  OrderItem: { findAll: jest.fn() },
}));

jest.mock('../src/models/OrderEvent', () => ({
  create: jest.fn(),
}));

jest.mock('../src/models/Product', () => ({
  increment: jest.fn(),
}));

jest.mock('../src/models/Promotion', () => ({}));

const {
  calculateQuote,
  validatePromotion,
  releaseOrderStock,
  recordOrderEvent,
  AppError,
} = require('../src/services/orderService');
const { OrderItem } = require('../src/models/Order');
const OrderEvent = require('../src/models/OrderEvent');
const Product = require('../src/models/Product');

describe('orderService.calculateQuote', () => {
  const now = new Date('2026-11-12T10:00:00Z');

  test('returns empty summary for empty cart', () => {
    const res = calculateQuote([], null, now);
    expect(res.groups).toEqual([]);
    expect(res.summary).toEqual({
      sellerCount: 0,
      subtotal: 0,
      shippingFee: 0,
      discountAmount: 0,
      finalAmount: 0,
    });
  });

  test('groups by seller and applies 30k shipping below 500k and 0 at/above 500k', () => {
    const items = [
      {
        id: 'c1',
        quantity: 1,
        Product: { id: 'p1', name: 'Chuột', price: 199000, salePrice: null, stock: 10, status: 'approved', sellerId: 's1', images: [] },
      },
      {
        id: 'c2',
        quantity: 1,
        Product: { id: 'p2', name: 'Bàn phím', price: 600000, salePrice: 500000, stock: 5, status: 'approved', sellerId: 's2', images: [] },
      },
    ];

    const res = calculateQuote(items, null, now);
    expect(res.groups).toHaveLength(2);
    expect(res.groups[0].shippingFee).toBe(30000);
    expect(res.groups[1].shippingFee).toBe(0);
    expect(res.summary.subtotal).toBe(699000);
    expect(res.summary.shippingFee).toBe(30000);
    expect(res.summary.finalAmount).toBe(729000);
  });

  test('splits percentage discount proportionally and preserves exact total discount', () => {
    const items = [
      {
        id: 'c1',
        quantity: 1,
        Product: { id: 'p1', name: 'SP 1', price: 100001, stock: 5, status: 'approved', sellerId: 's1', images: [] },
      },
      {
        id: 'c2',
        quantity: 1,
        Product: { id: 'p2', name: 'SP 2', price: 200002, stock: 5, status: 'approved', sellerId: 's2', images: [] },
      },
    ];
    const promo = {
      code: 'WELCOME10',
      type: 'percent',
      value: 10,
      minOrderValue: 0,
      maxDiscount: null,
      usageLimit: 100,
      usedCount: 1,
      startDate: '2026-01-01T00:00:00Z',
      endDate: '2027-01-01T00:00:00Z',
      isActive: true,
    };

    const res = calculateQuote(items, promo, now);
    const sumDiscount = res.groups.reduce((s, g) => s + g.discountAmount, 0);
    expect(sumDiscount).toBe(res.summary.discountAmount);
    expect(res.summary.discountAmount).toBe(30000);
  });

  test('throws 400 when stock is insufficient', () => {
    const items = [
      {
        id: 'c1',
        quantity: 3,
        Product: { id: 'p1', name: 'SP cuối', price: 100000, stock: 1, status: 'approved', sellerId: 's1', images: [] },
      },
    ];
    expect(() => calculateQuote(items, null, now)).toThrow(AppError);
    try {
      calculateQuote(items, null, now);
    } catch (err) {
      expect(err.status).toBe(400);
    }
  });

  test('throws 404 when product is not approved', () => {
    const items = [
      {
        id: 'c1',
        quantity: 1,
        Product: { id: 'p1', name: 'SP nháp', price: 100000, stock: 5, status: 'pending', sellerId: 's1', images: [] },
      },
    ];
    expect(() => calculateQuote(items, null, now)).toThrow(AppError);
  });
});

describe('orderService.validatePromotion', () => {
  const now = new Date('2026-11-12T10:00:00Z');
  const basePromo = {
    code: 'TEST10',
    type: 'percent',
    value: 10,
    minOrderValue: 200000,
    maxDiscount: 50000,
    usageLimit: 10,
    usedCount: 2,
    startDate: '2026-11-01T00:00:00Z',
    endDate: '2026-11-30T00:00:00Z',
    isActive: true,
  };

  test('rejects expired or inactive promotion', () => {
    expect(() => validatePromotion({ ...basePromo, isActive: false }, 300000, now)).toThrow(AppError);
    expect(() => validatePromotion({ ...basePromo, endDate: '2026-11-10T00:00:00Z' }, 300000, now)).toThrow(AppError);
  });

  test('rejects exhausted promotion', () => {
    expect(() => validatePromotion({ ...basePromo, usedCount: 10 }, 300000, now)).toThrow(AppError);
  });

  test('rejects when cart subtotal is below minOrderValue', () => {
    expect(() => validatePromotion(basePromo, 150000, now)).toThrow(AppError);
  });
});

describe('orderService.releaseOrderStock & recordOrderEvent', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('restores stock and sets stockReserved=false when cancelling reserved order', async () => {
    const order = { id: 'o1', stockReserved: true, update: jest.fn() };
    const tx = {};
    OrderItem.findAll.mockResolvedValue([
      { productId: 'p1', quantity: 2 },
      { productId: 'p2', quantity: 1 },
    ]);

    await releaseOrderStock(order, tx);

    expect(Product.increment).toHaveBeenCalledTimes(2);
    expect(Product.increment).toHaveBeenCalledWith('stock', { by: 2, where: { id: 'p1' }, transaction: tx });
    expect(Product.increment).toHaveBeenCalledWith('stock', { by: 1, where: { id: 'p2' }, transaction: tx });
    expect(order.update).toHaveBeenCalledWith({ stockReserved: false }, { transaction: tx });
  });

  test('creates OrderEvent and emits socket notification', async () => {
    const order = { id: 'o1', orderCode: 'SVN123', customerId: 'u1' };
    const emit = jest.fn();
    const io = { to: jest.fn(() => ({ emit })) };
    OrderEvent.create.mockResolvedValue({
      id: 'ev1',
      status: 'confirmed',
      message: 'Đã xác nhận đơn',
      createdAt: '2026-11-12T10:00:00Z',
    });

    await recordOrderEvent({ order, actorId: 's1', status: 'confirmed', io });

    expect(OrderEvent.create).toHaveBeenCalledWith(
      {
        orderId: 'o1',
        actorId: 's1',
        status: 'confirmed',
        message: 'Đã xác nhận đơn',
      },
      undefined
    );
    expect(io.to).toHaveBeenCalledWith('u1');
    expect(emit).toHaveBeenCalledWith(
      'order_status_updated',
      expect.objectContaining({ orderId: 'o1', orderCode: 'SVN123', status: 'confirmed' })
    );
  });
});
