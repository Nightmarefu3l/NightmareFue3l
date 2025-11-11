import React, { useState } from 'react';
import ProductCard from './components/ProductCard';
import CartDrawer from './components/CartDrawer';
import { useCart } from './CartContext';
import { ShoppingCart } from 'lucide-react';

const SAMPLE_PRODUCTS = [
  { id: 'nf-hoodie-01', name: 'Ashen Pullover Hoodie', price: 68, img: '/images/hoodie-ashen.jpg' },
  { id: 'nf-tee-01', name: 'Nightmare Tee — Static', price: 28, img: '/images/tee-static.jpg' },
  { id: 'nf-crew-01', name: 'Fuel Crewneck', price: 54, img: '/images/crew-fuel.jpg' },
  { id: 'nf-hat-01', name: 'Nightmare Cap — Embroidered', price: 24, img: '/images/cap-emb.jpg' },
];

export default function App() {
  const [open, setOpen] = useState(false);
  const { cart } = useCart();

  return (
    <div className="min-h-screen bg-black text-gray-100">
      <header className="max-w-6xl mx-auto p-6 flex items-center justify-between">
        <h1 className="text-2xl font-extrabold">Nightmare Fu3l</h1>
        <button onClick={() => setOpen(true)} className="relative">
          <ShoppingCart size={24} />
          {cart.length > 0 && (
            <span className="absolute -top-2 -right-2 bg-red-600 text-xs rounded-full px-2">{cart.reduce((s, i) => s + i.qty, 0)}</span>
          )}
        </button>
      </header>

      <main className="max-w-6xl mx-auto p-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {SAMPLE_PRODUCTS.map((p) => (
            <ProductCard key={p.id} id={p.id} name={p.name} price={p.price} img={p.img} />
          ))}
        </div>
      </main>

      <CartDrawer open={open} onClose={() => setOpen(false)} />
    </div>
  );
}
