import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, FlatList, TouchableOpacity, SafeAreaView, StatusBar } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import GradientBackground from '@/components/ui/GradientBackground';
import { IconButton } from '@/components/ui/buttons';
import { Colors } from '@/constants/Colors';

interface TrendingTrader {
  id: string;
  name: string;
  username: string;
  avatar: string;
  winRate: number;
  totalTrades: number;
  followers: number;
  profit: number;
  isVerified: boolean;
}

interface TrendingStrategy {
  id: string;
  name: string;
  description: string;
  trader: string;
  winRate: number;
  totalCopies: number;
  tags: string[];
}

const mockTrendingTraders: TrendingTrader[] = [
  {
    id: '1',
    name: 'CryptoWhale',
    username: '@cryptowhale',
    avatar: '🐋',
    winRate: 85,
    totalTrades: 127,
    followers: 15420,
    profit: 23.5,
    isVerified: true,
  },
  {
    id: '2',
    name: 'BitcoinPro',
    username: '@bitcoinpro',
    avatar: '📈',
    winRate: 78,
    totalTrades: 89,
    followers: 8920,
    profit: 18.2,
    isVerified: true,
  },
  {
    id: '3',
    name: 'AltcoinMaster',
    username: '@altcoinmaster',
    avatar: '🚀',
    winRate: 72,
    totalTrades: 203,
    followers: 12340,
    profit: 15.8,
    isVerified: false,
  },
];

const mockTrendingStrategies: TrendingStrategy[] = [
  {
    id: '1',
    name: 'Scalping BTC/USDT',
    description: 'High-frequency scalping strategy for Bitcoin',
    trader: 'CryptoWhale',
    winRate: 85,
    totalCopies: 1240,
    tags: ['Scalping', 'BTC', 'High Frequency'],
  },
  {
    id: '2',
    name: 'Swing Trading ETH',
    description: 'Medium-term swing trading for Ethereum',
    trader: 'BitcoinPro',
    winRate: 78,
    totalCopies: 890,
    tags: ['Swing', 'ETH', 'Medium Term'],
  },
  {
    id: '3',
    name: 'DCA Strategy',
    description: 'Dollar Cost Averaging for altcoins',
    trader: 'AltcoinMaster',
    winRate: 72,
    totalCopies: 567,
    tags: ['DCA', 'Altcoins', 'Long Term'],
  },
];

const mockSearchResults = [
  { id: '1', type: 'trader', name: 'CryptoWhale', username: '@cryptowhale', winRate: 85 },
  { id: '2', type: 'strategy', name: 'Scalping BTC/USDT', trader: 'CryptoWhale', winRate: 85 },
  { id: '3', type: 'trader', name: 'BitcoinPro', username: '@bitcoinpro', winRate: 78 },
];

