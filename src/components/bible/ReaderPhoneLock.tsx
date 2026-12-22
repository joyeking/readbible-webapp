import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Lock, LockOpen } from 'lucide-react';
import { getLockPosition } from '../../lib/readerLockPosition.js';

const dragThreshold = 8;
const keyboardStep = 24;

interface LockDrag {
  pointerId: number;
  startX: number;
  startY: number;
  area: DOMRect;
  button: DOMRect;
}

export function ReaderPhoneLock({ locked, onToggle }: { locked: boolean; onToggle: () => void }) {
  const areaRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<LockDrag | null>(null);
  const didDrag = useRef(false);
  const [position, setPosition] = useState({ x: 100, y: 100 });

  function startDrag(event: PointerEvent<HTMLButtonElement>) {
    if (!areaRef.current || !event.isPrimary || event.button !== 0) return;
    didDrag.current = false;
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      area: areaRef.current.getBoundingClientRect(),
      button: event.currentTarget.getBoundingClientRect(),
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveDrag(event: PointerEvent<HTMLButtonElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!didDrag.current && Math.hypot(dx, dy) < dragThreshold) return;
    didDrag.current = true;
    setPosition(getLockPosition(drag.area, drag.button, drag.button.left + dx, drag.button.top + dy));
  }

  function endDrag(event: PointerEvent<HTMLButtonElement>) {
    if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null;
  }

  function moveWithKeyboard(event: KeyboardEvent<HTMLButtonElement>) {
    const { key } = event;
    if (!areaRef.current || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(key)) return;
    event.preventDefault();
    event.stopPropagation();
    const dx = Number(key === 'ArrowRight') - Number(key === 'ArrowLeft');
    const dy = Number(key === 'ArrowDown') - Number(key === 'ArrowUp');
    const button = event.currentTarget.getBoundingClientRect();
    setPosition(getLockPosition(
      areaRef.current.getBoundingClientRect(), button,
      button.left + dx * keyboardStep, button.top + dy * keyboardStep,
    ));
  }

  return (
    <div className='reader-phone-lock-area' ref={areaRef}>
      <button
        type='button'
        className={`reader-phone-lock-btn ${locked ? 'is-locked' : ''}`}
        style={{ left: `${position.x}%`, top: `${position.y}%`, transform: `translate(-${position.x}%, -${position.y}%)` }}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={moveDrag}
        onPointerCancel={endDrag}
        onLostPointerCapture={endDrag}
        onKeyDown={moveWithKeyboard}
        onClick={event => {
          if (event.detail === 0 || !didDrag.current) onToggle();
          didDrag.current = false;
        }}
        aria-pressed={locked}
        aria-label={locked ? 'Unlock reading navigation' : 'Lock reading navigation hidden'}
        aria-description='Drag to move, or use the arrow keys while focused.'
        title={locked ? 'Unlock navigation; drag to move' : 'Keep navigation hidden; drag to move'}
      >
        {locked ? <LockOpen size={17} aria-hidden='true' /> : <Lock size={17} aria-hidden='true' />}
        <span>{locked ? 'Unlock' : 'Lock reading'}</span>
      </button>
    </div>
  );
}
