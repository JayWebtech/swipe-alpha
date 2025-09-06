import React from 'react';
import { TouchableOpacity, StyleSheet, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { IconSymbol } from '@/components/ui/IconSymbol';
import { Colors } from '@/constants/Colors';

interface IconButtonProps {
  icon: 'house.fill' | 'paperplane.fill' | 'chevron.left.forwardslash.chevron.right' | 'chevron.right' | 'envelope' | 'arrow.left' | 'arrow.right' | 'person' | 'checkmark.circle';
  onPress: () => void;
  disabled?: boolean;
  size?: number;
  iconSize?: number;
  style?: ViewStyle;
  variant?: 'filled' | 'outline' | 'ghost' | 'gradient';
  color?: string;
  backgroundColor?: string;
}

const IconButton: React.FC<IconButtonProps> = ({
  icon,
  onPress,
  disabled = false,
  size = 48,
  iconSize = 24,
  style,
  variant = 'filled',
  color,
  backgroundColor,
}) => {
  const getIconColor = () => {
    if (color) return color;
    if (variant === 'outline' || variant === 'ghost') return Colors.brand.primary;
    return Colors.brand.white;
  };

  const getButtonStyle = () => {
    const baseStyle: any[] = [
      styles.button,
      {
        width: size,
        height: size,
        borderRadius: size / 2,
      }
    ];

    if (style) {
      baseStyle.push(style);
    }

    if (disabled) {
      baseStyle.push(styles.disabled);
    }

    return baseStyle;
  };

  const getBackgroundColor = () => {
    if (backgroundColor) return backgroundColor;
    
    switch (variant) {
      case 'filled':
        return Colors.brand.whiteOpacity10;
      case 'outline':
        return 'transparent';
      case 'ghost':
        return 'transparent';
      default:
        return Colors.brand.whiteOpacity10;
    }
  };

  if (variant === 'gradient') {
    return (
      <TouchableOpacity
        style={getButtonStyle()}
        onPress={onPress}
        disabled={disabled}
        activeOpacity={0.7}
      >
        <LinearGradient
          colors={disabled ? 
            [Colors.brand.whiteOpacity10, Colors.brand.whiteOpacity10] : 
            [Colors.brand.primary, '#02a06b']
          }
          style={[styles.gradient, { borderRadius: size / 2 }]}
        >
          <IconSymbol name={icon} size={iconSize} color={getIconColor()} />
        </LinearGradient>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      style={[
        getButtonStyle(),
        {
          backgroundColor: getBackgroundColor(),
          borderWidth: variant === 'outline' ? 1.5 : 0,
          borderColor: variant === 'outline' ? Colors.brand.primary : 'transparent',
        }
      ]}
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.7}
    >
      <IconSymbol name={icon} size={iconSize} color={getIconColor()} />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  gradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: {
    opacity: 0.6,
  },
});

export default IconButton;
