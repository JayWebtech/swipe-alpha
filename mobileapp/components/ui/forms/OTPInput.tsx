import React, { useState, useRef, useEffect } from 'react';
import { View, TextInput, StyleSheet, ViewStyle } from 'react-native';
import { Colors } from '@/constants/Colors';

interface OTPInputProps {
  length?: number;
  onComplete: (otp: string) => void;
  onChange?: (otp: string) => void;
  containerStyle?: ViewStyle;
  cellStyle?: ViewStyle;
  autoFocus?: boolean;
}

const OTPInput: React.FC<OTPInputProps> = ({
  length = 6,
  onComplete,
  onChange,
  containerStyle,
  cellStyle,
  autoFocus = true,
}) => {
  const [otp, setOtp] = useState<string[]>(new Array(length).fill(''));
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRefs = useRef<TextInput[]>([]);

  useEffect(() => {
    if (autoFocus && inputRefs.current[0]) {
      inputRefs.current[0].focus();
    }
  }, [autoFocus]);

  const handleChange = (text: string, index: number) => {
    const newOtp = [...otp];
    newOtp[index] = text;
    setOtp(newOtp);

    const otpString = newOtp.join('');
    onChange?.(otpString);

    if (text !== '') {
      // Move to next input
      if (index < length - 1) {
        inputRefs.current[index + 1]?.focus();
        setActiveIndex(index + 1);
      } else {
        // All inputs filled
        inputRefs.current[index]?.blur();
        setActiveIndex(-1);
        if (otpString.length === length) {
          onComplete(otpString);
        }
      }
    }
  };

  const handleKeyPress = (key: string, index: number) => {
    if (key === 'Backspace') {
      if (otp[index] === '' && index > 0) {
        // Move to previous input
        inputRefs.current[index - 1]?.focus();
        setActiveIndex(index - 1);
      } else {
        // Clear current input
        const newOtp = [...otp];
        newOtp[index] = '';
        setOtp(newOtp);
        onChange?.(newOtp.join(''));
      }
    }
  };

  const handleFocus = (index: number) => {
    setActiveIndex(index);
  };

  const handleBlur = () => {
    setActiveIndex(-1);
  };

  return (
    <View style={[styles.container, containerStyle]}>
      {otp.map((digit, index) => (
        <TextInput
          key={index}
          ref={(ref) => {
            if (ref) {
              inputRefs.current[index] = ref;
            }
          }}
          style={[
            styles.cell,
            activeIndex === index && styles.activeCell,
            digit !== '' && styles.filledCell,
            cellStyle,
          ]}
          value={digit}
          onChangeText={(text) => handleChange(text.slice(-1), index)}
          onKeyPress={({ nativeEvent }) => handleKeyPress(nativeEvent.key, index)}
          onFocus={() => handleFocus(index)}
          onBlur={handleBlur}
          keyboardType="numeric"
          maxLength={1}
          selectTextOnFocus
          textAlign="center"
          placeholderTextColor={Colors.brand.whiteOpacity60}
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  cell: {
    flex: 1,
    height: 56,
    borderWidth: 1.5,
    borderColor: Colors.brand.whiteOpacity10,
    borderRadius: 12,
    color: Colors.brand.white,
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  activeCell: {
    borderColor: Colors.brand.primary,
    backgroundColor: Colors.brand.primary + '10',
  },
  filledCell: {
    borderColor: Colors.brand.primary,
    backgroundColor: Colors.brand.primary + '20',
  },
});

export default OTPInput;
