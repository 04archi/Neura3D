// src/DrawingBoard.js
import { useRef, useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  FaPen, FaPencilAlt, FaEraser, FaUndo, FaRedo, FaTrash,
  FaSquare, FaCircle, FaFont, FaSearchPlus, FaSearchMinus, FaTh
} from 'react-icons/fa';
import { TbRectangle, TbTriangle } from 'react-icons/tb';
import { MdOutlineRoundedCorner } from 'react-icons/md';

export default function DrawingBoard({ onLogout }) {
  const canvasRef = useRef(null);
  const [tool, setTool] = useState('pen');
  const [color, setColor] = useState('#000000');
  const [fillColor, setFillColor] = useState('#ffffff');
  const [strokeWidth, setStrokeWidth] = useState(3);
  const [fillEnabled, setFillEnabled] = useState(false);
  const [fontSize, setFontSize] = useState(20);
  const [fontStyle, setFontStyle] = useState({ bold: false, italic: false });
  const [isDrawing, setIsDrawing] = useState(false);
  const [startPos, setStartPos] = useState(null);
  const [currentShape, setCurrentShape] = useState(null);
  const [history, setHistory] = useState([]);
  const [historyStep, setHistoryStep] = useState(-1);
  const [textInput, setTextInput] = useState('');
  const [showTextBox, setShowTextBox] = useState(false);
  const [textPos, setTextPos] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [showGrid, setShowGrid] = useState(true);
  const [selectedShape, setSelectedShape] = useState(null);
  const [shapes, setShapes] = useState([]);
  const navigate = useNavigate();

  // Save history
  const saveToHistory = () => {
    const data = { shapes: [...shapes] };
    const newHistory = history.slice(0, historyStep + 1);
    newHistory.push(data);
    setHistory(newHistory);
    setHistoryStep(newHistory.length - 1);
  };

  const undo = () => {
    if (historyStep > 0) {
      setHistoryStep(historyStep - 1);
      setShapes(history[historyStep - 1].shapes);
    }
  };

  const redo = () => {
    if (historyStep < history.length - 1) {
      setHistoryStep(historyStep + 1);
      setShapes(history[historyStep + 1].shapes);
    }
  };

  const getCoords = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY
    };
  };

  const redraw = () => {
    const ctx = canvasRef.current.getContext('2d');
    ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
    if (showGrid) drawGrid(ctx);

    shapes.forEach(shape => {
      ctx.strokeStyle = shape.color;
      ctx.fillStyle = shape.fillColor || '#ffffff';
      ctx.lineWidth = shape.strokeWidth;
      ctx.beginPath();

      if (shape.type === 'free') {
        shape.points.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
        ctx.stroke();
      } else if (shape.type === 'text') {
        ctx.font = `${shape.fontStyle.bold ? 'bold ' : ''}${shape.fontStyle.italic ? 'italic ' : ''}${shape.fontSize}px Arial`;
        ctx.fillText(shape.text, shape.x, shape.y);
      } else {
        drawShape(ctx, shape);
        if (shape.fillEnabled) ctx.fill();
        ctx.stroke();
      }

      if (selectedShape === shape.id) drawHandles(ctx, shape);
    });

    // Draw current shape being created
    if (currentShape) {
      ctx.strokeStyle = color;
      ctx.fillStyle = fillColor;
      ctx.lineWidth = strokeWidth;
      ctx.beginPath();
      drawShape(ctx, currentShape);
      if (fillEnabled) ctx.fill();
      ctx.stroke();
    }
  };

  const drawGrid = (ctx) => {
    ctx.strokeStyle = '#f3f4f6';
    ctx.lineWidth = 1;
    for (let i = 0; i < canvasRef.current.width; i += 50) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, canvasRef.current.height); ctx.stroke();
    }
    for (let i = 0; i < canvasRef.current.height; i += 50) {
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(canvasRef.current.width, i); ctx.stroke();
    }
  };

  const drawShape = (ctx, shape) => {
    const { x, y, w, h } = shape;
    if (shape.type === 'line') {
      ctx.moveTo(x, y);
      ctx.lineTo(x + w, y + h);
    } else if (shape.type === 'rectangle') {
      ctx.rect(x, y, w, h);
    } else if (shape.type === 'rounded') {
      const r = 20;
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    } else if (shape.type === 'circle') {
      ctx.arc(x + w/2, y + h/2, w/2, 0, Math.PI * 2);
    } else if (shape.type === 'triangle') {
      ctx.moveTo(x + w/2, y);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x, y + h);
      ctx.closePath();
    }
  };

  const drawHandles = (ctx, shape) => {
    ctx.fillStyle = '#ef4444';
    const handles = [
      { x: shape.x, y: shape.y },
      { x: shape.x + shape.w, y: shape.y },
      { x: shape.x + shape.w, y: shape.y + shape.h },
      { x: shape.x, y: shape.y + shape.h }
    ];
    handles.forEach(h => {
      ctx.beginPath();
      ctx.arc(h.x, h.y, 6, 0, Math.PI * 2);
      ctx.fill();
    });
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Initial save
    saveToHistory();

    const start = (e) => {
      const pos = getCoords(e);

      if (tool === 'text') {
        setTextPos(pos);
        setShowTextBox(true);
        return;
      }

      // Check if clicking on a shape
      const clicked = shapes.slice().reverse().find(s => isPointInShape(pos, s));
      if (clicked && !isDrawing) {
        setSelectedShape(clicked.id);
        setIsDrawing(true);
        setStartPos({ x: pos.x, y: pos.y, shape: clicked });
        return;
      }

      setIsDrawing(true);
      setStartPos(pos);
      setCurrentShape(null);

      if (tool === 'pen' || tool === 'pencil') {
        const newPath = { id: Date.now(), type: 'free', points: [pos], color, strokeWidth };
        setCurrentShape(newPath);
      } else if (tool !== 'eraser') {
        const newShape = {
          id: Date.now(),
          type: tool,
          x: pos.x,
          y: pos.y,
          w: 0,
          h: 0,
          color,
          fillColor,
          strokeWidth,
          fillEnabled
        };
        setCurrentShape(newShape);
      }
    };

    const draw = (e) => {
      if (!isDrawing) return;
      const pos = getCoords(e);

      if (selectedShape) {
        const shape = shapes.find(s => s.id === selectedShape);
        const dx = pos.x - startPos.x;
        const dy = pos.y - startPos.y;

        setShapes(prev => prev.map(s => s.id === selectedShape ? {
          ...s,
          x: s.x + dx,
          y: s.y + dy
        } : s));
        setStartPos({ x: pos.x, y: pos.y });
        redraw();
        return;
      }

      if (currentShape) {
        if (currentShape.type === 'free') {
          currentShape.points.push(pos);
        } else {
          currentShape.w = pos.x - currentShape.x;
          currentShape.h = pos.y - currentShape.y;
        }
        redraw();
      }
    };

    const stop = () => {
      if (!isDrawing) return;
      setIsDrawing(false);

      if (currentShape) {
        if (currentShape.type === 'free' && currentShape.points.length > 1) {
          setShapes(prev => [...prev, currentShape]);
        } else if (currentShape.type !== 'free' && currentShape.w !== 0 && currentShape.h !== 0) {
          setShapes(prev => [...prev, {
            ...currentShape,
            x: Math.min(currentShape.x, currentShape.x + currentShape.w),
            y: Math.min(currentShape.y, currentShape.y + currentShape.h),
            w: Math.abs(currentShape.w),
            h: Math.abs(currentShape.h)
          }]);
        }
        setCurrentShape(null);
        saveToHistory();
      }
    };

    const isPointInShape = (p, shape) => {
      if (!shape.w || !shape.h) return false;
      const x = Math.min(shape.x, shape.x + shape.w);
      const y = Math.min(shape.y, shape.y + shape.h);
      const w = Math.abs(shape.w);
      const h = Math.abs(shape.h);
      return p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h;
    };

    canvas.addEventListener('mousedown', start);
    canvas.addEventListener('mousemove', draw);
    canvas.addEventListener('mouseup', stop);

    return () => {
      canvas.removeEventListener('mousedown', start);
      canvas.removeEventListener('mousemove', draw);
      canvas.removeEventListener('mouseup', stop);
    };
  }, [tool, color, fillColor, strokeWidth, fillEnabled, isDrawing, startPos, selectedShape, currentShape]);

  useEffect(() => {
    redraw();
  }, [shapes, currentShape, zoom, showGrid]);

  const clear = () => {
    setShapes([]);
    setCurrentShape(null);
    redraw();
    saveToHistory();
  };

  const download = () => {
    const url = canvasRef.current.toDataURL('image/jpeg', 0.95);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'neura3d-sketch.jpg';
    a.click();
  };

  const addText = () => {
    if (!textInput.trim()) return;
    setShapes(prev => [...prev, {
      id: Date.now(),
      type: 'text',
      text: textInput,
      x: textPos.x,
      y: textPos.y,
      color,
      fontSize,
      fontStyle
    }]);
    setShowTextBox(false);
    setTextInput('');
    saveToHistory();
  };

  const tools = [
    { id: 'pen', icon: <FaPen /> },
    { id: 'pencil', icon: <FaPencilAlt /> },
    { id: 'eraser', icon: <FaEraser /> },
    { id: 'line', icon: <TbRectangle style={{ transform: 'rotate(45deg)' }} /> },
    { id: 'rectangle', icon: <FaSquare /> },
    { id: 'rounded', icon: <MdOutlineRoundedCorner /> },
    { id: 'circle', icon: <FaCircle /> },
    { id: 'triangle', icon: <TbTriangle /> },
    { id: 'text', icon: <FaFont /> },
  ];

  return (
    <div className="flex h-screen text-white bg-black">
      {/* Toolbar */}
      <aside className="flex flex-col items-center w-20 p-3 space-y-3 bg-gray-900 border-r border-gray-800">
        {tools.map(t => (
          <button
            key={t.id}
            onClick={() => { setTool(t.id); setSelectedShape(null); }}
            className={`p-3 rounded-lg ${tool === t.id ? 'bg-red-600' : 'bg-gray-800 hover:bg-gray-700'}`}
          >
            {t.icon}
          </button>
        ))}
        <div className="w-full h-px my-2 bg-gray-700"></div>
        <button onClick={undo} className="p-3 bg-gray-800 rounded-lg hover:bg-gray-700"><FaUndo /></button>
        <button onClick={redo} className="p-3 bg-gray-800 rounded-lg hover:bg-gray-700"><FaRedo /></button>
        <button onClick={clear} className="p-3 bg-red-600 rounded-lg"><FaTrash /></button>
        <button onClick={() => setShowGrid(!showGrid)} className="p-3 bg-gray-800 rounded-lg hover:bg-gray-700"><FaTh /></button>
      </aside>

      {/* Properties */}
      <aside className="w-64 p-4 space-y-4 bg-gray-900 border-r border-gray-800">
        <h3 className="text-sm font-bold text-red-600">Properties</h3>
        <input type="color" value={color} onChange={e => setColor(e.target.value)} className="w-full h-10 rounded" />
        <input type="color" value={fillColor} onChange={e => setFillColor(e.target.value)} className="w-full h-10 rounded" />
        <div>
          <label className="text-xs text-gray-400">Stroke: {strokeWidth}px</label>
          <input type="range" min="1" max="30" value={strokeWidth} onChange={e => setStrokeWidth(e.target.value)} className="w-full" />
        </div>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={fillEnabled} onChange={e => setFillEnabled(e.target.checked)} />
          <span className="text-sm">Fill</span>
        </label>
        <div className="flex items-center gap-2">
          <button onClick={() => setZoom(z => Math.max(0.5, z - 0.1))} className="p-2 bg-gray-800 rounded"><FaSearchMinus /></button>
          <span className="text-sm">{Math.round(zoom * 100)}%</span>
          <button onClick={() => setZoom(z => Math.min(2, z + 0.1))} className="p-2 bg-gray-800 rounded"><FaSearchPlus /></button>
        </div>
      </aside>

      {/* Canvas */}
      <main className="flex flex-col flex-1 p-4">
        <div className="flex items-center justify-between mb-3">
          <button onClick={() => navigate('/workspace')} className="px-4 py-2 bg-gray-800 rounded-lg hover:bg-gray-700">Back</button>
          <div className="flex gap-3">
            <button onClick={onLogout} className="px-4 py-2 bg-gray-800 rounded-lg hover:bg-gray-700">Logout</button>
            <motion.button onClick={download} className="px-6 py-2 font-bold text-white bg-red-600 rounded-lg" whileTap={{ scale: 0.95 }}>
              Generate 3D
            </motion.button>
          </div>
        </div>
        <div className="flex-1 overflow-hidden bg-white shadow-2xl rounded-xl">
          <canvas
            ref={canvasRef}
            width={1200}
            height={680}
            className="block w-full h-full"
            style={{ transform: `scale(${zoom})`, transformOrigin: 'top left' }}
          />
        </div>
      </main>

      {/* Text Modal */}
      {showTextBox && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50" onClick={() => setShowTextBox(false)}>
          <div className="p-6 bg-gray-900 border border-red-600 rounded-xl" onClick={e => e.stopPropagation()}>
            <input
              type="text"
              value={textInput}
              onChange={e => setTextInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && addText()}
              placeholder="Enter text..."
              className="w-64 p-3 mb-3 text-white bg-gray-800 rounded-lg"
              autoFocus
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowTextBox(false)} className="px-4 py-2 bg-gray-700 rounded">Cancel</button>
              <button onClick={addText} className="px-4 py-2 text-white bg-red-600 rounded">Add</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}