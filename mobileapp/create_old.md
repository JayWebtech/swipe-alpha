import React, { useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  SafeAreaView,
  StatusBar,
  Dimensions,
  Alert,
  Modal,
  FlatList,
  ActivityIndicator,
} from 'react-native';

import { showFlashMessage } from '@/utils/flashMessage';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { 
  GradientBackground, 
  IconSymbol, 
  PrimaryButton, 
  SecondaryButton, 
  IconButton,
  FormInput 
} from '@/components/ui';
import TradingChart from '@/components/ui/TradingChart';
import { Colors } from '@/constants/Colors';
import { useTradingPairs, useLivePrice, usePlaceOrder } from '@/hooks/useExtendedTrading';
import { extendedApi } from '@/services/extendedApi';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface TradeSetup {
  symbol: string;
  direction: 'LONG' | 'SHORT';
  entryPrice: string;
  stopLoss: string;
  takeProfit: string;
  positionSize: string;
  leverage: number;
  timeframe: string;
  strategy: string;
}

export default function CreateScreen() {
  const [currentStep, setCurrentStep] = useState<'trade' | 'success' | 'record' | 'details' | 'preview'>('trade');
  const [videoRecorded, setVideoRecorded] = useState(false);
  const [videoUri, setVideoUri] = useState<string | null>(null);
  const [showPairModal, setShowPairModal] = useState(false);
  const [tradeSetup, setTradeSetup] = useState<TradeSetup>({
    symbol: 'BTC/USD',
    direction: 'LONG',
    entryPrice: '',
    stopLoss: '',
    takeProfit: '',
    positionSize: '1000',
    leverage: 10,
    timeframe: '4H',
    strategy: 'Technical Analysis',
  });
  const [description, setDescription] = useState('');
  const [hashtags, setHashtags] = useState<string[]>([]);
  const [newHashtag, setNewHashtag] = useState('');
  const [selectedTimeframe, setSelectedTimeframe] = useState('1h');

  // Extended API hooks
  const { 
    searchQuery, 
    setSearchQuery, 
    filteredPairs, 
    loading: pairsLoading 
  } = useTradingPairs();
  
  const { 
    price: currentPrice, 
    priceChangePercent, 
    loading: priceLoading,
    formatPrice,
    formatPriceChange 
  } = useLivePrice(tradeSetup.symbol);
  
  const { 
    placeOrder, 
    loading: orderLoading 
  } = usePlaceOrder();

  const leverageOptions = [1, 2, 3, 5, 10, 20, 25, 50];
  const timeframeOptions = extendedApi.getAvailableTimeframes();
  const strategyOptions = [
    'Breakout', 'Technical Analysis', 'Fundamental', 'DeFi', 'NFT Correlation',
    'On-chain Analysis', 'Scalping', 'Swing Trading', 'News Trading'
  ];

  // Handle price updates from chart
  const handlePriceUpdate = useCallback((price: string, change: string) => {
    if (!tradeSetup.entryPrice) {
      setTradeSetup(prev => ({ ...prev, entryPrice: price }));
    }
  }, [tradeSetup.entryPrice]);

  // Handle symbol selection
  const handleSymbolSelect = useCallback((symbol: string) => {
    const displaySymbol = extendedApi.convertToDisplayFormat(symbol);
    setTradeSetup(prev => ({ 
      ...prev, 
      symbol: displaySymbol,
      entryPrice: '', // Reset entry price for new symbol
    }));
    setShowPairModal(false);
  }, []);

  const handleRecordVideo = async () => {
    try {
      // Simulate camera permission request
      Alert.alert(
        'Camera Permission',
        'This app would like to access your camera to record videos.',
        [
          { text: 'Deny', style: 'cancel' },
          { 
            text: 'Allow', 
            onPress: () => {
              showFlashMessage.info('Camera Ready', 'Camera permissions granted. Opening camera...');
              
              // Simulate recording process
              setTimeout(() => {
                setVideoRecorded(true);
                setVideoUri('https://picsum.photos/400/600?random=99');
                showFlashMessage.success('Video Recorded', 'Your video has been recorded successfully!');
              }, 2000);
            }
          }
        ]
      );
      
    } catch (error) {
      showFlashMessage.error('Error', 'Failed to access camera. Please try again.');
      console.error('Camera error:', error);
    }
  };

  const handleUploadVideo = async () => {
    try {
      // Simulate gallery permission request
      Alert.alert(
        'Gallery Permission',
        'This app would like to access your photo library to select videos.',
        [
          { text: 'Deny', style: 'cancel' },
          { 
            text: 'Allow', 
            onPress: () => {
              showFlashMessage.info('Gallery Ready', 'Gallery permissions granted. Opening video picker...');
              
              // Simulate video selection process
              setTimeout(() => {
                setVideoRecorded(true);
                setVideoUri('https://picsum.photos/400/600?random=88');
                showFlashMessage.success('Video Selected', 'Your video has been selected successfully!');
              }, 2000);
            }
          }
        ]
      );
      
    } catch (error) {
      showFlashMessage.error('Error', 'Failed to access gallery. Please try again.');
      console.error('Gallery error:', error);
    }
  };

  const handleAddHashtag = () => {
    if (newHashtag.trim() && !hashtags.includes(newHashtag.trim())) {
      setHashtags([...hashtags, newHashtag.trim()]);
      setNewHashtag('');
    }
  };

  const removeHashtag = (index: number) => {
    setHashtags(hashtags.filter((_, i) => i !== index));
  };

  const validateTradeSetup = (): boolean => {
    return !!(
      tradeSetup.symbol &&
      tradeSetup.entryPrice &&
      tradeSetup.positionSize &&
      tradeSetup.strategy &&
      parseFloat(tradeSetup.entryPrice) > 0 &&
      parseFloat(tradeSetup.positionSize) > 0
    );
  };

  const handlePlaceTrade = async () => {
    try {
      if (!validateTradeSetup()) {
        showFlashMessage.error('Error', 'Please fill in all required fields');
        return;
      }

      const orderData = {
        symbol: tradeSetup.symbol,
        side: tradeSetup.direction === 'LONG' ? 'BUY' : 'SELL' as 'BUY' | 'SELL',
        type: 'MARKET' as 'MARKET',
        quantity: tradeSetup.positionSize,
        price: tradeSetup.entryPrice,
        leverage: tradeSetup.leverage,
      };

      const result = await placeOrder(orderData);
      
      showFlashMessage.success('Success!', 'Trade placed successfully!');
      setCurrentStep('success');
    } catch (error) {
      showFlashMessage.error('Error', 'Failed to place trade. Please try again.');
    }
  };

  const handlePublish = () => {
    showFlashMessage.success('Success!', 'Your post has been published successfully.');
    // Reset form
    setCurrentStep('trade');
    setVideoRecorded(false);
    setVideoUri(null);
    setTradeSetup({
      symbol: 'BTC/USD',
      direction: 'LONG',
      entryPrice: '',
      stopLoss: '',
      takeProfit: '',
      positionSize: '1000',
      leverage: 10,
      timeframe: '4H',
      strategy: '',
    });
    setDescription('');
    setHashtags([]);
  };

  const renderStepIndicator = () => (
    <View style={styles.stepIndicator}>
      {['trade', 'success', 'record', 'details', 'preview'].map((step, index) => (
        <View key={step} style={styles.stepIndicatorContainer}>
          <View style={[
            styles.stepDot,
            currentStep === step && styles.activeStepDot,
            ['trade', 'success', 'record', 'details', 'preview'].indexOf(currentStep) > index && styles.completedStepDot
          ]} />
          {index < 4 && <View style={styles.stepLine} />}
        </View>
      ))}
    </View>
  );

  return (
    <GradientBackground style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="light-content" />
      
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Create Post</Text>
      </View>

      {renderStepIndicator()}

      <ScrollView 
        style={styles.content}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.contentContainer}
      >
        {currentStep !== 'trade' && currentStep !== 'success' && (
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => {
              const steps = ['trade', 'success', 'record', 'details', 'preview'];
              const currentIndex = steps.indexOf(currentStep);
              setCurrentStep(steps[currentIndex - 1] as any);
            }}
          >
            <IconSymbol name="arrow.left" size={20} color={Colors.brand.white} />
            <Text style={styles.backButtonText}>Back</Text>
          </TouchableOpacity>
        )}
        
        <Text style={styles.stepTitle}>
          {currentStep === 'trade' && 'Place Trade'}
          {currentStep === 'record' && 'Record Video'}
          {currentStep === 'details' && 'Post Details'}
          {currentStep === 'preview' && 'Preview'}
        </Text>
        <Text style={styles.stepSubtitle}>
          {currentStep === 'trade' && 'Set up your trading position'}
          {currentStep === 'record' && 'Share your trading analysis'}
          {currentStep === 'details' && 'Add description and hashtags'}
          {currentStep === 'preview' && 'Review before publishing'}
        </Text>

        {currentStep === 'trade' && (
          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Trading Chart */}
            <View style={styles.chartContainer}>
              <View style={styles.chartHeader}>
                <View style={styles.chartHeaderLeft}>
                  <Text style={styles.chartSymbol}>{tradeSetup.symbol}</Text>
                  {priceLoading ? (
                    <ActivityIndicator size="small" color={Colors.brand.primary} />
                  ) : (
                    <>
                      <Text style={styles.chartPrice}>${formatPrice(2)}</Text>
                      <Text style={[
                        styles.chartChange, 
                        { color: parseFloat(priceChangePercent) >= 0 ? Colors.brand.success : Colors.brand.error }
                      ]}>
                        {formatPriceChange()}
                      </Text>
                    </>
                  )}
                </View>
                <View style={styles.chartHeaderRight}>
                  <TouchableOpacity
                    style={styles.symbolSelectorButton}
                    onPress={() => setShowPairModal(true)}
                  >
                    <Text style={styles.symbolSelectorText}>{tradeSetup.symbol}</Text>
                    <IconSymbol name="chevron.down" size={16} color={Colors.brand.white} />
                  </TouchableOpacity>
                </View>
              </View>
              
              {/* Timeframe Selector */}
              <View style={styles.timeframeContainer}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View style={styles.timeframeOptions}>
                    {timeframeOptions.map((timeframe) => (
                      <TouchableOpacity
                        key={timeframe.value}
                        style={[
                          styles.timeframeButton,
                          selectedTimeframe === timeframe.value && styles.selectedTimeframeButton
                        ]}
                        onPress={() => setSelectedTimeframe(timeframe.value)}
                      >
                        <Text style={[
                          styles.timeframeText,
                          selectedTimeframe === timeframe.value && styles.selectedTimeframeText
                        ]}>
                          {timeframe.label}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </ScrollView>
              </View>
              
              <TradingChart 
                symbol={tradeSetup.symbol}
                interval={selectedTimeframe}
                height={250}
                onPriceUpdate={handlePriceUpdate}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Direction</Text>
              <View style={styles.directionContainer}>
                <TouchableOpacity
                  style={[
                    styles.directionButton,
                    tradeSetup.direction === 'LONG' && styles.longSelected
                  ]}
                  onPress={() => setTradeSetup({ ...tradeSetup, direction: 'LONG' })}
                >
                  <IconSymbol name="arrow.up" size={20} color={Colors.brand.white} />
                  <Text style={styles.directionText}>LONG</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.directionButton,
                    tradeSetup.direction === 'SHORT' && styles.shortSelected
                  ]}
                  onPress={() => setTradeSetup({ ...tradeSetup, direction: 'SHORT' })}
                >
                  <IconSymbol name="arrow.down" size={20} color={Colors.brand.white} />
                  <Text style={styles.directionText}>SHORT</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.priceInputsContainer}>
              <View style={styles.priceInput}>
                <Text style={styles.inputLabel}>Entry Price</Text>
                <FormInput
                  value={tradeSetup.entryPrice}
                  onChangeText={(text) => setTradeSetup({ ...tradeSetup, entryPrice: text })}
                  placeholder="0.00"
                  keyboardType="numeric"
                  variant="filled"
                />
              </View>
              <View style={styles.priceInput}>
                <Text style={styles.inputLabel}>Position Size</Text>
                <FormInput
                  value={tradeSetup.positionSize}
                  onChangeText={(text) => setTradeSetup({ ...tradeSetup, positionSize: text })}
                  placeholder="1000"
                  keyboardType="numeric"
                  variant="filled"
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Strategy</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={styles.optionsContainer}>
                  {strategyOptions.map((strategy) => (
                    <TouchableOpacity
                      key={strategy}
                      style={[
                        styles.optionButton,
                        tradeSetup.strategy === strategy && styles.selectedOption
                      ]}
                      onPress={() => setTradeSetup({ ...tradeSetup, strategy })}
                    >
                      <Text style={[
                        styles.optionText,
                        tradeSetup.strategy === strategy && styles.selectedOptionText
                      ]}>
                        {strategy}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>
            </View>

            <PrimaryButton
              title={orderLoading ? "Placing Trade..." : "Place Trade"}
              onPress={handlePlaceTrade}
              disabled={!validateTradeSetup() || orderLoading}
              icon={orderLoading ? undefined : "arrow.right"}
            />
          </ScrollView>
        )}

        {currentStep === 'success' && (
          <View style={styles.successContainer}>
            <View style={styles.successIcon}>
              <IconSymbol name="checkmark.circle.fill" size={80} color={Colors.brand.success} />
            </View>
            <Text style={styles.successTitle}>Trade Placed Successfully!</Text>
            <Text style={styles.successSubtitle}>
              Your {tradeSetup.direction} position on {tradeSetup.symbol} has been opened.
            </Text>
            
            <View style={styles.tradeSummaryContainer}>
              <LinearGradient
                colors={[Colors.brand.primary + '20', Colors.brand.primary + '10']}
                style={styles.tradeSummary}
              >
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Entry Price:</Text>
                  <Text style={styles.summaryValue}>${tradeSetup.entryPrice}</Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Position Size:</Text>
                  <Text style={styles.summaryValue}>${tradeSetup.positionSize}</Text>
                </View>
                <View style={styles.summaryRow}>
                  <Text style={styles.summaryLabel}>Leverage:</Text>
                  <Text style={styles.summaryValue}>{tradeSetup.leverage}x</Text>
                </View>
              </LinearGradient>
            </View>

            <View style={styles.successActions}>
              <TouchableOpacity
                style={styles.actionButton}
                onPress={() => setCurrentStep('record')}
              >
                <LinearGradient
                  colors={[Colors.brand.primary, '#02a06b']}
                  style={styles.actionButtonGradient}
                >
                  <Text style={styles.actionButtonText}>Share Trade</Text>
                </LinearGradient>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={styles.actionButton}
                onPress={() => {
                  // Reset and go back to trade step
                  setCurrentStep('trade');
                  setVideoRecorded(false);
                  setVideoUri(null);
                  setDescription('');
                  setHashtags([]);
                }}
              >
                <View style={styles.actionButtonSecondary}>
                  <Text style={styles.actionButtonText}>Done</Text>
                </View>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {currentStep === 'record' && (
          <View style={styles.recordingContainer}>
            <LinearGradient
              colors={[Colors.brand.primary + '20', Colors.brand.primary + '10']}
              style={styles.recordingArea}
            >
              {!videoRecorded ? (
                <View style={styles.recordingPlaceholder}>
                  <IconSymbol name="video" size={60} color={Colors.brand.whiteOpacity60} />
                  <Text style={styles.recordingText}>Record your trading explanation</Text>
                  <Text style={styles.recordingSubtext}>
                    Share your analysis, strategy, and insights
                  </Text>
                </View>
              ) : (
                <View style={styles.recordedVideo}>
                  <Image
                    source={{ uri: videoUri || 'https://picsum.photos/400/600?random=99' }}
                    style={styles.videoThumbnail}
                  />
                  <View style={styles.videoOverlay}>
                    <IconSymbol name="play.circle.fill" size={60} color={Colors.brand.white} />
                  </View>
                </View>
              )}
            </LinearGradient>

            <View style={styles.recordingActions}>
              {!videoRecorded ? (
                <View style={styles.recordingButtons}>
                  <TouchableOpacity style={styles.recordButton} onPress={handleRecordVideo}>
                    <LinearGradient
                      colors={[Colors.brand.error, '#dc2626']}
                      style={styles.recordButtonGradient}
                    >
                      <IconSymbol name="record.circle" size={28} color={Colors.brand.white} />
                    </LinearGradient>
                    <Text style={styles.recordButtonText}>Record</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity style={styles.uploadButton} onPress={handleUploadVideo}>
                    <LinearGradient
                      colors={[Colors.brand.primary, '#02a06b']}
                      style={styles.uploadButtonGradient}
                    >
                      <IconSymbol name="photo.on.rectangle" size={28} color={Colors.brand.white} />
                    </LinearGradient>
                    <Text style={styles.uploadButtonText}>Upload</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.recordedActions}>
                  <TouchableOpacity
                    style={styles.retakeButton}
                    onPress={() => {
                      setVideoRecorded(false);
                      setVideoUri(null);
                    }}
                  >
                    <IconSymbol name="arrow.clockwise" size={24} color={Colors.brand.white} />
                    <Text style={styles.retakeText}>Retake</Text>
                  </TouchableOpacity>
                  <PrimaryButton
                    title="Continue"
                    onPress={() => setCurrentStep('details')}
                    icon="arrow.right"
                  />
                </View>
              )}
            </View>
          </View>
        )}

        {currentStep === 'details' && (
          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Description</Text>
              <FormInput
                value={description}
                onChangeText={setDescription}
                placeholder="Explain your trading analysis and strategy..."
                multiline
                numberOfLines={4}
                maxLength={500}
                variant="filled"
                style={{ height: 100, textAlignVertical: 'top', color: Colors.brand.white }}
              />
              <Text style={styles.characterCount}>{description.length}/500</Text>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Hashtags</Text>
              <View style={styles.hashtagInputContainer}>
                <TextInput
                  style={styles.hashtagInput}
                  value={newHashtag}
                  onChangeText={setNewHashtag}
                  placeholder="Add hashtag"
                  placeholderTextColor={Colors.brand.whiteOpacity60}
                  onSubmitEditing={handleAddHashtag}
                />
                <TouchableOpacity style={styles.addHashtagButton} onPress={handleAddHashtag}>
                  <IconSymbol name="plus" size={20} color={Colors.brand.white} />
                </TouchableOpacity>
              </View>
              
              {hashtags.length > 0 && (
                <View style={styles.hashtagsList}>
                  {hashtags.map((hashtag, index) => (
                    <View key={index} style={styles.hashtagChip}>
                      <Text style={styles.hashtagChipText}>#{hashtag}</Text>
                      <TouchableOpacity onPress={() => removeHashtag(index)}>
                        <IconSymbol name="xmark" size={14} color={Colors.brand.white} />
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}
            </View>

            <PrimaryButton
              title="Preview"
              onPress={() => setCurrentStep('preview')}
              icon="arrow.right"
            />
          </ScrollView>
        )}

        {currentStep === 'preview' && (
          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.previewCard}>
              <View style={styles.previewHeader}>
                <Image
                  source={{ uri: 'https://i.pravatar.cc/150?img=1' }}
                  style={styles.previewAvatar}
                />
                <View style={styles.previewUserInfo}>
                  <Text style={styles.previewUsername}>@your_username</Text>
                  <Text style={styles.previewTimestamp}>now</Text>
                </View>
              </View>

              <Image
                source={{ uri: 'https://picsum.photos/400/600?random=99' }}
                style={styles.previewVideo}
              />

              <View style={styles.previewContent}>
                <Text style={styles.previewDescription}>{description}</Text>
                {hashtags.length > 0 && (
                  <View style={styles.previewHashtags}>
                    {hashtags.map((hashtag, index) => (
                      <Text key={index} style={styles.previewHashtag}>
                        #{hashtag}{' '}
                      </Text>
                    ))}
                  </View>
                )}
              </View>

              <View style={styles.previewTradeOverlay}>
                <BlurView intensity={20} style={styles.previewBlur}>
                  <Text style={styles.previewTradeSymbol}>{tradeSetup.symbol}</Text>
                  <View style={styles.previewTradeDirection}>
                    <View style={[
                      styles.previewDirectionBadge,
                      { backgroundColor: tradeSetup.direction === 'LONG' ? Colors.brand.success : Colors.brand.error }
                    ]}>
                      <Text style={styles.previewDirectionText}>{tradeSetup.direction}</Text>
                    </View>
                    <Text style={styles.previewStrategy}>{tradeSetup.strategy}</Text>
                  </View>
                </BlurView>
              </View>
            </View>

            <View style={styles.publishActions}>
              <TouchableOpacity
                style={styles.publishBackButton}
                onPress={() => setCurrentStep('details')}
              >
                <IconSymbol name="arrow.left" size={20} color={Colors.brand.white} />
                <Text style={styles.backText}>Back</Text>
              </TouchableOpacity>
              
              <PrimaryButton
                title="Publish"
                onPress={handlePublish}
                icon="paperplane.fill"
                style={styles.publishButton}
              />
            </View>
          </ScrollView>
        )}

        {/* Pair Selection Modal */}
        <Modal
          visible={showPairModal}
          animationType="slide"
          presentationStyle="pageSheet"
          onRequestClose={() => setShowPairModal(false)}
        >
          <SafeAreaView style={styles.modalContainer}>
            <LinearGradient
              colors={[Colors.brand.background, Colors.brand.backgroundSecondary]}
              style={styles.modalGradient}
            >
              {/* Modal Header */}
              <View style={styles.modalHeader}>
                <TouchableOpacity onPress={() => setShowPairModal(false)} style={styles.modalCloseButton}>
                  <IconSymbol name="xmark" size={20} color={Colors.brand.white} />
                </TouchableOpacity>
                <Text style={styles.modalTitle}>Select Trading Pair</Text>
                <View style={styles.modalPlaceholder} />
              </View>

              {/* Search Bar */}
              <View style={styles.searchContainer}>
                <View style={styles.searchInputContainer}>
                  <IconSymbol name="magnifyingglass" size={16} color={Colors.brand.whiteOpacity60} />
                  <TextInput
                    style={styles.searchInput}
                    placeholder="Search pairs..."
                    placeholderTextColor={Colors.brand.whiteOpacity60}
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                  />
                </View>
              </View>

              {/* Loading State */}
              {pairsLoading && (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="large" color={Colors.brand.primary} />
                  <Text style={styles.loadingText}>Loading trading pairs...</Text>
                </View>
              )}

              {/* Pairs List */}
              {!pairsLoading && (
                <FlatList
                  data={filteredPairs}
                  keyExtractor={(item) => item.name}
                  renderItem={({ item }) => (
                    <TouchableOpacity
                      style={styles.pairItem}
                      onPress={() => handleSymbolSelect(item.name)}
                    >
                      <View style={styles.pairInfo}>
                        <Text style={styles.pairSymbol}>{extendedApi.convertToDisplayFormat(item.name)}</Text>
                        <Text style={styles.pairName}>{item.assetName}</Text>
                        {item.marketStats && (
                          <Text style={[
                            styles.pairChange,
                            { color: parseFloat(item.marketStats.dailyPriceChangePercentage) >= 0 
                              ? Colors.brand.success 
                              : Colors.brand.error 
                            }
                          ]}>
                            {extendedApi.formatPercentage(item.marketStats.dailyPriceChangePercentage)}
                          </Text>
                        )}
                      </View>
                      <View style={styles.pairPriceInfo}>
                        {item.marketStats && (
                          <>
                            <Text style={styles.pairPrice}>
                              ${extendedApi.formatPrice(item.marketStats.lastPrice, 2)}
                            </Text>
                            <Text style={styles.pairVolume}>
                              Vol: ${extendedApi.formatPrice(item.marketStats.dailyVolume, 0)}
                            </Text>
                          </>
                        )}
                        {tradeSetup.symbol === extendedApi.convertToDisplayFormat(item.name) && (
                          <IconSymbol name="checkmark" size={20} color={Colors.brand.primary} />
                        )}
                      </View>
                    </TouchableOpacity>
                  )}
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={styles.pairsList}
                />
              )}
            </LinearGradient>
          </SafeAreaView>
        </Modal>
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
  header: {
    paddingHorizontal: 24,
    paddingVertical: 16,
  },
  headerTitle: {
    color: Colors.brand.white,
    fontSize: 28,
    fontWeight: 'bold',
  },
  stepIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 20,
    paddingHorizontal: 20,
  },
  stepIndicatorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  stepDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: Colors.brand.whiteOpacity10,
  },
  activeStepDot: {
    backgroundColor: Colors.brand.primary,
  },
  completedStepDot: {
    backgroundColor: Colors.brand.success,
  },
  stepLine: {
    flex: 1,
    height: 2,
    backgroundColor: Colors.brand.whiteOpacity10,
    marginHorizontal: 8,
  },
  content: {
    flex: 1,
    paddingHorizontal: 20,
    marginBottom: 30
  },
  contentContainer: {
    paddingBottom: 40,
  },
  chartContainer: {
    backgroundColor: Colors.brand.whiteOpacity10,
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
  },
  chartHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  chartHeaderLeft: {
    flex: 1,
  },
  chartHeaderRight: {
    flex: 1,
    alignItems: 'flex-end',
  },
  symbolOptionsContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  symbolOptionButton: {
    backgroundColor: Colors.brand.whiteOpacity10,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  selectedSymbolOption: {
    backgroundColor: Colors.brand.primary,
  },
  symbolOptionText: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 12,
    fontWeight: '600',
  },
  selectedSymbolOptionText: {
    color: Colors.brand.white,
  },
  symbolSelectorButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.brand.whiteOpacity10,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  symbolSelectorText: {
    color: Colors.brand.white,
    fontSize: 14,
    fontWeight: '600',
  },
  chartSymbol: {
    color: Colors.brand.white,
    fontSize: 18,
    fontWeight: 'bold',
  },
  chartPrice: {
    color: Colors.brand.white,
    fontSize: 16,
    fontWeight: '600',
  },
  chartChange: {
    fontSize: 14,
    fontWeight: '600',
  },
  chartPlaceholder: {
    height: 200,
    backgroundColor: Colors.brand.whiteOpacity10,
    borderRadius: 12,
    position: 'relative',
    overflow: 'hidden',
  },
  chartGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  chartLine: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderBottomWidth: 1,
    borderBottomColor: Colors.brand.primary + '40',
  },
  chartPoints: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  chartPoint: {
    position: 'absolute',
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.brand.primary,
  },
  chartLabel: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    color: Colors.brand.whiteOpacity60,
    fontSize: 10,
  },
  successContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  successIcon: {
    marginBottom: 24,
  },
  successTitle: {
    color: Colors.brand.white,
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 12,
  },
  successSubtitle: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 22,
  },
  tradeSummaryContainer: {
    marginBottom: 32,
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
  },
  tradeSummary: {
    borderRadius: 16,
    padding: 20,
    width: '100%',
    borderWidth: 1,
    borderColor: Colors.brand.primary + '30',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  summaryLabel: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 14,
  },
  summaryValue: {
    color: Colors.brand.white,
    fontSize: 14,
    fontWeight: '600',
  },
  successActions: {
    flexDirection: 'row',
    gap: 16,
    width: '100%',
  },
  actionButton: {
    flex: 1,
  },
  actionButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: 12,
  },
  actionButtonSecondary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: 12,
    backgroundColor: Colors.brand.whiteOpacity10,
  },
  actionButtonText: {
    color: Colors.brand.white,
    fontSize: 16,
    fontWeight: 'bold',
  },
  shareButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: 12,
  },
  shareButtonText: {
    color: Colors.brand.white,
    fontSize: 16,
    fontWeight: 'bold',
  },
  doneButton: {
    flex: 1,
    backgroundColor: Colors.brand.whiteOpacity10,
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneButtonText: {
    color: Colors.brand.white,
    fontSize: 16,
    fontWeight: '600',
  },
  modalContainer: {
    flex: 1,
  },
  modalGradient: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.brand.whiteOpacity10,
  },
  modalCloseButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.brand.whiteOpacity10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    color: Colors.brand.white,
    fontSize: 18,
    fontWeight: 'bold',
  },
  modalPlaceholder: {
    width: 32,
  },
  searchContainer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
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
  pairsList: {
    paddingHorizontal: 20,
  },
  pairItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.brand.whiteOpacity10,
  },
  pairInfo: {
    flex: 1,
  },
  pairSymbol: {
    color: Colors.brand.white,
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  pairName: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 14,
  },
  pairChange: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  pairPriceInfo: {
    alignItems: 'flex-end',
  },
  pairPrice: {
    color: Colors.brand.white,
    fontSize: 14,
    fontWeight: '600',
  },
  pairVolume: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 10,
    marginTop: 2,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 14,
    marginTop: 8,
  },
  timeframeContainer: {
    marginBottom: 16,
  },
  timeframeOptions: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
  },
  timeframeButton: {
    backgroundColor: Colors.brand.whiteOpacity10,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  selectedTimeframeButton: {
    backgroundColor: Colors.brand.primary,
  },
  timeframeText: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 12,
    fontWeight: '600',
  },
  selectedTimeframeText: {
    color: Colors.brand.white,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
    paddingVertical: 8,
  },
  backButtonText: {
    color: Colors.brand.white,
    fontSize: 16,
    fontWeight: '600',
  },
  stepTitle: {
    color: Colors.brand.white,
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  stepSubtitle: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 16,
    marginBottom: 24,
  },
  recordingContainer: {
    flex: 1,
  },
  recordingArea: {
    height: 300,
    borderRadius: 20,
    overflow: 'hidden',
    marginBottom: 32,
    borderWidth: 1,
    borderColor: Colors.brand.primary + '30',
  },
  recordingPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
  },
  recordingText: {
    color: Colors.brand.white,
    fontSize: 18,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  recordingSubtext: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  recordedVideo: {
    flex: 1,
    position: 'relative',
  },
  videoThumbnail: {
    width: '100%',
    height: '100%',
  },
  videoOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  recordingActions: {
    alignItems: 'center',
  },
  recordingButtons: {
    flexDirection: 'row',
    gap: 20,
    marginBottom: 40,
  },
  recordButton: {
    alignItems: 'center',
  },
  uploadButton: {
    alignItems: 'center',
  },
  recordButtonGradient: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  recordButtonText: {
    color: Colors.brand.white,
    fontSize: 14,
    fontWeight: '600',
  },
  uploadButtonGradient: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  uploadButtonText: {
    color: Colors.brand.white,
    fontSize: 14,
    fontWeight: '600',
  },
  recordedActions: {
    flexDirection: 'row',
    gap: 20,
    marginBottom: 40,
  },
  retakeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.brand.whiteOpacity10,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  retakeText: {
    color: Colors.brand.white,
    fontSize: 16,
    fontWeight: '600',
  },
  continueButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.brand.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 40,
    alignSelf: 'center',
  },
  continueText: {
    color: Colors.brand.white,
    fontSize: 16,
    fontWeight: 'bold',
  },
  disabledButton: {
    backgroundColor: Colors.brand.whiteOpacity10,
  },
  inputGroup: {
    marginBottom: 24,
  },
  inputLabel: {
    color: Colors.brand.white,
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  textInput: {
    backgroundColor: Colors.brand.whiteOpacity10,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: Colors.brand.white,
    fontSize: 16,
  },
  textAreaInput: {
    backgroundColor: Colors.brand.whiteOpacity10,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: Colors.brand.white,
    fontSize: 16,
    height: 100,
    textAlignVertical: 'top',
  },
  characterCount: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 12,
    textAlign: 'right',
    marginTop: 4,
  },
  optionsContainer: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 20,
    marginHorizontal: -20,
  },
  optionButton: {
    backgroundColor: Colors.brand.whiteOpacity10,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  selectedOption: {
    backgroundColor: Colors.brand.primary,
  },
  optionText: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 14,
    fontWeight: '600',
  },
  selectedOptionText: {
    color: Colors.brand.white,
  },
  directionContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  directionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.brand.whiteOpacity10,
    paddingVertical: 16,
    borderRadius: 12,
  },
  longSelected: {
    backgroundColor: Colors.brand.success + '30',
    borderWidth: 2,
    borderColor: Colors.brand.success,
  },
  shortSelected: {
    backgroundColor: Colors.brand.error + '30',
    borderWidth: 2,
    borderColor: Colors.brand.error,
  },
  directionText: {
    color: Colors.brand.white,
    fontSize: 16,
    fontWeight: 'bold',
  },
  priceInputsContainer: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  priceInput: {
    flex: 1,
  },
  hashtagInputContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  hashtagInput: {
    flex: 1,
    backgroundColor: Colors.brand.whiteOpacity10,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: Colors.brand.white,
    fontSize: 16,
  },
  addHashtagButton: {
    width: 48,
    height: 48,
    backgroundColor: Colors.brand.primary,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hashtagsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  hashtagChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.brand.primary + '30',
    borderColor: Colors.brand.primary + '50',
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  hashtagChipText: {
    color: Colors.brand.primary,
    fontSize: 12,
    fontWeight: '600',
  },
  previewCard: {
    backgroundColor: Colors.brand.whiteOpacity10,
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 24,
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  previewAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
  },
  previewUserInfo: {
    flex: 1,
  },
  previewUsername: {
    color: Colors.brand.white,
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  previewTimestamp: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 12,
  },
  previewVideo: {
    width: '100%',
    aspectRatio: 9/16,
  },
  previewContent: {
    padding: 16,
  },
  previewDescription: {
    color: Colors.brand.white,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 8,
  },
  previewHashtags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  previewHashtag: {
    color: Colors.brand.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  previewTradeOverlay: {
    position: 'absolute',
    top: 80,
    left: 16,
    right: 16,
    borderRadius: 12,
    overflow: 'hidden',
  },
  previewBlur: {
    padding: 12,
    backgroundColor: Colors.brand.whiteOpacity10,
    borderRadius: 12,
  },
  previewTradeSymbol: {
    color: Colors.brand.white,
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  previewTradeDirection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  previewDirectionBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  previewDirectionText: {
    color: Colors.brand.white,
    fontSize: 10,
    fontWeight: 'bold',
  },
  previewStrategy: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 12,
    fontWeight: '600',
  },
  publishActions: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 40,
  },
  publishBackButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.brand.whiteOpacity10,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  backText: {
    color: Colors.brand.white,
    fontSize: 16,
    fontWeight: '600',
  },
  publishButton: {
    flex: 1,
  },
  publishGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
  },
  publishText: {
    color: Colors.brand.white,
    fontSize: 16,
    fontWeight: 'bold',
  },
});