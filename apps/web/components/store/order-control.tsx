import { Minus, Plus } from 'lucide-react';
import type { Product, SiteCopy } from '@/lib/types';
import { useCart } from './cart-provider';
import styles from './shop.module.css';

export function OrderControl({ product, copy }: { product: Product; copy: SiteCopy }) {
  const cart = useCart();
  const quantity = cart.cart[product.id] || 0;
  if (!quantity) {
    return (
      <button className={styles.add} type="button" onClick={() => cart.add(product.id)}>
        <Plus size={18} aria-hidden />
        {copy.addToCart}
        <span className="sr-only"> {product.name}</span>
      </button>
    );
  }
  return (
    <div className={styles.quantity} role="group" aria-label={`${copy.quantity} ${product.name}`}>
      <button type="button" aria-label={`${copy.increase} ${product.name}`} onClick={() => cart.adjust(product.id, 1)}>
        <Plus size={17} aria-hidden />
      </button>
      <output>{quantity.toLocaleString('ar-EG')}</output>
      <button type="button" aria-label={`${copy.decrease} ${product.name}`} onClick={() => cart.adjust(product.id, -1)}>
        <Minus size={17} aria-hidden />
      </button>
    </div>
  );
}
