import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  SafeAreaView,
  StatusBar,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { IconSymbol } from '@/components/ui/IconSymbol';
import GradientBackground from '@/components/ui/GradientBackground';
import { Colors } from '@/constants/Colors';
import { mockUsers, mockTradingPosts } from '@/data/mockData';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// Using the first user as the current user for demo
const currentUser = mockUsers[0];
const userPosts = mockTradingPosts.filter(post => post.user.id === currentUser.id);

export default function ProfileScreen() {
  const [selectedTab, setSelectedTab] = useState<'posts' | 'performance' | 'followers'>('posts');

  const formatNumber = (num: number): string => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  const formatPrice = (price: number): string => {
    if (price >= 1000000) return `$${(price / 1000000).toFixed(2)}M`;
    if (price >= 1000) return `$${(price / 1000).toFixed(1)}K`;
    return `$${price.toFixed(2)}`;
  };

  const renderPostsTab = () => (
    <View style={styles.postsGrid}>
      {userPosts.map((post) => (
        <TouchableOpacity key={post.id} style={styles.postThumbnail}>
          <Image source={{ uri: post.thumbnail }} style={styles.postImage} />
          <LinearGradient
            colors={['transparent', 'rgba(0,0,0,0.8)']}
            style={styles.postOverlay}
          >
            <View style={styles.postStats}>
              <View style={styles.postStat}>
                <IconSymbol name="heart.fill" size={14} color={Colors.brand.white} />
                <Text style={styles.postStatText}>{formatNumber(post.likes)}</Text>
              </View>
              <View style={styles.postStat}>
                <IconSymbol name="play.fill" size={14} color={Colors.brand.white} />
                <Text style={styles.postStatText}>1.2M</Text>
              </View>
            </View>
            <View style={[
              styles.tradeBadge,
              { backgroundColor: post.trade.pnl >= 0 ? Colors.brand.success : Colors.brand.error }
            ]}>
              <Text style={styles.tradeBadgeText}>
                {post.trade.pnl >= 0 ? '+' : ''}{post.trade.pnlPercentage.toFixed(1)}%
              </Text>
            </View>
          </LinearGradient>
        </TouchableOpacity>
      ))}
    </View>
  );

  const renderPerformanceTab = () => (
    <View style={styles.performanceContent}>
      <LinearGradient
        colors={[Colors.brand.primary + '20', Colors.brand.primary + '10']}
        style={styles.performanceCard}
      >
        <Text style={styles.performanceTitle}>Trading Performance</Text>
        
        <View style={styles.performanceGrid}>
          <LinearGradient
            colors={[Colors.brand.primary + '20', Colors.brand.primary + '10']}
            style={styles.performanceItem}
          >
            <Text style={styles.performanceValue}>{formatPrice(currentUser.totalPnL)}</Text>
            <Text style={styles.performanceLabel}>Total P&L</Text>
          </LinearGradient>
          <LinearGradient
            colors={[Colors.brand.primary + '20', Colors.brand.primary + '10']}
            style={styles.performanceItem}
          >
            <Text style={styles.performanceValue}>{currentUser.winRate}%</Text>
            <Text style={styles.performanceLabel}>Win Rate</Text>
          </LinearGradient>
          <LinearGradient
            colors={[Colors.brand.primary + '20', Colors.brand.primary + '10']}
            style={styles.performanceItem}
          >
            <Text style={styles.performanceValue}>{currentUser.totalTrades}</Text>
            <Text style={styles.performanceLabel}>Total Trades</Text>
          </LinearGradient>
          <LinearGradient
            colors={[Colors.brand.primary + '20', Colors.brand.primary + '10']}
            style={styles.performanceItem}
          >
            <Text style={styles.performanceValue}>4.2</Text>
            <Text style={styles.performanceLabel}>Avg Risk/Reward</Text>
          </LinearGradient>
        </View>
      </LinearGradient>

      <LinearGradient
        colors={[Colors.brand.primary + '20', Colors.brand.primary + '10']}
        style={styles.performanceCard}
      >
        <Text style={styles.performanceTitle}>Monthly Performance</Text>
        <View style={styles.monthlyChart}>
          {[
            { month: 'Jan', pnl: 12.5 },
            { month: 'Feb', pnl: -3.2 },
            { month: 'Mar', pnl: 18.7 },
            { month: 'Apr', pnl: 8.9 },
            { month: 'May', pnl: 22.1 },
            { month: 'Jun', pnl: -5.4 },
          ].map((data, index) => (
            <View key={index} style={styles.monthlyBar}>
              <View
                style={[
                  styles.bar,
                  {
                    height: Math.abs(data.pnl) * 3,
                    backgroundColor: data.pnl >= 0 ? Colors.brand.success : Colors.brand.error,
                  },
                ]}
              />
              <Text style={styles.monthLabel}>{data.month}</Text>
              <Text style={[
                styles.monthPnL,
                { color: data.pnl >= 0 ? Colors.brand.success : Colors.brand.error }
              ]}>
                {data.pnl >= 0 ? '+' : ''}{data.pnl}%
              </Text>
            </View>
          ))}
        </View>
      </LinearGradient>
    </View>
  );

  const renderFollowersTab = () => (
    <View style={styles.followersContent}>
      <LinearGradient
        colors={[Colors.brand.primary + '20', Colors.brand.primary + '10']}
        style={styles.followersStats}
      >
        <View style={styles.followersStat}>
          <Text style={styles.followersNumber}>{formatNumber(currentUser.followers)}</Text>
          <Text style={styles.followersLabel}>Followers</Text>
        </View>
        <View style={styles.followersStat}>
          <Text style={styles.followersNumber}>{formatNumber(currentUser.following)}</Text>
          <Text style={styles.followersLabel}>Following</Text>
        </View>
        <View style={styles.followersStat}>
          <Text style={styles.followersNumber}>89%</Text>
          <Text style={styles.followersLabel}>Copy Success</Text>
        </View>
      </LinearGradient>

      <View style={styles.followersList}>
        {mockUsers.slice(1, 4).map((user) => (
          <LinearGradient
            colors={[Colors.brand.primary + '20', Colors.brand.primary + '10']}
            style={styles.followerItem}
            key={user.id}
          >
            <Image source={{ uri: user.avatar }} style={styles.followerAvatar} />
            <View style={styles.followerInfo}>
              <View style={styles.followerNameRow}>
                <Text style={styles.followerName}>{user.displayName}</Text>
                {user.verified && (
                  <IconSymbol name="checkmark.circle.fill" size={16} color={Colors.brand.primary} />
                )}
              </View>
              <Text style={styles.followerUsername}>@{user.username}</Text>
              <Text style={styles.followerStats}>
                {formatNumber(user.followers)} followers • {user.winRate}% win rate
              </Text>
            </View>
            <TouchableOpacity style={styles.followButton}>
              <Text style={styles.followButtonText}>Follow</Text>
            </TouchableOpacity>
          </LinearGradient>
        ))}
      </View>
    </View>
  );

  return (
    <GradientBackground style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="light-content" />
      
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.settingsButton}>
            <IconSymbol name="gearshape" size={24} color={Colors.brand.white} />
          </TouchableOpacity>
          <Text style={styles.username}>@{currentUser.username}</Text>
          <TouchableOpacity style={styles.menuButton}>
            <IconSymbol name="line.horizontal.3" size={24} color={Colors.brand.white} />
          </TouchableOpacity>
        </View>

        {/* Profile Info */}
        <View style={styles.profileSection}>
          <View style={styles.avatarContainer}>
            <Image source={{ uri: currentUser.avatar }} style={styles.avatar} />
            {currentUser.verified && (
              <View style={styles.verifiedBadge}>
                <IconSymbol name="checkmark.circle.fill" size={24} color={Colors.brand.primary} />
              </View>
            )}
          </View>
          
          <Text style={styles.displayName}>{currentUser.displayName}</Text>
          {currentUser.bio && <Text style={styles.bio}>{currentUser.bio}</Text>}

          {/* Stats Row */}
          <View style={styles.statsRow}>
            <View style={styles.stat}>
              <Text style={styles.statNumber}>{formatNumber(currentUser.followers)}</Text>
              <Text style={styles.statLabel}>Followers</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statNumber}>{formatNumber(currentUser.following)}</Text>
              <Text style={styles.statLabel}>Following</Text>
            </View>
            <View style={styles.stat}>
              <Text style={styles.statNumber}>{userPosts.length}</Text>
              <Text style={styles.statLabel}>Posts</Text>
            </View>
          </View>

          {/* Performance Highlight */}
          <View style={styles.performanceHighlight}>
            <LinearGradient
              colors={[Colors.brand.primary + '20', Colors.brand.primary + '10']}
              style={styles.performanceGradient}
            >
              <View style={styles.performanceRow}>
                <View style={styles.performanceMetric}>
                  <Text style={styles.performanceMetricValue}>{formatPrice(currentUser.totalPnL)}</Text>
                  <Text style={styles.performanceMetricLabel}>Total P&L</Text>
                </View>
                <View style={styles.performanceMetric}>
                  <Text style={styles.performanceMetricValue}>{currentUser.winRate}%</Text>
                  <Text style={styles.performanceMetricLabel}>Win Rate</Text>
                </View>
                <View style={styles.performanceMetric}>
                  <Text style={styles.performanceMetricValue}>{currentUser.totalTrades}</Text>
                  <Text style={styles.performanceMetricLabel}>Trades</Text>
                </View>
              </View>
            </LinearGradient>
          </View>

          {/* Action Buttons */}
          <View style={styles.actionButtons}>
            <TouchableOpacity style={styles.editButton}>
              <Text style={styles.editButtonText}>Edit Profile</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.shareButton}>
              <IconSymbol name="square.and.arrow.up" size={18} color={Colors.brand.white} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Tab Navigation */}
        <LinearGradient
          colors={[Colors.brand.primary + '20', Colors.brand.primary + '10']}
          style={styles.tabContainer}
        >
          <TouchableOpacity
            style={[styles.tab, selectedTab === 'posts' && styles.activeTab]}
            onPress={() => setSelectedTab('posts')}
          >
            <IconSymbol name="grid" size={20} color={selectedTab === 'posts' ? Colors.brand.white : Colors.brand.whiteOpacity60} />
            <Text style={[styles.tabText, selectedTab === 'posts' && styles.activeTabText]}>
              Posts
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, selectedTab === 'performance' && styles.activeTab]}
            onPress={() => setSelectedTab('performance')}
          >
            <IconSymbol name="chart.bar" size={20} color={selectedTab === 'performance' ? Colors.brand.white : Colors.brand.whiteOpacity60} />
            <Text style={[styles.tabText, selectedTab === 'performance' && styles.activeTabText]}>
              Performance
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, selectedTab === 'followers' && styles.activeTab]}
            onPress={() => setSelectedTab('followers')}
          >
            <IconSymbol name="person.2" size={20} color={selectedTab === 'followers' ? Colors.brand.white : Colors.brand.whiteOpacity60} />
            <Text style={[styles.tabText, selectedTab === 'followers' && styles.activeTabText]}>
              Network
            </Text>
          </TouchableOpacity>
        </LinearGradient>

        {/* Tab Content */}
        <View style={styles.tabContent}>
          {selectedTab === 'posts' && renderPostsTab()}
          {selectedTab === 'performance' && renderPerformanceTab()}
          {selectedTab === 'followers' && renderFollowersTab()}
        </View>
      </ScrollView>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 20,
  },
  settingsButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.brand.whiteOpacity10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  username: {
    color: Colors.brand.white,
    fontSize: 18,
    fontWeight: 'bold',
  },
  menuButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.brand.whiteOpacity10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileSection: {
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 30,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 16,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: Colors.brand.primary,
  },
  verifiedBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: Colors.brand.background,
    borderRadius: 12,
    padding: 2,
  },
  displayName: {
    color: Colors.brand.white,
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  bio: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginBottom: 20,
  },
  stat: {
    alignItems: 'center',
  },
  statNumber: {
    color: Colors.brand.white,
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  statLabel: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 12,
    fontWeight: '600',
  },
  performanceHighlight: {
    width: '100%',
    marginBottom: 20,
    borderRadius: 16,
    overflow: 'hidden',
  },
  performanceGradient: {
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.brand.primary + '30',
    borderRadius: 16,
  },
  performanceRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  performanceMetric: {
    alignItems: 'center',
  },
  performanceMetricValue: {
    color: Colors.brand.white,
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  performanceMetricLabel: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 11,
    fontWeight: '600',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  editButton: {
    flex: 1,
    backgroundColor: Colors.brand.primary,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  editButtonText: {
    color: Colors.brand.white,
    fontSize: 16,
    fontWeight: '600',
  },
  shareButton: {
    width: 48,
    height: 48,
    backgroundColor: Colors.brand.whiteOpacity10,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabContainer: {
    flexDirection: 'row',
    marginHorizontal: 20,
    borderRadius: 12,
    padding: 4,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: Colors.brand.primary + '30',
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
    gap: 6,
  },
  activeTab: {
    backgroundColor: Colors.brand.primary,
  },
  tabText: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 14,
    fontWeight: '600',
  },
  activeTabText: {
    color: Colors.brand.white,
  },
  tabContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  postsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
  },
  postThumbnail: {
    width: (SCREEN_WIDTH - 48) / 3,
    height: (SCREEN_WIDTH - 48) / 3 * 1.5,
    borderRadius: 8,
    overflow: 'hidden',
    position: 'relative',
  },
  postImage: {
    width: '100%',
    height: '100%',
  },
  postOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 8,
  },
  postStats: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 4,
  },
  postStat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  postStatText: {
    color: Colors.brand.white,
    fontSize: 10,
    fontWeight: '600',
  },
  tradeBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  tradeBadgeText: {
    color: Colors.brand.white,
    fontSize: 10,
    fontWeight: 'bold',
  },
  performanceContent: {
    gap: 20,
  },
  performanceCard: {
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.brand.primary + '30',
  },
  performanceTitle: {
    color: Colors.brand.white,
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  performanceGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  performanceItem: {
    width: (SCREEN_WIDTH - 80 - 16) / 2,
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.brand.primary + '30',
  },
  performanceValue: {
    color: Colors.brand.white,
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  performanceLabel: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 12,
    fontWeight: '600',
  },
  monthlyChart: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    height: 120,
  },
  monthlyBar: {
    alignItems: 'center',
    gap: 4,
  },
  bar: {
    width: 20,
    borderRadius: 4,
  },
  monthLabel: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 10,
    fontWeight: '600',
  },
  monthPnL: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  followersContent: {
    gap: 20,
  },
  followersStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.brand.primary + '30',
  },
  followersStat: {
    alignItems: 'center',
  },
  followersNumber: {
    color: Colors.brand.white,
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  followersLabel: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 12,
    fontWeight: '600',
  },
  followersList: {
    gap: 16,
  },
  followerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.brand.primary + '30',
  },
  followerAvatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    marginRight: 12,
  },
  followerInfo: {
    flex: 1,
  },
  followerNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  followerName: {
    color: Colors.brand.white,
    fontSize: 16,
    fontWeight: 'bold',
    marginRight: 6,
  },
  followerUsername: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 14,
    marginBottom: 4,
  },
  followerStats: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 12,
  },
  followButton: {
    backgroundColor: Colors.brand.primary,
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 12,
  },
  followButtonText: {
    color: Colors.brand.white,
    fontSize: 14,
    fontWeight: '600',
  },
});
