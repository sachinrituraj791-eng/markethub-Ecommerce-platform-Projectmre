import { Product } from '../types';

export const KNOWN_BRANDS: Record<string, string[]> = {
  Electronics: ['Apple', 'Samsung', 'Sony', 'boAt', 'OnePlus', 'Noise', 'HP', 'Dell', 'Logitech', 'Zebronics', 'AudioHub'],
  Sports: ['Nike', 'Adidas', 'Puma', 'Decathlon', 'Yonex', 'Cosco', 'Nivia', 'Reebok', 'StrideCo'],
  Fashion: ["Levi's", 'Zara', 'Allen Solly', 'FabIndia', 'H&M', 'Raymond', 'Peter England', 'Van Heusen', 'Wrogn'],
  Books: ['Penguin', 'HarperCollins', 'McGraw Hill', 'Oxford', 'Bloomsbury', 'Rupa', 'PageTurner'],
  Home: ['HomeNest', 'Philips', 'IKEA', 'Milton', 'Prestige', 'Solimo'],
  Beauty: ['L\'Oreal', 'Nivea', 'Maybelline', 'Plum', 'Minimalist', 'The Body Shop'],
  Accessories: ['Titan', 'Fastrack', 'Fossil', 'Casio', 'Ray-Ban'],
};

export function getProductBrand(product: Product): string {
  if (product.brand && product.brand.trim()) {
    return product.brand.trim();
  }

  // Check specifications
  if (product.specifications) {
    if (product.specifications['Brand']) return product.specifications['Brand'];
    if (product.specifications['brand']) return product.specifications['brand'];
    if (product.specifications['Publisher']) return product.specifications['Publisher'];
    if (product.specifications['Manufacturer']) return product.specifications['Manufacturer'];
  }

  const nameUpper = product.name.toUpperCase();
  const descUpper = product.description?.toUpperCase() || '';

  // Check known brands across all categories
  for (const category of Object.keys(KNOWN_BRANDS)) {
    for (const b of KNOWN_BRANDS[category]) {
      const bUpper = b.toUpperCase();
      if (nameUpper.includes(bUpper) || descUpper.includes(bUpper)) {
        return b;
      }
    }
  }

  // Check seller name if recognizable
  if (product.sellerName && product.sellerName !== 'MarketHub') {
    return product.sellerName.replace(/Electronics|Athletics|Lifestyle/gi, '').trim();
  }

  return 'MarketHub Basics';
}

export function getAllUniqueBrands(products: Product[], category?: string): { brand: string; count: number }[] {
  const brandMap: Record<string, number> = {};

  const filtered = category && category !== 'All' 
    ? products.filter(p => p.category === category)
    : products;

  filtered.forEach((p) => {
    const brand = getProductBrand(p);
    brandMap[brand] = (brandMap[brand] || 0) + 1;
  });

  return Object.entries(brandMap)
    .map(([brand, count]) => ({ brand, count }))
    .sort((a, b) => b.count - a.count);
}
