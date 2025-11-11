import React from 'react';
import { useCart } from '../CartContext';

type Props = {
  id: string;
  name: string;
  price: number;
  img?: string;
};

export default function ProductCard({ id, name, price, img }: Props) {
  const { add } = useCart();
  return (
    <div className="bg-gray-900 p-4 rounded-xl shadow-md">
      <div className="h-48 bg-center bg-cover rounded-md" style={{ backgroundImage: `url(${img || '/images/placeholder.jpg'})` }} />
      <h3 className="mt-3 font-semibold">{name}</h3>
      <div className="flex items-center justify-between mt-2">
        <div className="text-sm text-gray-300">${price.toFixed(2)}</div>
        <button
          onClick={() => add({ id, name, price, img }, 1)}
          className="px-3 py-1 rounded bg-red-600 text-white text-sm hover:bg-red-500"
        >
          Add to cart
        </button>
      </div>
    </div>
  );
}
