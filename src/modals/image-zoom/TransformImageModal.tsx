import {
  TransformWrapper,
  TransformComponent,
  useControls,
} from "react-zoom-pan-pinch";
import { X, ZoomIn, ZoomOut, RotateCcw } from "lucide-react";

const Controls = ({ onClose }: { onClose?: () => void }) => {
  const { zoomIn, zoomOut, resetTransform } = useControls();

  return (
    <div className="absolute top-4 left-4 z-10 flex gap-2">
      <button
        onClick={() => zoomIn()}
        className="bg-white/80 hover:bg-white p-2 rounded-md shadow-md"
        title="Zoom In"
      >
        <ZoomIn size={20} />
      </button>
      <button
        onClick={() => zoomOut()}
        className="bg-white/80 hover:bg-white p-2 rounded-md shadow-md"
        title="Zoom Out"
      >
        <ZoomOut size={20} />
      </button>
      <button
        onClick={() => resetTransform()}
        className="bg-white/80 hover:bg-white p-2 rounded-md shadow-md"
        title="Reset"
      >
        <RotateCcw size={20} />
      </button>
      {onClose && (
        <button
          onClick={onClose}
          className="bg-white/80 hover:bg-white p-2 rounded-md shadow-md ml-4"
          title="Close"
        >
          <X size={20} />
        </button>
      )}
    </div>
  );
};

export const ImageDetailsModal = ({
  image_src,
  onClose,
}: {
  image_src: string;
  onClose?: () => void;
}) => {
  return (
    <div className="relative h-full w-full bg-black">
      <TransformWrapper
        initialScale={1}
        initialPositionX={0}
        initialPositionY={0}
      >
        {() => (
          <>
            <Controls onClose={onClose} />
            <TransformComponent
              wrapperClass="!w-full !h-full"
              contentClass="!w-full !h-full"
            >
              <img
                src={image_src}
                alt="Damage preview"
                className="w-full h-full object-contain"
              />
            </TransformComponent>
          </>
        )}
      </TransformWrapper>
    </div>
  );
};
