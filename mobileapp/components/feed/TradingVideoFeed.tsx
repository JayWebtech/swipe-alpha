import React, { useRef, useState } from 'react';
import {
  View,
  FlatList,
  Dimensions,
  StyleSheet,
  Text,
  TouchableOpacity,
  Image,
  StatusBar,
  Animated,
} from 'react-native';
import { Video, ResizeMode } from 'expo-av';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { IconSymbol } from '@/components/ui/IconSymbol';
import GradientBackground from '@/components/ui/GradientBackground';
import { Colors } from '@/constants/Colors';
import { TradingPost } from '@/data/mockData';
import TradingOverlay from './TradingOverlay';
import CopyTradeModal from './CopyTradeModal';
import CommentsModal from './CommentsModal';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface TradingVideoFeedProps {
  posts: TradingPost[];
}

interface VideoItemProps {
  post: TradingPost;
  isActive: boolean;
  onCopyTrade: (post: TradingPost) => void;
  onLike: (postId: string) => void;
  onFollow: (userId: string) => void;
  onComment: (post: TradingPost) => void;
}

const VideoItem: React.FC<VideoItemProps> = ({ post, isActive, onCopyTrade, onLike, onFollow, onComment }) => {
  const videoRef = useRef<Video>(null);
  const [isLiked, setIsLiked] = useState(post.isLiked);
  const [isFollowing, setIsFollowing] = useState(post.isFollowing);
  const [likes, setLikes] = useState(post.likes);
  const [showCopyIndicator, setShowCopyIndicator] = useState(false);

  const handleLike = () => {
    const newLikedState = !isLiked;
    setIsLiked(newLikedState);
    setLikes(prev => newLikedState ? prev + 1 : prev - 1);
    onLike(post.id);
  };

  const handleFollow = () => {
    setIsFollowing(!isFollowing);
    onFollow(post.user.id);
  };

  const formatNumber = (num: number): string => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  const handleLongPress = () => {
    setShowCopyIndicator(true);
    // Auto-hide indicator after 2 seconds
    setTimeout(() => {
      setShowCopyIndicator(false);
    }, 2000);
  };

  const handlePress = () => {
    // Simple tap to copy trade
    onCopyTrade(post);
  };

  return (
    <TouchableOpacity
      style={styles.videoContainer}
      onLongPress={handleLongPress}
      onPress={handlePress}
      activeOpacity={0.9}
    >
      <Image
        source={{ uri: post.thumbnail }}
        style={styles.backgroundVideo}
        resizeMode="cover"
      />
      
      <LinearGradient
        colors={['transparent', 'rgba(0,0,0,0.3)', 'rgba(0,0,0,0.8)']}
        style={styles.gradient}
      />

      <TradingOverlay trade={post.trade} />

      {/* Copy Indicator */}
      {showCopyIndicator && (
        <View style={styles.copyIndicator}>
          <LinearGradient
            colors={[Colors.brand.primary + '80', Colors.brand.primary + '40']}
            style={styles.indicatorGradient}
          >
            <IconSymbol name="checkmark.circle.fill" size={24} color={Colors.brand.white} />
            <Text style={styles.indicatorText}>Copy trade activated!</Text>
          </LinearGradient>
        </View>
      )}

      {/* Right Side Actions */}
      <View style={styles.rightActions}>
        {/* Profile Picture */}
        <TouchableOpacity style={styles.profileContainer} onPress={handleFollow}>
          <Image source={{ uri: post.user.avatar }} style={styles.profileImage} />
          {post.user.verified && (
            <View style={styles.verifiedBadge}>
              <IconSymbol name="checkmark.circle.fill" size={16} color={Colors.brand.primary} />
            </View>
          )}
          {!isFollowing && <View style={styles.followButton} />}
        </TouchableOpacity>

        {/* Like Button */}
        <TouchableOpacity style={styles.actionButton} onPress={handleLike}>
          <IconSymbol
            name={isLiked ? "heart.fill" : "heart"}
            size={32}
            color={isLiked ? Colors.brand.error : Colors.brand.white}
          />
          <Text style={styles.actionText}>{formatNumber(likes)}</Text>
        </TouchableOpacity>

        {/* Comment Button */}
        <TouchableOpacity style={styles.actionButton} onPress={() => onComment(post)}>
          <IconSymbol name="message" size={32} color={Colors.brand.white} />
          <Text style={styles.actionText}>{formatNumber(post.comments)}</Text>
        </TouchableOpacity>

        {/* Share Button */}
        <TouchableOpacity style={styles.actionButton}>
          <IconSymbol name="arrowshape.turn.up.right" size={32} color={Colors.brand.white} />
          <Text style={styles.actionText}>{formatNumber(post.shares)}</Text>
        </TouchableOpacity>

        {/* Copy Trade Button */}
        <TouchableOpacity
          style={styles.copyTradeButton}
          onPress={() => onCopyTrade(post)}
        >
          <LinearGradient
            colors={[Colors.brand.primary, '#02a06b']}
            style={styles.copyTradeGradient}
          >
            <IconSymbol name="arrow.right.circle.fill" size={28} color={Colors.brand.white} />
          </LinearGradient>
          <Text style={styles.copyTradeText}>Copy</Text>
        </TouchableOpacity>
      </View>

      {/* Bottom Content */}
      <View style={styles.bottomContent}>
        <LinearGradient
          colors={['transparent', 'rgba(0,0,0,0.4)', 'rgba(0,0,0,0.7)']}
          style={styles.bottomOverlay}
        />
        <View style={styles.userInfo}>
          <Text style={styles.username}>@{post.user.username}</Text>
          <Text style={styles.description}>{post.description}</Text>
          <View style={styles.hashtags}>
            {post.hashtags.map((hashtag, index) => (
              <Text key={index} style={styles.hashtag}>
                {hashtag}{' '}
              </Text>
            ))}
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const TradingVideoFeed: React.FC<TradingVideoFeedProps> = ({ posts }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showCopyModal, setShowCopyModal] = useState(false);
  const [showCommentsModal, setShowCommentsModal] = useState(false);
  const [selectedPost, setSelectedPost] = useState<TradingPost | null>(null);

  const handleCopyTrade = (post: TradingPost) => {
    setSelectedPost(post);
    setShowCopyModal(true);
  };

  const handleLike = (postId: string) => {
    // Handle like logic
    console.log('Liked post:', postId);
  };

  const handleFollow = (userId: string) => {
    // Handle follow logic
    console.log('Followed user:', userId);
  };

  const handleComment = (post: TradingPost) => {
    setSelectedPost(post);
    setShowCommentsModal(true);
  };

  const onViewableItemsChanged = ({ viewableItems }: any) => {
    if (viewableItems.length > 0) {
      setCurrentIndex(viewableItems[0].index || 0);
    }
  };

  const renderItem = ({ item, index }: { item: TradingPost; index: number }) => (
    <VideoItem
      post={item}
      isActive={index === currentIndex}
      onCopyTrade={handleCopyTrade}
      onLike={handleLike}
      onFollow={handleFollow}
      onComment={handleComment}
    />
  );

  return (
    <GradientBackground style={styles.container}>
        <StatusBar barStyle="light-content" />
        <FlatList
          data={posts}
          renderItem={renderItem}
          keyExtractor={(item) => item.id}
          pagingEnabled
          showsVerticalScrollIndicator={false}
          snapToInterval={SCREEN_HEIGHT}
          snapToAlignment="start"
          decelerationRate="fast"
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={{
            itemVisiblePercentThreshold: 50,
          }}
        />
        
        {selectedPost && (
          <>
            <CopyTradeModal
              visible={showCopyModal}
              post={selectedPost}
              onClose={() => setShowCopyModal(false)}
              onConfirm={(amount, leverage) => {
                console.log('Copy trade confirmed:', { amount, leverage, post: selectedPost });
                setShowCopyModal(false);
              }}
            />
            <CommentsModal
              visible={showCommentsModal}
              post={selectedPost}
              onClose={() => setShowCommentsModal(false)}
            />
          </>
        )}
      </GradientBackground>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  videoContainer: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
    position: 'relative',
  },
  backgroundVideo: {
    width: '100%',
    height: '100%',
    position: 'absolute',
  },
  gradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '50%',
  },
  rightActions: {
    position: 'absolute',
    right: 12,
    bottom: 100,
    alignItems: 'center',
  },
  profileContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  profileImage: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 2,
    borderColor: Colors.brand.white,
  },
  verifiedBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    backgroundColor: Colors.brand.background,
    borderRadius: 10,
  },
  followButton: {
    position: 'absolute',
    bottom: -8,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: Colors.brand.error,
    borderWidth: 2,
    borderColor: Colors.brand.white,
  },
  actionButton: {
    alignItems: 'center',
    marginBottom: 24,
  },
  actionText: {
    color: Colors.brand.white,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
  copyTradeButton: {
    alignItems: 'center',
    marginTop: 8,
  },
  copyTradeGradient: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copyTradeText: {
    color: Colors.brand.white,
    fontSize: 12,
    fontWeight: 'bold',
    marginTop: 4,
  },
  bottomContent: {
    position: 'absolute',
    bottom: 100,
    left: 12,
    right: 80,
    padding: 12
  },
  bottomOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 12,
  },
  userInfo: {
    flex: 1,
  },
  username: {
    color: Colors.brand.white,
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  description: {
    color: Colors.brand.white,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 8,
  },
  hashtags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  hashtag: {
    color: Colors.brand.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  copyIndicator: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: [{ translateX: -100 }, { translateY: -30 }],
    zIndex: 1000,
  },
  indicatorGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 25,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  indicatorText: {
    color: Colors.brand.white,
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
});

export default TradingVideoFeed;
