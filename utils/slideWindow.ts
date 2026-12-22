type SlideEvent = 'select' | 'settle' | 'pointerDown';

type Carousel = {
  selectedScrollSnap: () => number;
  on: (event: SlideEvent, handler: () => void) => unknown;
  off: (event: SlideEvent, handler: () => void) => unknown;
};

/** Meldet, um welche Folie herum Nachbarn aufgebaut werden sollen. */
export function trackSlideWindow(carousel: Carousel, onIndex: (index: number) => void) {
  const report = () => onIndex(carousel.selectedScrollSnap());
  // Nicht bei 'select': Das feuert beim Loslassen, und der Aufbau eines Rezepts ließe das Gleiten stocken.
  // 'pointerDown' deckt schnelles Weiterwischen ab, bevor das Karussell steht.
  carousel.on('settle', report);
  carousel.on('pointerDown', report);
  report();
  return () => {
    carousel.off('settle', report);
    carousel.off('pointerDown', report);
  };
}
