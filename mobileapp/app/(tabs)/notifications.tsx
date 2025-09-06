import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, SafeAreaView, StatusBar } from 'react-native';
import GradientBackground from '@/components/ui/GradientBackground';
import { Colors } from '@/constants/Colors';

interface Notification {
  id: string;
  type: 'trade' | 'copy' | 'system' | 'follow';
  title: string;
  message: string;
  time: string;
  read: boolean;
  traderName?: string;
  profit?: number;
}

const mockNotifications: Notification[] = [
  {
    id: '1',
    type: 'trade',
    title: 'Trade Copied Successfully',
    message: 'Your copy trade of BTC/USDT has been executed',
    time: '2 min ago',
    read: false,
    traderName: 'CryptoPro',
    profit: 2.5,
  },
  {
    id: '2',
    type: 'copy',
    title: 'New Follower',
    message: 'JohnDoe started following your trades',
    time: '15 min ago',
    read: false,
    traderName: 'JohnDoe',
  },
  {
    id: '3',
    type: 'system',
    title: 'Account Verified',
    message: 'Your account has been successfully verified',
    time: '1 hour ago',
    read: true,
  },
  {
    id: '4',
    type: 'trade',
    title: 'Profit Target Reached',
    message: 'Your ETH/USDT position reached 5% profit',
    time: '2 hours ago',
    read: true,
    profit: 5.0,
  },
  {
    id: '5',
    type: 'follow',
    title: 'Trending Trader',
    message: 'CryptoWhale is trending with 85% win rate',
    time: '3 hours ago',
    read: true,
    traderName: 'CryptoWhale',
  },
  {
    id: '6',
    type: 'system',
    title: 'Welcome to SwipeAlpha',
    message: 'Start discovering profitable trades and copy them instantly',
    time: '1 day ago',
    read: true,
  },
];

const NotificationScreen = () => {
  const [notifications, setNotifications] = useState<Notification[]>(mockNotifications);

  const markAsRead = (id: string) => {
    setNotifications(prev =>
      prev.map(notification =>
        notification.id === id ? { ...notification, read: true } : notification
      )
    );
  };

  const markAllAsRead = () => {
    setNotifications(prev =>
      prev.map(notification => ({ ...notification, read: true }))
    );
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'trade':
        return '📈';
      case 'copy':
        return '👥';
      case 'system':
        return '🔔';
      case 'follow':
        return '⭐';
      default:
        return '📢';
    }
  };

  const renderNotification = ({ item }: { item: Notification }) => (
    <TouchableOpacity
      style={[
        styles.notificationItem,
        !item.read && styles.unreadNotification
      ]}
      onPress={() => markAsRead(item.id)}
      activeOpacity={0.7}
    >
      <View style={styles.notificationIcon}>
        <Text style={styles.iconText}>{getNotificationIcon(item.type)}</Text>
      </View>
      
      <View style={styles.notificationContent}>
        <View style={styles.notificationHeader}>
          <Text style={styles.notificationTitle}>{item.title}</Text>
          <Text style={styles.notificationTime}>{item.time}</Text>
        </View>
        
        <Text style={styles.notificationMessage}>{item.message}</Text>
        
        {item.traderName && (
          <Text style={styles.traderName}>@{item.traderName}</Text>
        )}
        
        {item.profit && (
          <View style={styles.profitContainer}>
            <Text style={[styles.profitText, { color: item.profit >= 0 ? '#10b981' : '#ef4444' }]}>
              {item.profit >= 0 ? '+' : ''}{item.profit}%
            </Text>
          </View>
        )}
      </View>
      
      {!item.read && <View style={styles.unreadDot} />}
    </TouchableOpacity>
  );

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <GradientBackground style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="light-content" />
        
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Notifications</Text>
          {unreadCount > 0 && (
            <TouchableOpacity onPress={markAllAsRead} style={styles.markAllButton}>
              <Text style={styles.markAllText}>Mark all read</Text>
            </TouchableOpacity>
          )}
        </View>

        <FlatList
          data={notifications}
          renderItem={renderNotification}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
        />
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
    borderBottomWidth: 1,
    borderBottomColor: Colors.brand.whiteOpacity10,
  },
  headerTitle: {
    color: Colors.brand.white,
    fontSize: 24,
    fontWeight: 'bold',
  },
  markAllButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: Colors.brand.primary + '20',
    borderRadius: 8,
  },
  markAllText: {
    color: Colors.brand.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  listContainer: {
    paddingVertical: 8,
  },
  notificationItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.brand.whiteOpacity10,
  },
  unreadNotification: {
    backgroundColor: Colors.brand.primary + '08',
  },
  notificationIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.brand.whiteOpacity10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  iconText: {
    fontSize: 18,
  },
  notificationContent: {
    flex: 1,
  },
  notificationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  notificationTitle: {
    color: Colors.brand.white,
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
  },
  notificationTime: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 12,
    marginLeft: 8,
  },
  notificationMessage: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 4,
  },
  traderName: {
    color: Colors.brand.primary,
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 4,
  },
  profitContainer: {
    alignSelf: 'flex-start',
  },
  profitText: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.brand.primary,
    marginLeft: 8,
    marginTop: 4,
  },
});

export default NotificationScreen;
