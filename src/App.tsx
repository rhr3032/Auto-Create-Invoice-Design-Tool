import React, { useState } from 'react';  // <-- import useState here
import { InvoiceGenerator } from '../components/InvoiceGenerator';
import reactLogo from './assets/react.svg';
import viteLogo from '/vite.svg';
import '../src/App.css';

function App() {
  const [count, setCount] = useState(0);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50/30 to-indigo-50/40">
      {/* iOS-style Background Effects */}
      <div className="fixed inset-0 bg-white/60 backdrop-blur-3xl -z-10"></div>
      <div className="fixed inset-0 bg-gradient-to-br from-blue-500/5 via-transparent to-indigo-500/5 -z-10"></div>

      {/* Example content: render InvoiceGenerator */}
      <main className="relative z-10 p-4">
        <InvoiceGenerator />
        {/* If you want, you can use count and setCount here */}
      </main>
    </div>
  );
}

export default App;
