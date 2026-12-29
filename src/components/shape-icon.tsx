import { Icon, type IconName } from '@/components/icon';
import { softShape } from '@/lib/shapes';

const SHAPES = {
  cookie: softShape(8, 4),
  clover: softShape(4, 9),
  flower: softShape(6, 6),
  sun: softShape(12, 3),
};

export type ShapeName = keyof typeof SHAPES;
export type Tone = 'strong' | 'soft' | 'sky' | 'grey';

export function Shape({ name, className }: { name: ShapeName; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={className}>
      <path d={SHAPES[name]} />
    </svg>
  );
}

interface ShapeIconProps {
  icon: IconName;
  shape: ShapeName;
  tone?: Tone;
  /** Animates the shape and leaves the icon upright. */
  shapeClassName?: string;
}

/** An icon on one of the soft shapes of Material 3. */
export function ShapeIcon({ icon, shape, tone = 'strong', shapeClassName }: ShapeIconProps) {
  return (
    <span className="shape" data-tone={tone} aria-hidden="true">
      <Shape name={shape} className={shapeClassName} />
      <Icon name={icon} />
    </span>
  );
}
