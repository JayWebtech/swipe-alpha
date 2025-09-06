import React, { useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { Image } from "expo-image";
import { IconSymbol } from "@/components/ui";
import { Colors } from "@/constants/Colors";
import { extendedApi } from "@/services/extendedApi";

interface MarketSelectorProps {
  symbol: string;
  assetName: string;
  markPrice?: string;
  lastPrice?: string;
  dailyChange?: string;
  showMarketDetails: boolean;
  onPress: () => void;
  onToggleDetails: () => void;
  loading?: boolean;
}

export default function MarketSelector({
  symbol,
  assetName,
  markPrice,
  lastPrice,
  dailyChange,
  showMarketDetails,
  onPress,
  onToggleDetails,
  loading = false,
}: MarketSelectorProps) {
  const [imageLoadError, setImageLoadError] = useState(false);

  return (
    <View style={styles.marketSelectorContainer}>
      <View style={styles.marketSelector}>
        <TouchableOpacity 
          style={styles.marketSelectorLeft}
          onPress={onPress}
        >
          <View style={styles.marketIcon}>
            {!imageLoadError ? (
              <Image
                source={{
                  uri: `https://cdn.extended.exchange/crypto/${assetName}.svg`
                }}
                style={styles.marketIconImage}
                contentFit="contain"
                onError={(error) => {
                  console.log('Image load error:', error);
                  console.log('Failed URL:', `https://cdn.extended.exchange/crypto/${assetName}.svg`);
                  console.log('Current assetName:', assetName);
                  setImageLoadError(true);
                }}
                onLoad={() => {
                  console.log('Image loaded successfully:', `https://cdn.extended.exchange/crypto/${assetName}.svg`);
                  setImageLoadError(false);
                }}
              />
            ) : (
              <IconSymbol
                name="chart.line.uptrend.xyaxis"
                size={16}
                color={Colors.brand.primary}
              />
            )}
          </View>
          <View style={styles.marketInfo}>
            <Text style={styles.marketSymbol}>{symbol}</Text>
            <View style={styles.sortIcon}>
              <IconSymbol
                name="chevron.up"
                size={6}
                color={Colors.brand.whiteOpacity60}
              />
              <IconSymbol
                name="chevron.down"
                size={6}
                color={Colors.brand.whiteOpacity60}
              />
            </View>
          </View>
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.marketSelectorRight}
          onPress={onToggleDetails}
        >
          <Text style={styles.marketPrice}>
            {markPrice 
              ? `$${extendedApi.formatPrice(markPrice, 2)} USD`
              : "Loading..."
            }
          </Text>
          <IconSymbol
            name={showMarketDetails ? "chevron.up" : "chevron.down"}
            size={12}
            color={Colors.brand.whiteOpacity60}
          />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  marketSelectorContainer: {
    marginBottom: 5,
    marginTop: 10,
  },
  marketSelector: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: Colors.brand.whiteOpacity10,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: Colors.brand.whiteOpacity10,
  },
  marketSelectorLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    paddingVertical: 4,
  },
  marketIcon: {
    width: 26,
    height: 26,
    borderRadius: 16,
    backgroundColor: Colors.brand.primary + "20",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8,
  },
  marketIconImage: {
    width: 18,
    height: 18,
  },
  marketInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  marketSymbol: {
    color: Colors.brand.white,
    fontSize: 14,
    fontWeight: "600",
  },
  sortIcon: {
    flexDirection: "column",
    alignItems: "center",
    gap: 2,
  },
  marketSelectorRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  marketPrice: {
    color: Colors.brand.white,
    fontSize: 14,
    fontWeight: "600",
  },
});
