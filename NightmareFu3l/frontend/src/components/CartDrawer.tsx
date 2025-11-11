import React from 'react';
import { motion } from 'framer-motion';
import { useCart } from '../CartContext';
import { loadStripe } from '@stripe/stripe-js';

const stripePromise = loadStripe(process.env.REACT_APP_STRIPE_PUBLISHABLE_KEY!);

export default function CartDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { cart, remove, updateQty, subtotal, clear } = useCart();

  async function checkout() {
    if (cart.length === 0) return alert('Cart empty');
    try {
      const resp = await fetch(process.env.REACT_APP_CHECKOUT_SESSION_URL || 'http://localhost:4242/create-checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ products: cart }),
      });
      const data = await resp.json();
      if (data.error) throw new Error(data.error || 'No session id returned');
      const stripe = await stripePromise;
      await stripe?.redirectToCheckout({ sessionId: data.id });
    } catch (e: any) {
      alert('Checkout failed: ' + (e.message || e));
    }
  }

  return (
    <>
      {open && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/60 z-40" onClick={onClose} />
      )}

      <motion.aside
        initial={{ x: '100%' }}
        animate={{ x: open ? '60%' : '100%' }}
        transition={{ type: 'tween', duration: 0.22 }}
        className="fixed top-0 right-0 h-full z-50 bg-gray-900 text-gray-100 shadow-2xl p-6"
        style={{ width: '40%' }}
      >
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold">Your Cart</h3>
          <button onClick={onClose} className="text-gray-400">Close</button>
        </div>

        <div className="mt-6 space-y-4 overflow-auto max-h-[70vh]">
          {cart.length === 0 && <div className="text-gray-400">Your cart is empty.</div>}
          {cart.map((item) => (
            <div key={item.id} className="flex items-center gap-3">
              <div className="w-16 h-16 bg-cover bg-center rounded" style={{ backgroundImage: `url(${item.img || '/images/placeholder.jpg'})` }} />
              <div className="flex-1">
                <div className="font-medium">{item.name}</div>
                <div className="text-sm text-gray-400">${(item.price * item.qty).toFixed(2)} <span className="text-xs text-gray-500">({item.qty} × ${item.price.toFixed(2)})</span></div>
                <div className="mt-2 flex items-center gap-2">
                  <button onClick={() => updateQty(item.id, Math.max(1, item.qty - 1))} className="px-2 py-1 rounded bg-gray-800">-</button>
                  <div className="px-3">{item.qty}</div>
                  <button onClick={() => updateQty(item.id, item.qty + 1)} className="px-2 py-1 rounded bg-gray-800">+</button>
                  <button onClick={() => remove(item.id)} className="ml-3 text-red-500 text-sm">Remove</button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 border-t border-gray-800 pt-4">
          <div className="flex items-center justify-between mb-4">
            <div className="text-sm text-gray-400">Subtotal</div>
            <div className="font-bold">${subtotal().toFixed(2)}</div>
          </div>
          <div className="flex gap-3">
            <button onClick={checkout} className="flex-1 px-4 py-2 rounded bg-red-600 hover:bg-red-500">Checkout</button>
            <button onClick={clear} className="px-4 py-2 rounded border border-gray-700">Clear</button>
          </div>
        </div>
      </motion.aside>
    </>
  );
}
