'use client';

import { Icon as IconifyIcon } from '@iconify/react';

interface IconProps {
  icon: string;
  className?: string;
  width?: string | number;
  height?: string | number;
}

/**
 * 统一的图标组件，使用 Iconify
 * 图标库：https://icon-sets.iconify.design/
 */
export const Icon: React.FC<IconProps> = ({
  icon,
  className = '',
  width = '1em',
  height = '1em',
}) => {
  return (
    <IconifyIcon
      icon={icon}
      className={className}
      width={width}
      height={height}
    />
  );
};

export default Icon;

