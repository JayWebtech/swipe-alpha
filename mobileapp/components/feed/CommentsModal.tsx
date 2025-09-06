import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
  SafeAreaView,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { IconSymbol } from '@/components/ui/IconSymbol';
import { Colors } from '@/constants/Colors';
import { TradingPost, User } from '@/data/mockData';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

interface Comment {
  id: string;
  user: User;
  text: string;
  timestamp: string;
  likes: number;
  isLiked: boolean;
  replies?: Comment[];
  isReply?: boolean;
  parentId?: string;
}

interface CommentsModalProps {
  visible: boolean;
  post: TradingPost;
  onClose: () => void;
}

// Mock comments data
const generateMockComments = (postId: string): Comment[] => [
  {
    id: '1',
    user: {
      id: '101',
      username: 'trader_pro',
      displayName: 'Trader Pro',
      avatar: 'https://i.pravatar.cc/150?img=10',
      verified: true,
      followers: 25000,
      following: 150,
      totalPnL: 15000,
      winRate: 75,
      totalTrades: 120,
    },
    text: 'Great analysis! I copied this trade and already up 3%. Thanks for sharing! 🚀',
    timestamp: '2m ago',
    likes: 24,
    isLiked: false,
    replies: [
      {
        id: '1-1',
        user: {
          id: '102',
          username: 'crypto_newbie',
          displayName: 'Crypto Newbie',
          avatar: 'https://i.pravatar.cc/150?img=11',
          verified: false,
          followers: 500,
          following: 200,
          totalPnL: 500,
          winRate: 60,
          totalTrades: 25,
        },
        text: 'Same here! This is why I follow the best traders 💎',
        timestamp: '1m ago',
        likes: 8,
        isLiked: true,
        isReply: true,
        parentId: '1',
      }
    ]
  },
  {
    id: '2',
    user: {
      id: '103',
      username: 'defi_master',
      displayName: 'DeFi Master',
      avatar: 'https://i.pravatar.cc/150?img=12',
      verified: true,
      followers: 45000,
      following: 80,
      totalPnL: 75000,
      winRate: 82,
      totalTrades: 200,
    },
    text: 'Love the risk management here. Stop loss at perfect level 👌',
    timestamp: '5m ago',
    likes: 18,
    isLiked: true,
  },
  {
    id: '3',
    user: {
      id: '104',
      username: 'chart_wizard',
      displayName: 'Chart Wizard 📊',
      avatar: 'https://i.pravatar.cc/150?img=13',
      verified: false,
      followers: 8000,
      following: 300,
      totalPnL: 12000,
      winRate: 68,
      totalTrades: 150,
    },
    text: 'What timeframe are you using for this setup? Looks like 4H to me',
    timestamp: '8m ago',
    likes: 12,
    isLiked: false,
  },
  {
    id: '4',
    user: {
      id: '105',
      username: 'moon_hunter',
      displayName: 'Moon Hunter 🌙',
      avatar: 'https://i.pravatar.cc/150?img=14',
      verified: false,
      followers: 15000,
      following: 120,
      totalPnL: 28000,
      winRate: 71,
      totalTrades: 180,
    },
    text: 'This is exactly the kind of setup I was looking for. Copying with 2x leverage!',
    timestamp: '12m ago',
    likes: 31,
    isLiked: false,
  },
];