const DiscoverScreen = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState(mockSearchResults);

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    setIsSearching(query.length > 0);
    
    if (query.length > 0) {
      // Filter results based on query
      const filtered = mockSearchResults.filter(item =>
        item.name.toLowerCase().includes(query.toLowerCase()) ||
        (item.username && item.username.toLowerCase().includes(query.toLowerCase()))
      );
      setSearchResults(filtered);
    }
  };

  const renderTrendingTrader = ({ item }: { item: TrendingTrader }) => (
    <TouchableOpacity style={styles.traderCardContainer} activeOpacity={0.7}>
      <LinearGradient
        colors={[Colors.brand.primary + '20', Colors.brand.primary + '10']}
        style={styles.traderCard}
      >
        <View style={styles.traderHeader}>
          <Text style={styles.traderAvatar}>{item.avatar}</Text>
          <View style={styles.traderInfo}>
            <View style={styles.traderNameRow}>
              <Text style={styles.traderName}>{item.name}</Text>
              {item.isVerified && <Text style={styles.verifiedBadge}>✓</Text>}
            </View>
            <Text style={styles.traderUsername}>{item.username}</Text>
          </View>

        </View>
        
        <View style={styles.traderDetails}>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{item.totalTrades}</Text>
            <Text style={styles.statLabel}>Trades</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={styles.statValue}>{item.followers.toLocaleString()}</Text>
            <Text style={styles.statLabel}>Followers</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: item.profit >= 0 ? '#10b981' : '#ef4444' }]}>
              {item.profit >= 0 ? '+' : ''}{item.profit}%
            </Text>
            <Text style={styles.statLabel}>Profit</Text>
          </View>
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );

  const renderTrendingStrategy = ({ item }: { item: TrendingStrategy }) => (
    <TouchableOpacity style={styles.strategyCardContainer} activeOpacity={0.7}>
      <LinearGradient
        colors={[Colors.brand.primary + '20', Colors.brand.primary + '10']}
        style={styles.strategyCard}
      >
        <View style={styles.strategyHeader}>
          <Text style={styles.strategyName}>{item.name}</Text>
          <View style={styles.strategyStats}>
            <Text style={styles.winRate}>{item.winRate}%</Text>
            <Text style={styles.winRateLabel}>Win Rate</Text>
          </View>
        </View>
        
        <Text style={styles.strategyDescription}>{item.description}</Text>
        <Text style={styles.strategyTrader}>by {item.trader}</Text>
        
        <View style={styles.strategyFooter}>
          <View style={styles.tagsContainer}>
            {item.tags.map((tag, index) => (
              <View key={index} style={styles.tag}>
                <Text style={styles.tagText}>{tag}</Text>
              </View>
            ))}
          </View>
          <Text style={styles.copyCount}>{item.totalCopies} copies</Text>
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );

  const renderSearchResult = ({ item }: { item: any }) => (
    <TouchableOpacity style={styles.searchResult} activeOpacity={0.7}>
      <View style={styles.searchResultIcon}>
        <Text style={styles.searchIconText}>
          {item.type === 'trader' ? '👤' : '📊'}
        </Text>
      </View>
      <View style={styles.searchResultContent}>
        <Text style={styles.searchResultName}>{item.name}</Text>
        <Text style={styles.searchResultSubtext}>
          {item.type === 'trader' ? item.username : `by ${item.trader}`}
        </Text>
      </View>
      <Text style={styles.searchResultWinRate}>{item.winRate}%</Text>
    </TouchableOpacity>
  );

  return (
    <GradientBackground style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="light-content" />
        
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Discover</Text>
        </View>

        <View style={styles.searchContainer}>
          <View style={styles.searchInputContainer}>
            <IconButton
              icon="house.fill"
              onPress={() => {}}
              variant="ghost"
              size={20}
              iconSize={16}
            />
            <TextInput
              style={styles.searchInput}
              placeholder="Search traders, strategies..."
              placeholderTextColor={Colors.brand.whiteOpacity60}
              value={searchQuery}
              onChangeText={handleSearch}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => handleSearch('')}>
                <Text style={styles.clearButton}>✕</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {isSearching ? (
          <FlatList
            data={searchResults}
            renderItem={renderSearchResult}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.searchResultsContainer}
            showsVerticalScrollIndicator={false}
          />
        ) : (
          <FlatList
            data={[]}
            renderItem={() => null}
            ListHeaderComponent={
              <View style={styles.content}>
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Trending Traders</Text>
                  <FlatList
                    data={mockTrendingTraders}
                    renderItem={renderTrendingTrader}
                    keyExtractor={(item) => item.id}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.horizontalList}
                  />
                </View>

                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Popular Strategies</Text>
                  <FlatList
                    data={mockTrendingStrategies}
                    renderItem={renderTrendingStrategy}
                    keyExtractor={(item) => item.id}
                    showsVerticalScrollIndicator={false}
                  />
                </View>
              </View>
            }
            showsVerticalScrollIndicator={false}
          />
        )}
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
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  headerTitle: {
    color: Colors.brand.white,
    fontSize: 28,
    fontWeight: 'bold',
  },
  searchContainer: {
    paddingHorizontal: 24,
    marginBottom: 20,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.brand.whiteOpacity10,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  searchInput: {
    flex: 1,
    color: Colors.brand.white,
    fontSize: 16,
    marginLeft: 8,
  },
  clearButton: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 16,
    paddingHorizontal: 8,
  },
  searchResultsContainer: {
    paddingHorizontal: 24,
  },
  searchResult: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.brand.whiteOpacity10,
  },
  searchResultIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.brand.whiteOpacity10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  searchIconText: {
    fontSize: 18,
  },
  searchResultContent: {
    flex: 1,
  },
  searchResultName: {
    color: Colors.brand.white,
    fontSize: 16,
    fontWeight: '600',
  },
  searchResultSubtext: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 14,
    marginTop: 2,
  },
  searchResultWinRate: {
    color: Colors.brand.primary,
    fontSize: 14,
    fontWeight: 'bold',
  },
  content: {
    paddingHorizontal: 24,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    color: Colors.brand.white,
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  horizontalList: {
    paddingRight: 24,
  },
  traderCardContainer: {
    marginRight: 16,
    width: 200,
    borderRadius: 16,
    overflow: 'hidden',
  },
  traderCard: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.brand.primary + '30',
  },
  traderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  traderAvatar: {
    fontSize: 32,
    marginRight: 12,
  },
  traderInfo: {
    flex: 1,
  },
  traderNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  traderName: {
    color: Colors.brand.white,
    fontSize: 16,
    fontWeight: 'bold',
  },
  verifiedBadge: {
    color: Colors.brand.primary,
    fontSize: 14,
    marginLeft: 4,
  },
  traderUsername: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 12,
  },
  traderStats: {
    alignItems: 'center',
  },
  winRate: {
    color: Colors.brand.primary,
    fontSize: 16,
    fontWeight: 'bold',
  },
  winRateLabel: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 10,
  },
  traderDetails: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    color: Colors.brand.white,
    fontSize: 14,
    fontWeight: 'bold',
  },
  statLabel: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 10,
    marginTop: 2,
  },
  strategyCardContainer: {
    marginBottom: 12,
    borderRadius: 16,
    overflow: 'hidden',
  },
  strategyCard: {
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.brand.primary + '30',
  },
  strategyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  strategyName: {
    color: Colors.brand.white,
    fontSize: 16,
    fontWeight: 'bold',
    flex: 1,
  },
  strategyStats: {
    alignItems: 'center',
  },
  strategyDescription: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 14,
    marginBottom: 8,
  },
  strategyTrader: {
    color: Colors.brand.primary,
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 12,
  },
  strategyFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  tag: {
    backgroundColor: Colors.brand.primary + '20',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    marginRight: 6,
    marginBottom: 4,
  },
  tagText: {
    color: Colors.brand.primary,
    fontSize: 10,
    fontWeight: '500',
  },
  copyCount: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 12,
  },
});

export default DiscoverScreen;
