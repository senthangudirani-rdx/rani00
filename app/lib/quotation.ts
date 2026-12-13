export const quotationUnits = ['Kg', 'Grams', 'Litres', 'Pieces', 'Tonnes', 'Cartons'];
export const shippingMethods = ['Not Decided', 'Air Freight', 'Sea Freight', 'Road Transportation'];

export function quotationPayload(form: FormData) {
  const read = (key: string, max: number, required = false) => {
    const value = form.get(key);
    const text = typeof value === 'string' ? value.trim() : '';
    if ((required && !text) || text.length > max) throw new Error(`Please check ${key.replaceAll('_', ' ')}.`);
    return text;
  };
  const customer_type = read('customer_type', 20, true);
  const market = read('market', 20, true);
  const quantity = read('quantity', 20, true);
  const quantity_unit = read('quantity_unit', 20, true);
  const shipping_method = read('shipping_method', 30, true);
  const whatsapp_number = read('whatsapp_number', 40, true).replace(/[\s()-]/g, '');
  const email = read('email', 254);
  const destination_country = read('destination_country', 100, true);
  const sample = read('sample_requested', 5, true);
  if (!['Individual', 'Company'].includes(customer_type)) throw new Error('Choose a customer type.');
  if (!['Domestic', 'International'].includes(market)) throw new Error('Choose a quotation market.');
  if (!/^[+]?[0-9]{7,15}$/.test(whatsapp_number)) throw new Error('Enter a valid WhatsApp number, including country code.');
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Enter a valid email address or leave it blank.');
  if (!/^[0-9]{1,9}(\.[0-9]{1,6})?$/.test(quantity) || Number(quantity) <= 0 || Number(quantity) > 100000000) throw new Error('Enter a quantity greater than zero, up to 100,000,000, with at most six decimal places.');
  if (!quotationUnits.includes(quantity_unit) || !shippingMethods.includes(shipping_method)) throw new Error('Choose a valid unit and shipping method.');
  if (!['true', 'false'].includes(sample)) throw new Error('Choose whether you need a sample.');
  if (market === 'Domestic' && destination_country !== 'India') throw new Error('Domestic quotations require an Indian destination.');
  return {
    customer_type, market, quantity, quantity_unit, shipping_method, whatsapp_number,
    email, destination_country, sample_requested: sample === 'true',
    customer_name: read('customer_name', 200, true),
    company_name: customer_type === 'Company' ? read('company_name', 200, true) : '',
    product_name: read('product_name', 200, true),
    destination_port: read('destination_port', 500, true),
    packaging_requirements: read('packaging_requirements', 500),
    notes: read('notes', 3000),
  };
}

export function quotationError(code?: string) {
  if (code === 'P0001') return 'Too many requests. Please try again later.';
  if (code === '22023') return 'Please check your quotation details and try again.';
  if (code === 'PGRST202' || code === '42501') return 'Quotation submission is not configured yet. Please try again later.';
  return 'We could not confirm your request. Your details are still here. Retry with the same details to avoid a duplicate.';
}
