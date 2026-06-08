import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
function App() {
  const [c, setC] = useState(0);
  return React.createElement('button', { onClick: () => setC(c + 1) }, 'count ' + c);
}
createRoot(document.getElementById('app')).render(React.createElement(App));
