import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { Colors } from "@/constants/Colors";
import { extendedApi } from "@/services/extendedApi";
import { MarketStats } from "@/types";

interface MarketData {
  marketStats: {
    markPrice: string;
    fundingRate: string;
    openInterest: string;
    indexPrice: string;
    dailyPriceChange: string;
    dailyPriceChangePercentage: string;
    dailyVolume: string;
  };
}

interface MarketDetailsAccordionProps {
  marketData?: MarketData;
  marketStats?: MarketStats | null;
  loading?: boolean;
}

export default function MarketDetailsAccordion({ marketData, marketStats, loading = false }: MarketDetailsAccordionProps) {
  // Use marketStats if available, otherwise fallback to marketData
  const data = marketStats || marketData?.marketStats;
  
  if (!data) return null;

  return (
    <View style={styles.marketDetailsAccordion}>
      {/* Market Statistics Grid */}
      <View style={styles.marketStatsGrid}>
        {/* Left Column */}
        <View style={styles.marketStatsColumn}>
          <View style={styles.marketStatItem}>
            <Text style={styles.marketStatLabel}>MARK PRICE:</Text>
            <Text style={styles.marketStatValue}>
              ${extendedApi.formatPrice(data.markPrice, 2)} USD
            </Text>
          </View>
          
          <View style={styles.marketStatItem}>
            <Text style={styles.marketStatLabel}>FUNDING RATE:</Text>
            <View style={styles.fundingRateContainer}>
              <Text style={[styles.marketStatValue, { color: Colors.brand.success }]}>
                {extendedApi.formatPercentage(data.fundingRate)}
              </Text>
            </View>
          </View>
          
          <View style={styles.marketStatItem}>
            <Text style={styles.marketStatLabel}>OPEN INTEREST USD:</Text>
            <Text style={styles.marketStatValue}>
              ${extendedApi.formatPrice(data.openInterest, 0)} USD
            </Text>
          </View>
        </View>

        {/* Right Column */}
        <View style={styles.marketStatsColumn}>
          <View style={styles.marketStatItem}>
            <Text style={styles.marketStatLabel}>INDEX PRICE:</Text>
            <Text style={styles.marketStatValue}>
              ${extendedApi.formatPrice(data.indexPrice, 2)} USD
            </Text>
          </View>
          
          <View style={styles.marketStatItem}>
            <Text style={styles.marketStatLabel}>24H CHANGE:</Text>
            <View style={styles.changeContainer}>
              <Text style={[styles.marketStatValue, { color: Colors.brand.error }]}>
                -{extendedApi.formatPrice(data.dailyPriceChange, 2)} USD
              </Text>
              <Text style={[styles.marketStatValue, { color: Colors.brand.error }]}>
                {extendedApi.formatPercentage(data.dailyPriceChangePercentage)}
              </Text>
            </View>
          </View>
          
          <View style={styles.marketStatItem}>
            <Text style={styles.marketStatLabel}>24H VOLUME USD:</Text>
            <Text style={styles.marketStatValue}>
              ${extendedApi.formatPrice(data.dailyVolume, 0)} USD
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  marketDetailsAccordion: {
    backgroundColor: Colors.brand.whiteOpacity10,
    borderRadius: 8,
    padding: 16,
    marginBottom: 5,
    borderWidth: 1,
    borderColor: Colors.brand.whiteOpacity10,
  },
  marketStatsGrid: {
    flexDirection: "row",
    gap: 20,
  },
  marketStatsColumn: {
    flex: 1,
    gap: 16,
  },
  marketStatItem: {
    gap: 4,
  },
  marketStatLabel: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 10,
    fontWeight: "600",
    textTransform: "uppercase",
  },
  marketStatValue: {
    color: Colors.brand.white,
    fontSize: 12,
    fontWeight: "600",
  },
  fundingRateContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  fundingRateTime: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 10,
  },
  changeContainer: {
    gap: 2,
    display: 'flex',
    flexDirection: 'row'
  },
});
