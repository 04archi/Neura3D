// src/Workspace.js
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth } from './firebase';
import { motion } from 'framer-motion';
import { FiPlus } from 'react-icons/fi';

export default function Workspace() {
  const navigate = useNavigate();

  const templates = [
    { name: 'Blank', icon: <FiPlus className="text-4xl text-red-600" />, sketch: null },
    { name: 'Chair', icon: 'Chair', sketch: 'chair' },
    { name: 'Table', icon: 'Table', sketch: 'table' },
    { name: 'Mug', icon: 'Mug', sketch: 'mug' },
    { name: 'Lamp', icon: 'Lamp', sketch: 'lamp' },
    { name: 'Sofa', icon: 'Sofa', sketch: 'sofa' },
    { name: 'Car', icon: 'Car', sketch: 'car' },
    { name: 'Phone', icon: 'Phone', sketch: 'phone' },
    { name: 'Bottle', icon: 'Bottle', sketch: 'bottle' },
  ];

  const openDrawing = (sketch) => {
    navigate('/draw', { state: { preset: sketch } });
  };

  return (
    <div className="min-h-screen p-6 text-white bg-black">
      <header className="flex items-center justify-between mb-10">
        <h1 className="text-3xl font-black text-red-600">Neura3D</h1>
        <button onClick={() => auth.signOut()} className="px-6 py-2 text-red-600 transition border-2 border-red-600 rounded-full hover:bg-red-600 hover:text-white">
          Logout
        </button>
      </header>

      <div className="max-w-4xl mx-auto space-y-12">
        <div>
          <h2 className="mb-4 text-2xl font-bold text-center">Describe your 3D design...</h2>
          <div className="flex gap-3">
            <input placeholder="e.g., Modern chair with curved legs" className="flex-1 p-4 text-white placeholder-gray-500 bg-gray-900 rounded-xl" />
            <button className="px-8 py-4 font-bold text-white transition bg-red-600 rounded-xl hover:bg-red-700">
              Generate 3D
            </button>
          </div>
        </div>

        <div>
          <h2 className="mb-8 text-2xl font-bold text-center">Or Start Drawing</h2>
          <div className="grid grid-cols-3 gap-6 md:grid-cols-4 lg:grid-cols-5">
            {templates.map((t, i) => (
              <motion.div
                key={i}
                whileHover={{ scale: 1.1 }}
                onClick={() => openDrawing(t.sketch)}
                className="p-6 text-center transition bg-gray-900 border border-gray-800 cursor-pointer rounded-2xl hover:border-red-600"
              >
                <div className="mb-2">{t.icon}</div>
                <p className="text-sm">{t.name}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}