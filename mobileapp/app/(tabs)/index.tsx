import React from 'react';
import TradingVideoFeed from '@/components/feed/TradingVideoFeed';
import { mockTradingPosts } from '@/data/mockData';

export default function FeedScreen() {
  return <TradingVideoFeed posts={mockTradingPosts} />;
}
