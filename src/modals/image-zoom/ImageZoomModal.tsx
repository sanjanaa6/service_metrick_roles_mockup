import { useState } from "react";
import { X, ZoomIn, ZoomOut } from "lucide-react";

interface ImageZoomModalProps {
  src: string;
  onClose: () => void;
}

const ImageZoomModal = ({ src, onClose }: ImageZoomModalProps) => {
  const [scale, setScale] = useState(1);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });

  // Zoom
  const zoomIn = () => setScale((prev) => Math.min(prev + 0.2, 5));
  const zoomOut = () => setScale((prev) => Math.max(prev - 0.2, 1));

  // Drag
  const startDrag = (e: any) => {
    setDragging(true);
    setStartPos({ x: e.clientX - position.x, y: e.clientY - position.y });
  };

  const onDrag = (e: any) => {
    if (dragging) {
      setPosition({
        x: e.clientX - startPos.x,
        y: e.clientY - startPos.y,
      });
    }
  };

  const endDrag = () => setDragging(false);

  return (
    <div
      className="fixed inset-0 bg-black/80 flex items-center justify-center z-[99999]"
      onMouseMove={onDrag}
      onMouseUp={endDrag}
      onMouseLeave={endDrag}
       onWheel={(e) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.1 : 0.1; 
    setScale((prev) => Math.min(Math.max(prev + delta, 1), 5));
  }}
    >
      {/* Close Button */}
      <button
        onClick={onClose}
        className="absolute top-5 right-5 bg-white rounded-full p-2 shadow z-[999999] cursor-pointer"
      >
        <X size={20} />
      </button>

      {/* Zoom Controls */}
      <div className="absolute top-5 left-5 flex gap-3 ">
        <button
          onClick={zoomIn}
          className="p-2 bg-white rounded-full shadow flex items-center justify-center z-[999999] cursor-pointer"
        >
          <ZoomIn size={20} />
        </button>
        <button
          onClick={zoomOut}
          className="p-2 bg-white rounded-full shadow flex items-center justify-center z-[999999] cursor-pointer"
        >
          <ZoomOut size={20} />
        </button>
      </div>

      {/* Image Viewer */}
      <div
        className="relative cursor-grab active:cursor-grabbing"
        onMouseDown={startDrag}
      >
        <img
          src={src}
          alt="zoomed"
          style={{
            transform: `translate(${position.x}px, ${position.y}px) scale(${scale})`,
            transition: dragging ? "none" : "transform 0.2s ease",
          }}
          className="max-h-[90vh] max-w-[90vw] select-none z-[10]"
          draggable={false}
        />
      </div>
    </div>
  );
};

export default ImageZoomModal;
