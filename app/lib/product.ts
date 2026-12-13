export type Product = {
  id: number; name: string; category: string; description: string; packaging: string;
  price: number | null; cost?: number; moq: string; moq_export: string; unit: string;
  photo_url: string | null; active: boolean; available: boolean; sku: string | null;
  stock: number; sales_method: 'buy' | 'quotation' | 'both'; images: string[];
  minimum_quantity: number; export_minimum_quantity: number;
};
export const publicProductFields = 'id,name,category,description,packaging,price,moq,moq_export,unit,photo_url,active,available,sku,stock,sales_method,images,minimum_quantity,export_minimum_quantity';
export function productInput(form: FormData) {
  const text = (key: string, length = 500) => {
    const value = String(form.get(key) ?? '').trim();
    if (value.length > length) throw Error(`${key} is too long.`);
    return value;
  };
  const number = (key: string, positive = false) => {
    const raw = text(key);
    const value = Number(raw);
    if (!raw || !Number.isFinite(value) || value < 0 || (positive && value <= 0)) throw Error(`Enter a valid ${key.replaceAll('_', ' ')}.`);
    return value;
  };
  const name = text('name', 200), sales_method = text('sales_method');
  if (!name || !['buy','quotation','both'].includes(sales_method)) throw Error('Product name and sales method are required.');
  const sku=text('sku',80);if(sku&&!/^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/.test(sku))throw Error('SKU must use letters, numbers, dots, underscores or hyphens.');
  if(!text('unit',30))throw Error('Quantity unit is required.');
  return { name, sku: sku || null, category: text('category', 100),
    description: text('description', 5000), packaging: text('packaging'), unit: text('unit', 30),
    price: number('price'), cost: number('cost'), stock: number('stock'),
    minimum_quantity: number('minimum_quantity', true), export_minimum_quantity: number('export_minimum_quantity', true),
    sales_method, active: form.get('active') === 'on', available: form.get('active') === 'on',
  };
}
