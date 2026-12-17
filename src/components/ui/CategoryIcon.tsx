import {
  Backpack,
  Compass,
  Cpu,
  Fuel,
  Package,
  Plane,
  Radar,
  Radio,
  Shield,
  Truck,
  Users,
  Wrench,
} from 'lucide-react';
import type { CategoryIconId } from '../../contracts/erp';

interface CategoryIconProps {
  icon: CategoryIconId;
  size?: number;
  className?: string;
}

export function CategoryIcon({ icon, size = 16, className = '' }: CategoryIconProps) {
  const props = { size, strokeWidth: 2, className: `shrink-0 ${className}`.trim() };
  switch (icon) {
    case 'truck':
      return <Truck {...props} />;
    case 'shield':
      return <Shield {...props} />;
    case 'plane':
      return <Plane {...props} />;
    case 'radar':
      return <Radar {...props} />;
    case 'users':
      return <Users {...props} />;
    case 'backpack':
      return <Backpack {...props} />;
    case 'cpu':
      return <Cpu {...props} />;
    case 'fuel':
      return <Fuel {...props} />;
    case 'package':
      return <Package {...props} />;
    case 'wrench':
      return <Wrench {...props} />;
    case 'radio':
      return <Radio {...props} />;
    case 'compass':
      return <Compass {...props} />;
    default:
      return <Package {...props} />;
  }
}
