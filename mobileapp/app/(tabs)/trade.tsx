import React, { useState, useCallback, useEffect } from "react";
import {
  StyleSheet,
  ScrollView,
  SafeAreaView,
  StatusBar,
  RefreshControl,
} from "react-native";
import {
  GradientBackground,
} from "@/components/ui";
import TradingChart from "@/components/screens/trade/TradingChart";
import { Colors } from "@/constants/Colors";
import {
  useTradingPairs,
  useMarketData
} from "@/hooks/useExtendedTrading";
import { extendedApi } from "@/services/extendedApi";
import { TradeSetup } from "@/types";
import { 
  MarketSelector, 
  MarketDetailsAccordion, 
  TradingPairModal, 
  OrderBookTrades
} from "@/components/screens/trade";

export default function CreateScreen() {
  const [currentMarketSymbol, setCurrentMarketSymbol] = useState<string>("BTC-USD");
  const [showPairModal, setShowPairModal] = useState(false);
  const [showMarketDetails, setShowMarketDetails] = useState(false);
  const [selectedMarketData, setSelectedMarketData] = useState<any>(null);

  const {
    searchQuery,
    setSearchQuery,
    filteredPairs,
    loading: pairsLoading,
  } = useTradingPairs();

  const {
    currentMarket,
    loading: statsLoading,
    error: statsError,
    refetch: refetchStats,
  } = useMarketData(currentMarketSymbol);

  const [tradeSetup, setTradeSetup] = useState<TradeSetup>({
    symbol: "BTC/USD",
    direction: "LONG",
    entryPrice: "",
    stopLoss: "",
    takeProfit: "",
    positionSize: "1000",
    leverage: 10,
    timeframe: "4H",
    strategy: "Technical Analysis",
    assetName: "BTC"
  });

  useEffect(() => {
    if (filteredPairs.length > 0 && !selectedMarketData) {
      const defaultPair = filteredPairs.find(pair => 
        pair.name === "BTC-USD" || pair.name === "BTC/USD"
      ) || filteredPairs[0];
      
      if (defaultPair) {
        setSelectedMarketData(defaultPair);
        setTradeSetup((prev) => ({
          ...prev,
          symbol: extendedApi.convertToDisplayFormat(defaultPair.name),
          assetName: defaultPair.assetName
        }));
        setCurrentMarketSymbol(extendedApi.convertSymbolFormat(defaultPair.name));
      }
    }
  }, [filteredPairs, selectedMarketData]);

  const handleSymbolSelect = useCallback((symbol: string, assetName: string, marketData?: any) => {
    const displaySymbol = extendedApi.convertToDisplayFormat(symbol);
    const marketSymbol = extendedApi.convertSymbolFormat(symbol);
    
    setTradeSetup((prev) => ({
      ...prev,
      symbol: displaySymbol,
      entryPrice: "",
      assetName: assetName
    }));
    
    setCurrentMarketSymbol(marketSymbol);
    
    if (marketData) {
      setSelectedMarketData(marketData);
    }
    setShowPairModal(false);
  }, []);

  return (
    <GradientBackground style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="light-content" />

        <ScrollView
          style={styles.content}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.contentContainer}
          refreshControl={
            <RefreshControl
              refreshing={statsLoading}
              onRefresh={refetchStats}
              tintColor={Colors.brand.white}
              colors={[Colors.brand.primary]}
            />
          }
        >

          {/* Market Type Selector */}
          <MarketSelector
            symbol={tradeSetup.symbol}
            assetName={tradeSetup.assetName}
            markPrice={currentMarket?.marketStats?.markPrice || selectedMarketData?.marketStats?.markPrice}
            lastPrice={currentMarket?.marketStats?.lastPrice}
            dailyChange={currentMarket?.marketStats?.dailyPriceChangePercentage}
            showMarketDetails={showMarketDetails}
            onPress={() => setShowPairModal(true)}
            onToggleDetails={() => setShowMarketDetails(!showMarketDetails)}
            loading={statsLoading}
          />

          {/* Market Details Accordion */}
          {showMarketDetails && (selectedMarketData || currentMarket) && (
            <MarketDetailsAccordion 
              marketData={selectedMarketData} 
              marketStats={currentMarket?.marketStats}
              loading={statsLoading}
            />
          )}

          <TradingChart 
            symbol={tradeSetup.symbol}
            timeframe={tradeSetup.timeframe}
          />

          <OrderBookTrades symbol={currentMarketSymbol} />

          <TradingPairModal
            visible={showPairModal}
            onClose={() => setShowPairModal(false)}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            filteredPairs={filteredPairs}
            loading={pairsLoading}
            selectedSymbol={tradeSetup.symbol}
            onSelectPair={handleSymbolSelect}
          />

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
    paddingVertical: 16,
    display: "flex",
  },
  headerTitle: {
    color: Colors.brand.white,
    fontSize: 16,
    fontWeight: "bold",
  },
  content: {
    flex: 1,
    paddingHorizontal: 5,
    marginBottom: 30,
  },
  contentContainer: {
    paddingBottom: 40,
  },
  
});
