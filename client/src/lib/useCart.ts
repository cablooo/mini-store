import { useContext } from 'react';
import { CartContext, type Cart } from '../store/CartProvider';

export function useCart(): Cart {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside <CartProvider>');
  return ctx;
}
