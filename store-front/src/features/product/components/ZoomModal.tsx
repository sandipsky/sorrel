import { Modal } from '@/components/ui';
import type { IImage } from '@/types';
import { resized } from '../product.utils';
import './ZoomModal.scss';

export interface IZoomModalProps {
  open: boolean;
  onClose: () => void;
  image: IImage | undefined;
  alt: string;
}

/** The mockup's `.modal--zoom`: the photo full screen, larger. Clicking the photo closes it. */
export const ZoomModal = ({ open, onClose, image, alt }: IZoomModalProps) => (
  <Modal open={open} onClose={onClose} title="Zoomed product image" className="zoom-modal" bodyClassName="zoom-modal-body">
    {image && (
      <button type="button" className="zoom-modal-image" onClick={onClose} aria-label="Close zoom">
        <img src={resized(image.url, 1800, 2250)} alt={alt} />
      </button>
    )}
  </Modal>
);
