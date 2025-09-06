import React from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  SafeAreaView,
  FlatList,
  ActivityIndicator,
  Modal,
} from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { IconSymbol } from "@/components/ui";
import { Colors } from "@/constants/Colors";
import { extendedApi } from "@/services/extendedApi";

interface TradingPair {
  name: string;
  assetName: string;
  marketStats?: {
    dailyPriceChangePercentage: string;
    lastPrice: string;
    dailyVolume: string;
  };
}

interface TradingPairModalProps {
  visible: boolean;
  onClose: () => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  filteredPairs: TradingPair[];
  loading: boolean;
  selectedSymbol: string;
  onSelectPair: (symbol: string, assetName: string, marketData: TradingPair) => void;
}

export default function TradingPairModal({
  visible,
  onClose,
  searchQuery,
  onSearchChange,
  filteredPairs,
  loading,
  selectedSymbol,
  onSelectPair,
}: TradingPairModalProps) {
  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.modalContainer}>
        <LinearGradient
          colors={[
            Colors.brand.background,
            Colors.brand.backgroundSecondary,
          ]}
          style={styles.modalGradient}
        >
          {/* Modal Header */}
          <View style={styles.modalHeader}>
            <TouchableOpacity
              onPress={onClose}
              style={styles.modalCloseButton}
            >
              <IconSymbol
                name="xmark"
                size={14}
                color={Colors.brand.white}
              />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Select Trading Pair</Text>
            <View style={styles.modalPlaceholder} />
          </View>

          {/* Search Bar */}
          <View style={styles.searchContainer}>
            <View style={styles.searchInputContainer}>
              <IconSymbol
                name="magnifyingglass"
                size={16}
                color={Colors.brand.whiteOpacity60}
              />
              <TextInput
                style={styles.searchInput}
                placeholder="Search pairs..."
                placeholderTextColor={Colors.brand.whiteOpacity60}
                value={searchQuery}
                onChangeText={onSearchChange}
              />
            </View>
          </View>

          {/* Loading State */}
          {loading && (
            <View style={styles.loadingContainer}>
              <ActivityIndicator
                size="large"
                color={Colors.brand.primary}
              />
              <Text style={styles.loadingText}>
                Loading trading pairs...
              </Text>
            </View>
          )}

          {/* Pairs List */}
          {!loading && (
            <FlatList
              data={filteredPairs}
              keyExtractor={(item) => item.name}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.pairItem}
                  onPress={() => onSelectPair(item.name, item.assetName, item)}
                >
                  <View style={styles.pairItemLeft}>
                    <View style={styles.pairIcon}>
                      <Image
                        source={{
                          uri: `https://cdn.extended.exchange/crypto/${item.assetName}.svg`
                        }}
                        style={styles.pairIconImage}
                        contentFit="contain"
                      />
                    </View>
                    <View style={styles.pairInfo}>
                      <Text style={styles.pairSymbol}>
                        {extendedApi.convertToDisplayFormat(item.name)}
                      </Text>
                      <Text style={styles.pairName}>{item.assetName}</Text>
                      {item.marketStats && (
                        <Text
                          style={[
                            styles.pairChange,
                            {
                              color:
                                parseFloat(
                                  item.marketStats
                                    .dailyPriceChangePercentage
                                ) >= 0
                                  ? Colors.brand.success
                                  : Colors.brand.error,
                            },
                          ]}
                        >
                          {extendedApi.formatPercentage(
                            item.marketStats.dailyPriceChangePercentage
                          )}
                        </Text>
                      )}
                    </View>
                  </View>
                  <View style={styles.pairPriceInfo}>
                    {item.marketStats && (
                      <>
                        <Text style={styles.pairPrice}>
                          $
                          {extendedApi.formatPrice(
                            item.marketStats.lastPrice,
                            2
                          )}
                        </Text>
                        <Text style={styles.pairVolume}>
                          Vol: $
                          {extendedApi.formatPrice(
                            item.marketStats.dailyVolume,
                            0
                          )}
                        </Text>
                      </>
                    )}
                    {selectedSymbol ===
                      extendedApi.convertToDisplayFormat(item.name) && (
                      <IconSymbol
                        name="checkmark"
                        size={14}
                        color={Colors.brand.primary}
                      />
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
  );
}

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
  },
  modalGradient: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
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
    alignItems: "center",
    justifyContent: "center",
  },
  modalTitle: {
    color: Colors.brand.white,
    fontSize: 18,
    fontWeight: "bold",
  },
  modalPlaceholder: {
    width: 32,
  },
  searchContainer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  searchInputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: Colors.brand.whiteOpacity10,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 16,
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
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.brand.whiteOpacity10,
  },
  pairItemLeft: {
    flexDirection: "row",
    alignItems: "flex-start",
    flex: 1,
  },
  pairIcon: {
    width: 32,
    height: 32,
    borderRadius: 50,
    backgroundColor: Colors.brand.primary + "20",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  pairIconImage: {
    width: 26,
    height: 26,
  },
  pairInfo: {
    flex: 1,
  },
  pairSymbol: {
    color: Colors.brand.white,
    fontSize: 16,
    fontWeight: "600",
    marginBottom: 4,
  },
  pairName: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 14,
  },
  pairChange: {
    fontSize: 12,
    fontWeight: "600",
    marginTop: 2,
  },
  pairPriceInfo: {
    alignItems: "flex-end",
  },
  pairPrice: {
    color: Colors.brand.white,
    fontSize: 14,
    fontWeight: "600",
  },
  pairVolume: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 10,
    marginTop: 2,
  },
  loadingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 40,
  },
  loadingText: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 14,
    marginTop: 8,
  },
});
