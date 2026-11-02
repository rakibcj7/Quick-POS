/**
 * server/seed.js
 * Generates realistic demo data for Quick POS (Bangladeshi store).
 * Outputs a JSON object in localStorage format to stdout.
 */
import path from 'path';
import { fileURLToPath } from 'url';

function makeId(prefix, timestamp, suffix) {
  return `${prefix}_${timestamp}_${suffix}`;
}

export function generateSeedData() {
  const baseTime = Date.parse('2024-10-25T08:00:00.000Z');
  const nowIso = new Date('2024-11-02T16:00:00.000Z').toISOString();

  // 1. Shop
  const shopId = makeId('shop', baseTime, 'rgs01');
  const shop = {
    id: shopId,
    _id: shopId,
    name: 'Rahman General Store',
    currency: 'BDT',
    createdAt: new Date(baseTime).toISOString(),
    updatedAt: new Date(baseTime).toISOString(),
    syncStatus: 'synced',
    syncedAt: nowIso
  };

  // 2. Base Product Definitions
  const rawProducts = [
    {
      code: 'rice',
      name: 'Miniket Rice 5kg',
      sellingPrice: 450,
      purchaseCost: 380,
      initialStock: 25,
      lowStockThreshold: 5
    },
    {
      code: 'oil',
      name: 'Soybean Oil 1L',
      sellingPrice: 185,
      purchaseCost: 155,
      initialStock: 15,
      lowStockThreshold: 5
    },
    {
      code: 'sugar',
      name: 'Sugar 1kg',
      sellingPrice: 120,
      purchaseCost: 95,
      initialStock: 30,
      lowStockThreshold: 5
    },
    {
      code: 'tea',
      name: 'Brooke Bond Tea 200g',
      sellingPrice: 160,
      purchaseCost: 130,
      initialStock: 20,
      lowStockThreshold: 5
    },
    {
      code: 'milk',
      name: 'Milk Vita 1L',
      sellingPrice: 85,
      purchaseCost: 70,
      initialStock: 12,
      lowStockThreshold: 5
    },
    {
      code: 'soap',
      name: 'Lux Soap',
      sellingPrice: 45,
      purchaseCost: 35,
      initialStock: 40,
      lowStockThreshold: 5
    },
    {
      code: 'masala',
      name: 'Radhuni Masala Pack',
      sellingPrice: 35,
      purchaseCost: 25,
      initialStock: 50,
      lowStockThreshold: 5
    },
    {
      code: 'bread',
      name: 'Fresh Bread',
      sellingPrice: 50,
      purchaseCost: 38,
      initialStock: 8,
      lowStockThreshold: 5
    },
    {
      code: 'coke',
      name: 'Coca-Cola 250ml',
      sellingPrice: 25,
      purchaseCost: 18,
      initialStock: 60,
      lowStockThreshold: 5
    },
    {
      code: 'egg',
      name: 'Egg (12 pcs)',
      sellingPrice: 150,
      purchaseCost: 120,
      initialStock: 10,
      lowStockThreshold: 5
    }
  ];

  // Map products with generated IDs
  const productMap = {};
  const products = rawProducts.map((p, idx) => {
    const pTime = baseTime + (idx + 1) * 3600000;
    const pId = makeId('prod', pTime, `p${String(idx + 1).padStart(2, '0')}`);
    const product = {
      id: pId,
      _id: pId,
      name: p.name,
      sellingPrice: p.sellingPrice,
      purchaseCost: p.purchaseCost,
      initialStock: p.initialStock,
      stockQty: p.initialStock, // will be updated by sales
      lowStockThreshold: p.lowStockThreshold,
      archived: false,
      createdAt: new Date(pTime).toISOString(),
      updatedAt: new Date(pTime).toISOString(),
      syncStatus: 'synced',
      syncedAt: nowIso
    };
    productMap[p.code] = product;
    return product;
  });

  // 3. Customers (5)
  const rawCustomers = [
    { code: 'c1', name: 'Abdur Rahim', phone: '01711223344' },
    { code: 'c2', name: 'Fatema Begum', phone: '01819345678' },
    { code: 'c3', name: 'Kamal Hossain', phone: '01912556677' },
    { code: 'c4', name: 'Nasrin Akhter', phone: '01623445566' },
    { code: 'c5', name: 'Tanvir Ahmed', phone: '01755889900' }
  ];

  const customerMap = {};
  const customers = rawCustomers.map((c, idx) => {
    const cTime = baseTime + 86400000 * 2 + idx * 3600000;
    const cId = makeId('cust', cTime, `c${String(idx + 1).padStart(2, '0')}`);
    const customer = {
      id: cId,
      _id: cId,
      name: c.name,
      phone: c.phone,
      balanceDue: 0, // will be calculated from sales - payments
      createdAt: new Date(cTime).toISOString(),
      updatedAt: new Date(cTime).toISOString(),
      syncStatus: 'synced',
      syncedAt: nowIso
    };
    customerMap[c.code] = customer;
    return customer;
  });

  // 4. Sales (8) & Sale Items
  // Mixed statuses: 4 paid, 2 partial, 2 due
  const salesBlueprint = [
    {
      saleCode: 's01',
      date: '2024-10-30T09:30:00.000Z',
      customerCode: 'c1',
      items: [
        { productCode: 'rice', quantity: 1 },
        { productCode: 'oil', quantity: 1 }
      ],
      amountPaid: 635,
      paymentStatus: 'paid'
    },
    {
      saleCode: 's02',
      date: '2024-10-30T14:15:00.000Z',
      customerCode: 'c2',
      items: [
        { productCode: 'sugar', quantity: 2 },
        { productCode: 'tea', quantity: 1 },
        { productCode: 'milk', quantity: 1 }
      ],
      amountPaid: 300,
      paymentStatus: 'partial'
    },
    {
      saleCode: 's03',
      date: '2024-10-31T10:00:00.000Z',
      customerCode: 'c3',
      items: [
        { productCode: 'rice', quantity: 1 },
        { productCode: 'masala', quantity: 2 },
        { productCode: 'egg', quantity: 1 }
      ],
      amountPaid: 0,
      paymentStatus: 'due'
    },
    {
      saleCode: 's04',
      date: '2024-10-31T16:45:00.000Z',
      customerCode: 'c4',
      items: [
        { productCode: 'soap', quantity: 2 },
        { productCode: 'bread', quantity: 1 },
        { productCode: 'coke', quantity: 2 }
      ],
      amountPaid: 190,
      paymentStatus: 'paid'
    },
    {
      saleCode: 's05',
      date: '2024-11-01T11:20:00.000Z',
      customerCode: 'c5',
      items: [
        { productCode: 'oil', quantity: 1 },
        { productCode: 'sugar', quantity: 1 },
        { productCode: 'coke', quantity: 4 }
      ],
      amountPaid: 200,
      paymentStatus: 'partial'
    },
    {
      saleCode: 's06',
      date: '2024-11-01T17:30:00.000Z',
      customerCode: 'c1',
      items: [
        { productCode: 'rice', quantity: 1 },
        { productCode: 'masala', quantity: 3 },
        { productCode: 'egg', quantity: 1 }
      ],
      amountPaid: 0,
      paymentStatus: 'due'
    },
    {
      saleCode: 's07',
      date: '2024-11-02T10:15:00.000Z',
      customerCode: 'c2',
      items: [
        { productCode: 'milk', quantity: 2 },
        { productCode: 'bread', quantity: 1 },
        { productCode: 'soap', quantity: 2 }
      ],
      amountPaid: 310,
      paymentStatus: 'paid'
    },
    {
      saleCode: 's08',
      date: '2024-11-02T13:00:00.000Z',
      customerCode: 'c3',
      items: [
        { productCode: 'tea', quantity: 1 }
      ],
      amountPaid: 160,
      paymentStatus: 'paid'
    }
  ];

  const sales = [];
  const saleItems = [];
  const productSoldMap = {};

  salesBlueprint.forEach((sb, sIdx) => {
    const saleTime = Date.parse(sb.date);
    const saleId = makeId('sale', saleTime, sb.saleCode);
    const customer = customerMap[sb.customerCode];

    let totalAmount = 0;

    sb.items.forEach((itemDef, iIdx) => {
      const prod = productMap[itemDef.productCode];
      const lineTotal = prod.sellingPrice * itemDef.quantity;
      totalAmount += lineTotal;

      // Track sold stock
      productSoldMap[prod.id] = (productSoldMap[prod.id] || 0) + itemDef.quantity;

      const itemId = makeId('item', saleTime + iIdx, `it${sIdx + 1}${iIdx + 1}`);
      saleItems.push({
        id: itemId,
        _id: itemId,
        saleId: saleId,
        productId: prod.id,
        productName: prod.name,
        unitPrice: prod.sellingPrice,
        quantity: itemDef.quantity,
        lineTotal: lineTotal,
        createdAt: sb.date,
        syncStatus: 'synced',
        syncedAt: nowIso
      });
    });

    sales.push({
      id: saleId,
      _id: saleId,
      customerId: customer.id,
      customerName: customer.name,
      customerPhone: customer.phone,
      totalAmount: totalAmount,
      amountPaid: sb.amountPaid,
      paymentStatus: sb.paymentStatus,
      createdAt: sb.date,
      syncStatus: 'synced',
      syncedAt: nowIso
    });
  });

  // Update stock quantities reflecting the sales that happened
  products.forEach((prod) => {
    const sold = productSoldMap[prod.id] || 0;
    prod.stockQty = prod.initialStock - sold;
    delete prod.initialStock; // clean up internal calculation field
  });

  // 5. Payments (3) against customers
  const rawPayments = [
    {
      customerCode: 'c1',
      amount: 500,
      note: 'Partial payment received via bKash',
      date: '2024-11-01T19:00:00.000Z',
      suffix: 'py1'
    },
    {
      customerCode: 'c2',
      amount: 185,
      note: 'Full settlement of previous due paid in cash',
      date: '2024-11-02T11:00:00.000Z',
      suffix: 'py2'
    },
    {
      customerCode: 'c3',
      amount: 300,
      note: 'Cash payment towards outstanding due',
      date: '2024-11-02T12:00:00.000Z',
      suffix: 'py3'
    }
  ];

  const payments = rawPayments.map((p) => {
    const customer = customerMap[p.customerCode];
    const payTime = Date.parse(p.date);
    const payId = makeId('pay', payTime, p.suffix);
    return {
      id: payId,
      _id: payId,
      customerId: customer.id,
      amount: p.amount,
      note: p.note,
      createdAt: p.date,
      syncStatus: 'synced',
      syncedAt: nowIso
    };
  });

  // Update customer balanceDue to reflect sales minus payments
  customers.forEach((cust) => {
    const customerSales = sales.filter((s) => s.customerId === cust.id);
    const totalSalesDue = customerSales.reduce((acc, s) => acc + (s.totalAmount - s.amountPaid), 0);
    const customerPayments = payments.filter((p) => p.customerId === cust.id);
    const totalPayments = customerPayments.reduce((acc, p) => acc + p.amount, 0);

    cust.balanceDue = Math.max(0, totalSalesDue - totalPayments);
  });

  // 6. Expenses (4)
  const rawExpenses = [
    {
      amount: 8000,
      category: 'Rent',
      note: 'Shop monthly advance rent for October',
      expenseDate: '2024-10-25T09:00:00.000Z',
      suffix: 'e01'
    },
    {
      amount: 1500,
      category: 'Electricity',
      note: 'DESCO electricity bill',
      expenseDate: '2024-10-28T11:30:00.000Z',
      suffix: 'e02'
    },
    {
      amount: 500,
      category: 'Transport',
      note: 'Goods delivery rickshaw and van fare',
      expenseDate: '2024-10-31T15:00:00.000Z',
      suffix: 'e03'
    },
    {
      amount: 200,
      category: 'Tea/Snacks',
      note: 'Customer and staff tea and biscuits',
      expenseDate: '2024-11-02T10:00:00.000Z',
      suffix: 'e04'
    }
  ];

  const expenses = rawExpenses.map((e) => {
    const expTime = Date.parse(e.expenseDate);
    const expId = makeId('exp', expTime, e.suffix);
    return {
      id: expId,
      _id: expId,
      amount: e.amount,
      category: e.category,
      note: e.note,
      expenseDate: e.expenseDate,
      createdAt: e.expenseDate,
      syncStatus: 'synced',
      syncedAt: nowIso
    };
  });

  return {
    quickpos_shop: shop,
    quickpos_products: products,
    quickpos_customers: customers,
    quickpos_sales: sales,
    quickpos_sale_items: saleItems,
    quickpos_saleItems: saleItems,
    quickpos_payments: payments,
    quickpos_expenses: expenses,

    // Also include direct collections for direct API/DB convenience
    shop: [shop],
    products,
    customers,
    sales,
    saleItems,
    payments,
    expenses
  };
}

// When executed directly, print JSON to stdout
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const data = generateSeedData();
  console.log(JSON.stringify(data, null, 2));
}
