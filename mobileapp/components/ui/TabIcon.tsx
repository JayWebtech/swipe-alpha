import React from 'react';
import { Image, ImageSourcePropType } from 'react-native';

interface TabIconProps {
  name: string;
  color: string;
  size?: number;
}

const TabIcon: React.FC<TabIconProps> = ({ name, color, size = 24 }) => {
  const getIconSource = (): ImageSourcePropType => {
    switch (name) {
      case 'house':
        return require('@/assets/images/bottom_nav/house.png');
      case 'discover':
        return require('@/assets/images/bottom_nav/discover.png');
      case 'create':
        return require('@/assets/images/bottom_nav/create.png');
      case 'notifications':
        return require('@/assets/images/bottom_nav/notifications.png');
      case 'portfolio':
        return require('@/assets/images/bottom_nav/portfolio.png');
      case 'profile':
        return require('@/assets/images/bottom_nav/profile.png');
      case 'trade':
        return require('@/assets/images/bottom_nav/trade.png');
      default:
        return require('@/assets/images/bottom_nav/house.png');
    }
  };

  return (
    <Image
      source={getIconSource()}
      style={{
        width: size,
        height: size,
        tintColor: color,
      }}
      resizeMode="contain"
    />
  );
};

export default TabIcon;