const CommentsModal: React.FC<CommentsModalProps> = ({ visible, post, onClose }) => {
  const [comments, setComments] = useState<Comment[]>(generateMockComments(post.id));
  const [newComment, setNewComment] = useState('');
  const [replyingTo, setReplyingTo] = useState<Comment | null>(null);
  const inputRef = useRef<TextInput>(null);

  const formatTimestamp = (timestamp: string): string => {
    return timestamp;
  };

  const formatNumber = (num: number): string => {
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toString();
  };

  const handleLikeComment = (commentId: string, isReply: boolean = false, parentId?: string) => {
    setComments(prevComments => {
      return prevComments.map(comment => {
        if (comment.id === commentId && !isReply) {
          return {
            ...comment,
            isLiked: !comment.isLiked,
            likes: comment.isLiked ? comment.likes - 1 : comment.likes + 1,
          };
        }
        
        if (comment.replies && isReply && comment.id === parentId) {
          return {
            ...comment,
            replies: comment.replies.map(reply => {
              if (reply.id === commentId) {
                return {
                  ...reply,
                  isLiked: !reply.isLiked,
                  likes: reply.isLiked ? reply.likes - 1 : reply.likes + 1,
                };
              }
              return reply;
            }),
          };
        }
        
        return comment;
      });
    });
  };

  const handleReply = (comment: Comment) => {
    setReplyingTo(comment);
    inputRef.current?.focus();
  };

  const handleSubmitComment = () => {
    if (newComment.trim()) {
      const currentUser = {
        id: 'current_user',
        username: 'you',
        displayName: 'You',
        avatar: 'https://i.pravatar.cc/150?img=1',
        verified: false,
        followers: 1000,
        following: 500,
        totalPnL: 5000,
        winRate: 65,
        totalTrades: 50,
      };

      if (replyingTo) {
        // Add reply
        const newReply: Comment = {
          id: `${replyingTo.id}-${Date.now()}`,
          user: currentUser,
          text: newComment,
          timestamp: 'now',
          likes: 0,
          isLiked: false,
          isReply: true,
          parentId: replyingTo.id,
        };

        setComments(prevComments => {
          return prevComments.map(comment => {
            if (comment.id === replyingTo.id) {
              return {
                ...comment,
                replies: [...(comment.replies || []), newReply],
              };
            }
            return comment;
          });
        });
        setReplyingTo(null);
      } else {
        // Add new comment
        const newCommentObj: Comment = {
          id: Date.now().toString(),
          user: currentUser,
          text: newComment,
          timestamp: 'now',
          likes: 0,
          isLiked: false,
        };

        setComments(prevComments => [newCommentObj, ...prevComments]);
      }
      
      setNewComment('');
    }
  };

  const renderComment = ({ item: comment }: { item: Comment }) => (
    <View style={styles.commentContainer}>
      <Image source={{ uri: comment.user.avatar }} style={styles.commentAvatar} />
      <View style={styles.commentContent}>
        <View style={styles.commentHeader}>
          <View style={styles.commentUserInfo}>
            <Text style={styles.commentUsername}>{comment.user.username}</Text>
            {comment.user.verified && (
              <IconSymbol name="checkmark.circle.fill" size={14} color={Colors.brand.primary} />
            )}
          </View>
          <Text style={styles.commentTimestamp}>{formatTimestamp(comment.timestamp)}</Text>
        </View>
        <Text style={styles.commentText}>{comment.text}</Text>
        <View style={styles.commentActions}>
          <TouchableOpacity
            style={styles.commentAction}
            onPress={() => handleLikeComment(comment.id, comment.isReply, comment.parentId)}
          >
            <IconSymbol
              name={comment.isLiked ? "heart.fill" : "heart"}
              size={16}
              color={comment.isLiked ? Colors.brand.error : Colors.brand.whiteOpacity60}
            />
            {comment.likes > 0 && (
              <Text style={styles.commentActionText}>{comment.likes}</Text>
            )}
          </TouchableOpacity>
          {!comment.isReply && (
            <TouchableOpacity
              style={styles.commentAction}
              onPress={() => handleReply(comment)}
            >
              <IconSymbol name="arrowshape.turn.up.left" size={16} color={Colors.brand.whiteOpacity60} />
              <Text style={styles.commentActionText}>Reply</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );

  const renderCommentWithReplies = ({ item: comment }: { item: Comment }) => (
    <View>
      {renderComment({ item: comment })}
      {comment.replies && comment.replies.length > 0 && (
        <View style={styles.repliesContainer}>
          {comment.replies.map((reply) => (
            <View key={reply.id} style={styles.replyContainer}>
              {renderComment({ item: reply })}
            </View>
          ))}
        </View>
      )}
    </View>
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.container}>
        <LinearGradient
          colors={[Colors.brand.background, Colors.brand.backgroundSecondary]}
          style={styles.gradient}
        >
          {/* Header */}
          <View style={styles.header}>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <IconSymbol name="chevron.down" size={18} color={Colors.brand.white} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Comments</Text>
            <View style={styles.headerRight}>
              <Text style={styles.commentCount}>{comments.length + comments.reduce((acc, c) => acc + (c.replies?.length || 0), 0)}</Text>
            </View>
          </View>

          {/* Post Info */}
          <LinearGradient
            colors={[Colors.brand.primary + '20', Colors.brand.primary + '10']}
            style={styles.postInfo}
          >
            <Image source={{ uri: post.user.avatar }} style={styles.postUserAvatar} />
            <View style={styles.postUserInfo}>
              <View style={styles.postUserHeader}>
                <Text style={styles.postUsername}>{post.user.username}</Text>
                {post.user.verified && (
                  <IconSymbol name="checkmark.circle.fill" size={16} color={Colors.brand.primary} />
                )}
              </View>
              <Text style={styles.postDescription} numberOfLines={2}>
                {post.description}
              </Text>
            </View>
            <View style={styles.postStats}>
              <Text style={[
                styles.postPnL,
                { color: post.trade.pnl >= 0 ? Colors.brand.success : Colors.brand.error }
              ]}>
                {post.trade.pnl >= 0 ? '+' : ''}{post.trade.pnlPercentage.toFixed(1)}%
              </Text>
            </View>
          </LinearGradient>

          {/* Comments List */}
          <FlatList
            data={comments}
            renderItem={renderCommentWithReplies}
            keyExtractor={(item) => item.id}
            style={styles.commentsList}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.commentsContent}
          />

          {/* Input Section */}
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.inputContainer}
          >
            <BlurView intensity={20} style={styles.inputBlur}>
              {replyingTo && (
                <View style={styles.replyingToContainer}>
                  <Text style={styles.replyingToText}>
                    Replying to @{replyingTo.user.username}
                  </Text>
                  <TouchableOpacity onPress={() => setReplyingTo(null)}>
                    <IconSymbol name="xmark" size={16} color={Colors.brand.whiteOpacity60} />
                  </TouchableOpacity>
                </View>
              )}
              <View style={styles.inputRow}>
                <Image
                  source={{ uri: 'https://i.pravatar.cc/150?img=1' }}
                  style={styles.inputAvatar}
                />
                <TextInput
                  ref={inputRef}
                  style={styles.textInput}
                  placeholder={replyingTo ? `Reply to @${replyingTo.user.username}...` : "Add a comment..."}
                  placeholderTextColor={Colors.brand.whiteOpacity60}
                  value={newComment}
                  onChangeText={setNewComment}
                  multiline
                  maxLength={500}
                />
                <TouchableOpacity
                  style={[styles.sendButton, newComment.trim() && styles.sendButtonActive]}
                  onPress={handleSubmitComment}
                  disabled={!newComment.trim()}
                >
                  <IconSymbol
                    name="paperplane.fill"
                    size={20}
                    color={newComment.trim() ? Colors.brand.primary : Colors.brand.whiteOpacity60}
                  />
                </TouchableOpacity>
              </View>
            </BlurView>
          </KeyboardAvoidingView>
        </LinearGradient>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.brand.whiteOpacity10,
  },
  closeButton: {
    width: 30,
    height: 30,
    borderRadius: 20,
    backgroundColor: Colors.brand.whiteOpacity10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    color: Colors.brand.white,
    fontSize: 18,
    fontWeight: 'bold',
  },
  headerRight: {
    width: 40,
    alignItems: 'flex-end',
  },
  commentCount: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 14,
    fontWeight: '600',
  },
  postInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    marginHorizontal: 20,
    marginTop: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.brand.primary + '30',
  },
  postUserAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
  },
  postUserInfo: {
    flex: 1,
  },
  postUserHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  postUsername: {
    color: Colors.brand.white,
    fontSize: 14,
    fontWeight: 'bold',
    marginRight: 6,
  },
  postDescription: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 12,
    lineHeight: 16,
  },
  postStats: {
    alignItems: 'flex-end',
  },
  postPnL: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  commentsList: {
    flex: 1,
    paddingHorizontal: 20,
  },
  commentsContent: {
    paddingVertical: 16,
  },
  commentContainer: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  commentAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    marginRight: 12,
  },
  commentContent: {
    flex: 1,
  },
  commentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  commentUserInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  commentUsername: {
    color: Colors.brand.white,
    fontSize: 14,
    fontWeight: '600',
    marginRight: 6,
  },
  commentTimestamp: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 12,
  },
  commentText: {
    color: Colors.brand.white,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 8,
  },
  commentActions: {
    flexDirection: 'row',
    gap: 16,
  },
  commentAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  commentActionText: {
    color: Colors.brand.whiteOpacity60,
    fontSize: 12,
    fontWeight: '600',
  },
  repliesContainer: {
    marginLeft: 48,
    marginTop: 8,
  },
  replyContainer: {
    marginBottom: 8,
  },
  inputContainer: {
    backgroundColor: Colors.brand.background,
  },
  inputBlur: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.brand.whiteOpacity10,
  },
  replyingToContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.brand.whiteOpacity10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginBottom: 12,
  },
  replyingToText: {
    color: Colors.brand.primary,
    fontSize: 12,
    fontWeight: '600',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 12,
  },
  inputAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
  },
  textInput: {
    flex: 1,
    backgroundColor: Colors.brand.whiteOpacity10,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 12,
    color: Colors.brand.white,
    fontSize: 14,
    maxHeight: 100,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.brand.whiteOpacity10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonActive: {
    backgroundColor: Colors.brand.primary + '30',
  },
});

export default CommentsModal;
