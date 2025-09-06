import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, SafeAreaView, StatusBar, TouchableOpacity } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import GradientBackground from '@/components/ui/GradientBackground';
import { PrimaryButton, IconButton } from '@/components/ui/buttons';
import { OTPInput } from '@/components/ui/forms';
import { Colors } from '@/constants/Colors';
import { showFlashMessage } from '@/utils/flashMessage';

const OTPScreen = () => {
  const { email } = useLocalSearchParams<{ email: string }>();
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [timer, setTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      setTimer((prev) => {
        if (prev <= 1) {
          setCanResend(true);
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  const handleOTPComplete = (otpValue: string) => {
    setOtp(otpValue);
  };

  const handleVerify = async () => {
    if (otp.length !== 6) {
      showFlashMessage.error('Invalid OTP', 'Please enter the complete 6-digit code');
      return;
    }

    setLoading(true);

    // Simulate API call
    setTimeout(() => {
      setLoading(false);
      
      // Simulate success/failure
      if (otp === '123456') {
        showFlashMessage.success('Success!', 'Account verified successfully');
        setTimeout(() => {
          router.replace('/(tabs)');
        }, 1500);
      } else {
        showFlashMessage.error('Invalid OTP', 'Please check the code and try again');
      }
    }, 1500);
  };

  const handleResend = async () => {
    setResendLoading(true);
    
    // Simulate API call
    setTimeout(() => {
      setResendLoading(false);
      setCanResend(false);
      setTimer(60);
      
      // Restart timer
      const interval = setInterval(() => {
        setTimer((prev) => {
          if (prev <= 1) {
            setCanResend(true);
            clearInterval(interval);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      
      showFlashMessage.info('Code Sent', 'A new verification code has been sent to your email');
    }, 1000);
  };

  const handleBack = () => {
    router.back();
  };

  const formatTimer = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <GradientBackground style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="light-content" />
        
        <View style={styles.header}>
          <IconButton
            icon="arrow.left"
            onPress={handleBack}
            variant="ghost"
            size={40}
            iconSize={20}
          />
          <Text style={styles.headerTitle}>Verify Email</Text>
          <View style={styles.headerRight} />
        </View>

        <View style={styles.content}>
          <View style={styles.titleSection}>
            <View style={styles.iconContainer}>
              <Text style={styles.iconEmoji}>📧</Text>
            </View>
            
            <Text style={styles.title}>Check your email</Text>
            <Text style={styles.subtitle}>
              We've sent a 6-digit verification code to
            </Text>
            <Text style={styles.email}>{email}</Text>
          </View>

          <View style={styles.otpSection}>
            <OTPInput
              length={6}
              onComplete={handleOTPComplete}
              onChange={setOtp}
              containerStyle={styles.otpContainer}
            />
            
            <Text style={styles.otpHint}>
              Enter the 6-digit code from your email
            </Text>
          </View>

          <View style={styles.actions}>
            <PrimaryButton
              title="Verify & Continue"
              onPress={handleVerify}
              loading={loading}
              disabled={otp.length !== 6}
              icon="checkmark.circle"
              style={styles.verifyButton}
            />

            <View style={styles.resendSection}>
              {!canResend ? (
                <Text style={styles.timerText}>
                  Resend code in {formatTimer(timer)}
                </Text>
              ) : (
                <TouchableOpacity onPress={handleResend} disabled={resendLoading}>
                  <Text style={styles.resendText}>
                    {resendLoading ? 'Sending...' : 'Resend Code'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>
              Didn't receive the code? Check your spam folder or{' '}
              <TouchableOpacity onPress={() => router.back()}>
                <Text style={styles.linkText}>try a different email</Text>
              </TouchableOpacity>
            </Text>
          </View>
        </View>
      </SafeAreaView>
    </GradientBackground>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  headerTitle: {
    color: Colors.brand.white,
    fontSize: 18,
    fontWeight: 'bold',
  },
  headerRight: {
    width: 40,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 20,
  },
  titleSection: {
    alignItems: 'center',
    marginBottom: 40,
  },
  iconContainer: {
    width: 80,
    height: 80,
    backgroundColor: Colors.brand.primary + '20',
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  iconEmoji: {
    fontSize: 36,
  },
  title: {
    color: Colors.brand.white,
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 12,
    textAlign: 'center',
  },
  subtitle: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 8,
  },
  email: {
    color: Colors.brand.primary,
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  otpSection: {
    marginBottom: 40,
  },
  otpContainer: {
    marginBottom: 16,
  },
  otpHint: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 14,
    textAlign: 'center',
  },
  actions: {
    marginBottom: 40,
  },
  verifyButton: {
    marginBottom: 24,
  },
  resendSection: {
    alignItems: 'center',
  },
  timerText: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 14,
    fontWeight: '500',
  },
  resendText: {
    color: Colors.brand.primary,
    fontSize: 16,
    fontWeight: '600',
  },
  footer: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingBottom: 20,
  },
  footerText: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
  },
  linkText: {
    color: Colors.brand.primary,
    fontWeight: '600',
  },
  securityNote: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.brand.whiteOpacity10,
    padding: 16,
    borderRadius: 12,
    maxWidth: '100%',
  },
  securityIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  securityText: {
    flex: 1,
    color: Colors.brand.whiteOpacity60,
    fontSize: 11,
    lineHeight: 16,
  },
});

export default OTPScreen;
