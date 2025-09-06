import { useQuery, useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { PostsService } from '@/api/services/postsService';
import { queryKeys } from '@/lib/queryClient';
import { Post, PaginationOptions } from '@/api/types';

// Posts Feed Query (with infinite scroll)
export function usePostsFeed(options?: PaginationOptions & { 
  userId?: string; 
  following?: boolean 
}) {
  return useInfiniteQuery({
    queryKey: [...queryKeys.posts, 'feed', options],
    queryFn: ({ pageParam = 1 }) => 
      PostsService.getPosts({ 
        ...options, 
        page: pageParam, 
        limit: options?.limit || 10 
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) => {
      if (!lastPage.hasMore) return undefined;
      return allPages.length + 1;
    },
    staleTime: 30 * 1000, // 30 seconds
  });
}

// Single Post Query
export function usePost(postId: string, enabled: boolean = true) {
  return useQuery({
    queryKey: queryKeys.post(postId),
    queryFn: () => PostsService.getPost(postId),
    enabled: enabled && !!postId,
    staleTime: 60 * 1000, // 1 minute
  });
}

// User Posts Query
export function useUserPosts(userId: string, options?: PaginationOptions) {
  return useInfiniteQuery({
    queryKey: ['user-posts', userId, options],
    queryFn: ({ pageParam = 1 }) => 
      PostsService.getUserPosts(userId, { 
        ...options, 
        page: pageParam, 
        limit: options?.limit || 10 
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) => {
      if (!lastPage.hasMore) return undefined;
      return allPages.length + 1;
    },
    enabled: !!userId,
    staleTime: 60 * 1000,
  });
}

// Post Comments Query
export function usePostComments(postId: string, options?: PaginationOptions) {
  return useInfiniteQuery({
    queryKey: ['post-comments', postId, options],
    queryFn: ({ pageParam = 1 }) => 
      PostsService.getComments(postId, { 
        ...options, 
        page: pageParam, 
        limit: options?.limit || 20 
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage, allPages) => {
      if (!lastPage.hasMore) return undefined;
      return allPages.length + 1;
    },
    enabled: !!postId,
    staleTime: 30 * 1000,
  });
}

// Create Post Mutation
export function useCreatePost() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (postData: Parameters<typeof PostsService.createPost>[0]) => 
      PostsService.createPost(postData),
    onSuccess: (newPost) => {
      // Invalidate posts feed to include new post
      queryClient.invalidateQueries({ queryKey: [...queryKeys.posts, 'feed'] });
      
      // Add to cache if we have the new post data
      if (newPost.id) {
        queryClient.setQueryData(queryKeys.post(newPost.id), newPost);
      }
    },
    onError: (error) => {
      console.error('Failed to create post:', error);
    },
  });
}

// Update Post Mutation
export function useUpdatePost() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ postId, data }: { 
      postId: string; 
      data: Parameters<typeof PostsService.updatePost>[1] 
    }) => PostsService.updatePost(postId, data),
    onSuccess: (updatedPost, variables) => {
      // Update the specific post in cache
      queryClient.setQueryData(queryKeys.post(variables.postId), updatedPost);
      
      // Invalidate posts feed to reflect changes
      queryClient.invalidateQueries({ queryKey: [...queryKeys.posts, 'feed'] });
    },
    onError: (error) => {
      console.error('Failed to update post:', error);
    },
  });
}

// Delete Post Mutation
export function useDeletePost() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (postId: string) => PostsService.deletePost(postId),
    onSuccess: (_, postId) => {
      // Remove from cache
      queryClient.removeQueries({ queryKey: queryKeys.post(postId) });
      
      // Update posts feed to remove deleted post
      queryClient.setQueriesData(
        { queryKey: [...queryKeys.posts, 'feed'] },
        (oldData: any) => {
          if (!oldData) return oldData;
          
          return {
            ...oldData,
            pages: oldData.pages.map((page: any) => ({
              ...page,
              posts: page.posts.filter((post: Post) => post.id !== postId)
            }))
          };
        }
      );
    },
    onError: (error) => {
      console.error('Failed to delete post:', error);
    },
  });
}

// Like Post Mutation
export function useLikePost() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (postId: string) => PostsService.likePost(postId),
    onMutate: async (postId) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: queryKeys.post(postId) });

      // Snapshot previous value
      const previousPost = queryClient.getQueryData<Post>(queryKeys.post(postId));

      // Optimistically update
      if (previousPost) {
        const updatedPost = {
          ...previousPost,
          isLiked: !previousPost.isLiked,
          likes: previousPost.isLiked ? previousPost.likes - 1 : previousPost.likes + 1,
        };
        queryClient.setQueryData(queryKeys.post(postId), updatedPost);
      }

      return { previousPost };
    },
    onError: (error, postId, context) => {
      // Rollback on error
      if (context?.previousPost) {
        queryClient.setQueryData(queryKeys.post(postId), context.previousPost);
      }
      console.error('Failed to like post:', error);
    },
    onSettled: (data, error, postId) => {
      // Always refetch after mutation
      queryClient.invalidateQueries({ queryKey: queryKeys.post(postId) });
    },
  });
}

// Add Comment Mutation
export function useAddComment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ postId, content }: { postId: string; content: string }) => 
      PostsService.addComment(postId, content),
    onSuccess: (newComment, variables) => {
      // Invalidate comments query to include new comment
      queryClient.invalidateQueries({ 
        queryKey: ['post-comments', variables.postId] 
      });
      
      // Update post comments count
      queryClient.setQueryData<Post>(
        queryKeys.post(variables.postId), 
        (oldPost) => {
          if (!oldPost) return oldPost;
          return {
            ...oldPost,
            comments: oldPost.comments + 1,
          };
        }
      );
    },
    onError: (error) => {
      console.error('Failed to add comment:', error);
    },
  });
}

// Trading Posts Hook (filter posts with trades)
export function useTradingPosts(options?: PaginationOptions) {
  const { data, ...query } = usePostsFeed(options);

  const tradingPosts = data?.pages.flatMap(page => 
    page.posts.filter(post => PostsService.isValidTradePost(post))
  ) || [];

  const totalTradingPosts = tradingPosts.length;
  
  const profitableTrades = tradingPosts.filter(post => {
    const performance = PostsService.calculateTradePerformance(post.trade);
    return performance?.status === 'profit';
  }).length;

  const winRate = totalTradingPosts > 0 ? (profitableTrades / totalTradingPosts) * 100 : 0;

  return {
    ...query,
    data,
    tradingPosts,
    totalTradingPosts,
    profitableTrades,
    winRate,
  };
}
