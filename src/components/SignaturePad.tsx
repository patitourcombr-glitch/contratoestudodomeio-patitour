import React, { useRef, useState, useEffect } from 'react';

interface SignaturePadProps {
  onSave: (data: string) => void;
  onClear: () => void;
}

export const SignaturePad: React.FC<SignaturePadProps> = ({ onSave, onClear }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawingRef = useRef(false);
  const lastPosRef = useRef({ x: 0, y: 0 });
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d', { desynchronized: true });
      if (ctx) {
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.lineWidth = 3.0;
        ctx.strokeStyle = '#134a22';
        ctxRef.current = ctx;
      }
    }
    
    const resizeHandler = () => {
      if (canvas && canvas.parentElement) {
        const parent = canvas.parentElement;
        const tempImage = canvas.toDataURL();
        canvas.width = parent.clientWidth;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.lineJoin = 'round';
          ctx.lineCap = 'round';
          ctx.lineWidth = 3.0;
          ctx.strokeStyle = '#134a22';
          const img = new Image();
          img.onload = () => ctx.drawImage(img, 0, 0);
          img.src = tempImage;
          ctxRef.current = ctx;
        }
      }
    };

    window.addEventListener('resize', resizeHandler);
    resizeHandler();
    return () => window.removeEventListener('resize', resizeHandler);
  }, []);

  const getPos = (e: React.MouseEvent | React.TouchEvent | MouseEvent | TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    
    let clientX, clientY;
    if ('touches' in e) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = (e as MouseEvent).clientX;
      clientY = (e as MouseEvent).clientY;
    }
    
    return {
      x: clientX - rect.left,
      y: clientY - rect.top
    };
  };

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    const pos = getPos(e);
    lastPosRef.current = pos;
    isDrawingRef.current = true;
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawingRef.current || !ctxRef.current) return;
    e.preventDefault();
    
    const pos = getPos(e);
    const ctx = ctxRef.current;

    ctx.beginPath();
    ctx.moveTo(lastPosRef.current.x, lastPosRef.current.y);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
    
    lastPosRef.current = pos;
  };

  const endDrawing = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    const canvas = canvasRef.current;
    if (canvas) {
      onSave(canvas.toDataURL('image/png'));
    }
  };

  const clear = () => {
    const canvas = canvasRef.current;
    const ctx = ctxRef.current;
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    onClear();
  };

  return (
    <div className="w-full flex flex-col gap-2">
      <div className="relative border-2 border-dashed border-gray-200 rounded-3xl bg-white overflow-hidden shadow-inner">
        <canvas
          ref={canvasRef}
          height={200}
          onMouseDown={startDrawing}
          onMouseUp={endDrawing}
          onMouseLeave={endDrawing}
          onMouseMove={draw}
          onTouchStart={startDrawing}
          onTouchEnd={endDrawing}
          onTouchMove={draw}
          className="w-full h-44 cursor-crosshair touch-none"
        />
        <button
          onClick={clear}
          className="absolute top-3 right-3 text-[10px] font-black text-red-500 bg-red-50 px-3 py-1.5 rounded-full hover:bg-red-100 transition-colors uppercase tracking-widest no-print"
        >
          Limpar
        </button>
      </div>
      <p className="text-[10px] text-gray-400 text-center italic font-medium no-print">Use seu dedo ou mouse para assinar no campo acima</p>
    </div>
  );
};
